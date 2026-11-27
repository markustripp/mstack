// Magic-Link-Only Better Auth server with MCP OAuth 2.1, CIMD, and Agent Auth.
// Uses Node 26 built-in node:sqlite and Resend HTTP API. Handles SIGTERM cleanly.
import { createServer } from "node:http";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { agentAuth } from "@better-auth/agent-auth";
import { cimd } from "@better-auth/cimd";
import { fetchClientMetadataResource } from "@better-auth/cimd/node";
import { mcp } from "@better-auth/mcp";
import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { toNodeHandler } from "better-auth/node";
import { jwt, magicLink } from "better-auth/plugins";

const authUrl = (process.env.AUTH_URL ?? "http://localhost:3081").replace(/\/$/, "");
const dbPath = process.env.AUTH_DB_PATH ?? "./data/auth.db";
const resources = (process.env.MCP_RESOURCES ?? "http://localhost:3080/mcp")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const emailFrom = process.env.EMAIL_FROM ?? "mstack <no-reply@example.com>";
const port = Number(process.env.PORT ?? 3081);

mkdirSync(dirname(dbPath), { recursive: true });
const db = new DatabaseSync(dbPath);
db.exec("PRAGMA journal_mode = WAL;");

async function sendEmail({ to, subject, text }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log(JSON.stringify({ level: "info", msg: "magic-link-dev", to, subject, text }));
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ from: emailFrom, to, subject, text }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}

export const auth = betterAuth({
  baseURL: authUrl,
  secret: process.env.BETTER_AUTH_SECRET,
  database: db,
  disabledPaths: ["/token"],
  plugins: [
    magicLink({
      expiresIn: 600,
      sendMagicLink: async ({ email, url }) => {
        await sendEmail({
          to: email,
          subject: "Your magic sign-in link",
          text: `Sign in:\n\n${url}\n\nThis link expires in 10 minutes.`,
        });
      },
    }),
    jwt({ disableSettingJwtHeader: true }),
    mcp({
      loginPage: "/sign-in",
      consentPage: "/consent",
      resource: resources[0],
      resources: resources.slice(1),
      clientRegistrationDefaultResources: resources,
      clientRegistrationAllowedResources: resources,
      allowDynamicClientRegistration: true,
      allowUnauthenticatedClientRegistration: true,
      clientRegistrationDefaultApplicationType: "infer",
    }),
    cimd({ fetchClientMetadataResource, metadataProfile: "mcp-2026-07-28" }),
    agentAuth({
      capabilities: [
        {
          name: "ping",
          description: "Check Agent Auth connectivity",
          approvalStrength: "none",
          input: { type: "object", properties: {} },
        },
      ],
      defaultHostCapabilities: ["ping"],
      onExecute: async ({ capability }) => ({ ok: true, capability, ts: new Date().toISOString() }),
    }),
  ],
});

const { runMigrations } = await getMigrations(auth.options);
await runMigrations();

const authHandler = toNodeHandler(auth);

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", authUrl);

  if (url.pathname === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true, mode: "magic-link-only" }));
    return;
  }

  if (
    url.pathname === "/.well-known/oauth-authorization-server/api/auth" ||
    url.pathname === "/.well-known/oauth-authorization-server"
  ) {
    const meta = await auth.api.getOAuthServerConfig();
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(meta));
    return;
  }

  if (url.pathname === "/.well-known/agent-configuration") {
    const cfg = await auth.api.getAgentConfiguration();
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(cfg));
    return;
  }

  if (url.pathname === "/sign-in") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(`<!doctype html><html><body style="font-family:system-ui;max-width:420px;margin:60px auto">
      <h2>Sign in</h2>
      <form onsubmit="event.preventDefault();const cb=location.search.includes('client_id=')?'/api/auth/oauth2/authorize'+location.search:'/';fetch('/api/auth/sign-in/magic-link',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:document.getElementById('e').value,callbackURL:cb})}).then(r=>r.ok?alert('Check your email.'):alert('Failed'))">
        <input id="e" type="email" required placeholder="you@example.com" style="width:100%;padding:10px;margin:8px 0">
        <button style="padding:10px 16px">Send magic link</button>
      </form></body></html>`);
    return;
  }

  if (url.pathname === "/consent") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(`<!doctype html><html><body style="font-family:system-ui;max-width:420px;margin:60px auto">
      <h2>Authorize MCP Client</h2>
      <button onclick="fetch('/api/auth/oauth2/consent',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({accept:true,oauth_query:location.search.slice(1)})}).then(r=>r.json()).then(d=>{if(d.url)location.href=d.url})">Approve</button>
      </body></html>`);
    return;
  }

  if (url.pathname.startsWith("/api/auth")) {
    return authHandler(req, res);
  }

  res.writeHead(404);
  res.end("not found");
});

server.listen(port, "0.0.0.0", () => {
  console.log(JSON.stringify({ level: "info", msg: "listening", port, authUrl }));
});

const shutdown = (signal) => {
  console.log(JSON.stringify({ level: "info", msg: "shutting down", signal }));
  server.close(() => {
    db.close();
    process.exit(0);
  });
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
