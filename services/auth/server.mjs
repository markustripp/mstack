// Better Auth server with MCP OAuth 2.1, CIMD, Agent Auth, Magic Link, and optional Microsoft Entra ID SSO.
// Uses PostgreSQL via node-postgres pg.Pool (DATABASE_URL) and Resend HTTP API. Handles SIGTERM cleanly.
import { rateLimitStorage } from "./rate-limit.mjs";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";

import { agentAuth } from "@better-auth/agent-auth";
import { cimd } from "@better-auth/cimd";
import { fetchClientMetadataResource } from "@better-auth/cimd/node";
import { mcp } from "@better-auth/mcp";
import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { toNodeHandler } from "better-auth/node";
import { jwt, magicLink } from "better-auth/plugins";
import pg from "pg";

import { linkMinutes, signInEmail } from "./sign-in-email.mjs";
import { syncResources } from "./hub-resources.mjs";

const { Pool } = pg;

const migrateOnly = process.argv.includes("--migrate");
const databaseUrl = (process.env.DATABASE_URL ?? "").trim();
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const authUrl = (process.env.AUTH_URL ?? "http://localhost:3081").replace(/\/$/, "");
const brand = process.env.AUTH_BRAND ?? "Headcode";
const webDir = resolve(process.env.AUTH_WEB_DIR ?? "./web/dist");
const themeCssPath = (process.env.AUTH_THEME_CSS ?? "").trim();
const configured = (process.env.MCP_RESOURCES ?? "http://localhost:3080/mcp")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const resources = [...configured];
const emailFrom = process.env.EMAIL_FROM ?? "mstack <no-reply@example.com>";
const port = Number(process.env.PORT ?? 3081);
const hubUrl = (process.env.MSTACK_HUB_URL ?? "").replace(/\/$/, "");
const hubSecret = process.env.MSTACK_HUB_SECRET ?? "";
// Standalone quickstart only. A failed Hub lookup must never grant a role.
const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(new URL(authUrl).hostname);
const localDemo =
  process.env.MSTACK_LOCAL_DEMO === "true" &&
  !hubUrl &&
  !hubSecret && isLoopback;
const issuerUrl = `${authUrl}/api/auth`;

const microsoftClientId = (process.env.MICROSOFT_CLIENT_ID ?? "").trim();
const microsoftClientSecret = (process.env.MICROSOFT_CLIENT_SECRET ?? "").trim();
const microsoftTenantId = (process.env.MICROSOFT_TENANT_ID ?? "").trim();
const microsoftPrompt = (process.env.MICROSOFT_PROMPT ?? "select_account").trim() || "select_account";
const microsoftEnabled = Boolean(microsoftClientId || microsoftClientSecret || microsoftTenantId);
if (microsoftEnabled && (!microsoftClientId || !microsoftClientSecret ||
    !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(microsoftTenantId))) {
  throw new Error("Entra requires MICROSOFT_CLIENT_ID, MICROSOFT_CLIENT_SECRET and a single MICROSOFT_TENANT_ID (GUID)");
}
const disableMagicLink = /^(1|true|yes)$/i.test((process.env.AUTH_DISABLE_MAGIC_LINK ?? "").trim());
// Fail-safe: never disable magic-link if no enterprise SSO provider is configured.
const magicLinkEnabled = !disableMagicLink || !microsoftEnabled;
const authProviders = [
  ...(microsoftEnabled ? ["microsoft"] : []),
  ...(magicLinkEnabled ? ["magic-link"] : []),
];
const authMode = microsoftEnabled
  ? magicLinkEnabled
    ? "entra+magic-link"
    : "entra-only"
  : "magic-link-only";

const pool = new Pool({
  connectionString: databaseUrl,
  connectionTimeoutMillis: 5_000,
  max: 5,
});
pool.on("error", (err) => {
  console.error(JSON.stringify({ level: "error", msg: "pg-pool-error", err: String(err) }));
});

async function fetchHubRole(sub, resource) {
  if (!hubUrl || !hubSecret || !sub || !resource) return null;
  try {
    const qs = new URLSearchParams({ iss: issuerUrl, sub, resource });
    const res = await fetch(`${hubUrl}/internal/role?${qs}`, {
      headers: { "x-mstack-hub-secret": hubSecret },
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.role === "string" && data.role.length > 0 ? data.role : null;
  } catch (err) {
    console.warn(JSON.stringify({ level: "warn", msg: "hub-role-lookup-failed", err: String(err) }));
    return null;
  }
}

async function syncHubResources() {
  if (!hubUrl || !hubSecret) return;
  try {
    const res = await fetch(`${hubUrl}/internal/resources`, {
      headers: { "x-mstack-hub-secret": hubSecret },
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) return;
    const data = await res.json();
    const next = await syncResources(pool, configured, data?.resources);
    // Keep the array shared with Better Auth's client registration options.
    resources.splice(0, resources.length, ...next);
  } catch (err) {
    console.warn(JSON.stringify({ level: "warn", msg: "hub-resources-sync-failed", err: String(err) }));
  }
}

async function sendMagicLink({ email: to, url }) {
  const { subject, text, html } = await signInEmail(brand, url);
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (!isLoopback) throw new Error("RESEND_API_KEY required for hosted magic links");
    console.log(JSON.stringify({ level: "info", msg: "magic-link-dev", to, subject, text }));
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ from: emailFrom, to, subject, text, html }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}`);
}

const authOptions = {
  baseURL: authUrl,
  secret: process.env.BETTER_AUTH_SECRET,
  database: pool,
  rateLimit: { enabled: true, customStorage: rateLimitStorage() },
  disabledPaths: ["/token"],
  ...(microsoftEnabled
    ? {
        socialProviders: {
          microsoft: {
            clientId: microsoftClientId,
            clientSecret: microsoftClientSecret,
            tenantId: microsoftTenantId,
            prompt: microsoftPrompt,
          },
        },
      }
    : {}),
  plugins: [
    ...(magicLinkEnabled
      ? [
          magicLink({
            expiresIn: linkMinutes * 60,
            sendMagicLink,
          }),
        ]
      : []),
    jwt({ disableSettingJwtHeader: true }),
    mcp({
      // Many web sessions refresh through the same app server.
      rateLimit: { token: { window: 60, max: 120 } },
      loginPage: "/sign-in",
      consentPage: "/consent",
      resource: resources[0],
      resources: resources.slice(1),
      clientRegistrationDefaultResources: resources,
      clientRegistrationAllowedResources: resources,
      allowDynamicClientRegistration: true,
      allowUnauthenticatedClientRegistration: true,
      clientRegistrationDefaultApplicationType: "infer",
      customAccessTokenClaims: async ({ user, resources: tokenResources }) => {
        if (!user?.id || !Array.isArray(tokenResources) || tokenResources.length !== 1) return {};
        const [target] = tokenResources;
        if (localDemo && target === resources[0]) return { role: "admin" };
        const role = await fetchHubRole(user.id, target);
        return role ? { role } : {};
      },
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
};

export let auth;

if (migrateOnly) {
  try {
    const { toBeCreated, toBeAdded, toBeAddedIndexes, runMigrations } =
      await getMigrations(authOptions);
    await runMigrations();
    console.log(
      JSON.stringify({
        level: "info",
        msg: "migrations-completed",
        created: toBeCreated.length,
        altered: toBeAdded.length,
        indexes: toBeAddedIndexes.length,
      }),
    );
  } finally {
    await pool.end();
  }
  process.exit(0);
}

const { rows: [schema] } = await pool.query(
  "SELECT has_schema_privilege(current_schema(), 'CREATE') AS writable"
);
if (schema.writable === null || (schema.writable && process.env.MSTACK_ALLOW_DDL !== "1")) {
  throw new Error("Use a restricted runtime role with access to the Auth schema");
}
auth = betterAuth(authOptions);
await auth.$context;
await syncHubResources();
const hubSyncTimer = hubUrl && hubSecret ? setInterval(syncHubResources, 30_000) : null;
hubSyncTimer?.unref?.();

const authHandler = toNodeHandler(auth);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
};

function serveAuthSpa(pathname, res) {
  const indexPath = join(webDir, "index.html");
  if (!existsSync(indexPath)) {
    res.writeHead(503, { "content-type": "text/plain; charset=utf-8" });
    res.end("Auth UI not built. Run: cd services/auth/web && pnpm install --frozen-lockfile && pnpm build");
    return;
  }
  const rel = pathname.replace(/^\/+/, "");
  if (rel.includes("..") || rel.includes("\\") || rel.includes("\0")) {
    res.writeHead(404);
    res.end("not found");
    return;
  }
  const candidate = rel ? resolve(webDir, rel) : indexPath;
  if (
    rel &&
    candidate.startsWith(`${webDir}${sep}`) &&
    existsSync(candidate) &&
    statSync(candidate).isFile()
  ) {
    const ext = extname(candidate).toLowerCase();
    const cache = rel.startsWith("assets/")
      ? "public, max-age=31536000, immutable"
      : "no-cache";
    res.writeHead(200, {
      "content-type": MIME[ext] ?? "application/octet-stream",
      "cache-control": cache,
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
    });
    res.end(readFileSync(candidate));
    return;
  }
  if (rel && extname(rel)) {
    res.writeHead(404);
    res.end("not found");
    return;
  }
  res.writeHead(200, {
    "content-type": "text/html; charset=utf-8",
    "cache-control": "no-cache",
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
  });
  res.end(readFileSync(indexPath));
}

function addAllowedOrigin(origins, raw) {
  if (!raw || typeof raw !== "string") return;
  try {
    const u = new URL(raw.trim());
    if (u.protocol === "http:" || u.protocol === "https:") {
      origins.add(u.origin);
    }
  } catch {
    // ignore invalid URLs
  }
}

function addAllowedUrls(origins, value) {
  if (Array.isArray(value)) {
    for (const item of value) addAllowedOrigin(origins, item);
    return;
  }
  if (typeof value !== "string" || !value.trim()) return;
  if (value.trim().startsWith("[")) {
    try {
      const arr = JSON.parse(value);
      if (Array.isArray(arr)) {
        for (const item of arr) addAllowedOrigin(origins, item);
        return;
      }
    } catch {
      // ignore malformed JSON
    }
  }
  for (const item of value.split(",")) addAllowedOrigin(origins, item);
}

async function allowedLogoutOrigins() {
  const origins = new Set();
  addAllowedOrigin(origins, authUrl);
  addAllowedOrigin(origins, hubUrl);
  for (const r of resources) addAllowedOrigin(origins, r);

  // Also allow origins of active dynamically registered OAuth clients (e.g. Hub & SPA apps).
  try {
    const { rows } = await pool.query(
      `SELECT "redirectUris", "postLogoutRedirectUris"
       FROM "oauthClient"
       WHERE COALESCE("disabled", false) = false`,
    );
    for (const row of rows) {
      addAllowedUrls(origins, row.redirectUris);
      addAllowedUrls(origins, row.postLogoutRedirectUris);
    }
  } catch (err) {
    console.warn(
      JSON.stringify({ level: "warn", msg: "logout-origins-query-failed", err: String(err) }),
    );
  }
  return origins;
}

async function safeLogoutRedirect(raw) {
  const fallback = `${authUrl}/sign-in`;
  if (!raw || typeof raw !== "string") return fallback;
  try {
    const parsed = new URL(raw);
    if (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      !parsed.username &&
      !parsed.password &&
      (await allowedLogoutOrigins()).has(parsed.origin)
    ) {
      return parsed.toString();
    }
  } catch {
    // invalid redirect URL
  }
  return fallback;
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", authUrl);

    if (url.pathname === "/health") {
      try {
        await pool.query("SELECT 1");
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ ok: true, mode: authMode, providers: authProviders }));
      } catch (err) {
        console.warn(
          JSON.stringify({ level: "warn", msg: "health-db-check-failed", err: String(err) }),
        );
        res.writeHead(503, { "content-type": "application/json" });
        res.end(JSON.stringify({ ok: false }));
      }
      return;
    }

    if (url.pathname === "/logout" && (req.method === "GET" || req.method === "POST")) {
      const target = await safeLogoutRedirect(url.searchParams.get("redirect"));
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (typeof v === "string") headers.set(k, v);
        else if (Array.isArray(v)) headers.set(k, v.join(", "));
      }
      // Ensure Better Auth origin check passes for same-host browser logout navigations.
      headers.set("origin", new URL(authUrl).origin);

      let setCookies = [];
      try {
        const signOutRes = await auth.api.signOut({ headers, asResponse: true });
        if (signOutRes?.headers) {
          if (typeof signOutRes.headers.getSetCookie === "function") {
            setCookies = signOutRes.headers.getSetCookie();
          } else {
            const single = signOutRes.headers.get("set-cookie");
            if (single) setCookies = [single];
          }
        }
      } catch (err) {
        console.warn(
          JSON.stringify({ level: "warn", msg: "logout-signout-failed", err: String(err) }),
        );
      }

      const outHeaders = {
        location: target,
        "cache-control": "no-store",
      };
      if (setCookies.length > 0) {
        outHeaders["set-cookie"] = setCookies;
      }
      res.writeHead(302, outHeaders);
      res.end();
      return;
    }

    if (url.pathname === "/api/auth-ui-config") {
      res.writeHead(200, {
        "content-type": "application/json",
        "cache-control": "no-store",
      });
      res.end(JSON.stringify({ brand, providers: authProviders }));
      return;
    }

    if (url.pathname === "/theme.css") {
      const css =
        themeCssPath && existsSync(themeCssPath) && statSync(themeCssPath).isFile()
          ? readFileSync(themeCssPath)
          : "/* default theme */\n";
      res.writeHead(200, {
        "content-type": "text/css; charset=utf-8",
        "cache-control": "no-cache",
        "x-content-type-options": "nosniff",
      });
      res.end(css);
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

    if (url.pathname.startsWith("/api/auth")) {
      // Only trust an ingress that replaces X-Forwarded-For and blocks direct access.
      if (process.env.AUTH_TRUST_PROXY !== "true" || !req.headers["x-forwarded-for"]) {
        req.headers["x-forwarded-for"] = req.socket.remoteAddress;
      }
      return await authHandler(req, res);
    }

    if (req.method === "GET" || req.method === "HEAD") {
      if (url.pathname === "/consent") {
        res.setHeader("Referrer-Policy", "no-referrer");
        if (!(await verifyOAuthQueryParams(url.search.slice(1), (await auth.$context).secret))) {
          res.writeHead(400, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
          res.end("This access request is invalid or has expired. Start again from the app.");
          return;
        }
      }
      serveAuthSpa(url.pathname, res);
      return;
    }

    res.writeHead(404);
    res.end("not found");
  } catch (err) {
    console.error(JSON.stringify({ level: "error", msg: "request-failed", err: String(err) }));
    if (!res.headersSent) {
      res.writeHead(500, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "internal_server_error" }));
    } else if (!res.writableEnded) {
      res.end();
    }
  }
});

server.listen(port, "0.0.0.0", () => {
  const addr = server.address();
  const listeningPort = typeof addr === "object" && addr ? addr.port : port;
  console.log(JSON.stringify({ level: "info", msg: "listening", port: listeningPort, authUrl }));
});

let shuttingDown = false;
const shutdown = (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  if (hubSyncTimer) clearInterval(hubSyncTimer);
  console.log(JSON.stringify({ level: "info", msg: "shutting down", signal }));
  server.close(async () => {
    await pool.end().catch(() => {});
    process.exit(0);
  });
  server.closeIdleConnections();
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
