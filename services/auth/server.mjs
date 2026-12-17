// Better Auth server with MCP OAuth 2.1, CIMD, Agent Auth, Magic Link, and optional Microsoft Entra ID SSO.
// Uses Node 26 built-in node:sqlite and Resend HTTP API. Handles SIGTERM cleanly.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  linkSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
} from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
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
const brand = process.env.AUTH_BRAND ?? "Headcode";
const dbPath = process.env.AUTH_DB_PATH ?? "./data/auth.db";
const webDir = resolve(process.env.AUTH_WEB_DIR ?? "./web/dist");
const themeCssPath = (process.env.AUTH_THEME_CSS ?? "").trim();
const resources = (process.env.MCP_RESOURCES ?? "http://localhost:3080/mcp")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const emailFrom = process.env.EMAIL_FROM ?? "mstack <no-reply@example.com>";
const port = Number(process.env.PORT ?? 3081);
const hubUrl = (process.env.MSTACK_HUB_URL ?? "").replace(/\/$/, "");
const hubSecret = process.env.MSTACK_HUB_SECRET ?? "";
// Standalone quickstart only. A failed Hub lookup must never grant a role.
const localDemo =
  process.env.MSTACK_LOCAL_DEMO === "true" && !hubUrl && !hubSecret &&
  ["localhost", "127.0.0.1", "[::1]"].includes(new URL(authUrl).hostname);
const issuerUrl = `${authUrl}/api/auth`;

const microsoftClientId = (process.env.MICROSOFT_CLIENT_ID ?? "").trim();
const microsoftClientSecret = (process.env.MICROSOFT_CLIENT_SECRET ?? "").trim();
const microsoftTenantId = (process.env.MICROSOFT_TENANT_ID ?? "common").trim() || "common";
const microsoftPrompt = (process.env.MICROSOFT_PROMPT ?? "select_account").trim() || "select_account";
const microsoftEnabled = Boolean(microsoftClientId && microsoftClientSecret);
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

mkdirSync(dirname(dbPath), { recursive: true });
const db = new DatabaseSync(dbPath);
db.exec("PRAGMA journal_mode = WAL;");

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
    const list = Array.isArray(data?.resources) ? data.resources : [];
    const now = new Date().toISOString();
    const stmt = db.prepare(
      `INSERT OR IGNORE INTO oauthResource
       (id, identifier, name, dpopBoundAccessTokensRequired, disabled, policyVersion, createdAt, updatedAt)
       VALUES (?, ?, ?, 0, 0, 1, ?, ?)`,
    );
    let added = 0;
    for (const item of list) {
      const identifier = typeof item === "string" ? item : item?.resource;
      const name = typeof item === "string" ? item : item?.name || identifier;
      if (!identifier || typeof identifier !== "string") continue;
      if (!resources.includes(identifier)) {
        resources.push(identifier);
        added++;
      }
      stmt.run(randomUUID(), identifier, name, now, now);
    }
    if (added > 0) {
      console.log(JSON.stringify({ level: "info", msg: "synced-hub-resources", added, total: resources.length }));
    }
  } catch (err) {
    console.warn(JSON.stringify({ level: "warn", msg: "hub-resources-sync-failed", err: String(err) }));
  }
}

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
            expiresIn: 600,
            sendMagicLink: async ({ email, url }) => {
              await sendEmail({
                to: email,
                subject: "Your magic sign-in link",
                text: `Sign in:\n\n${url}\n\nThis link expires in 10 minutes.`,
              });
            },
          }),
        ]
      : []),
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
});

const { runMigrations } = await getMigrations(auth.options);
await runMigrations();
await syncHubResources();
const hubSyncTimer = hubUrl && hubSecret ? setInterval(syncHubResources, 30_000) : null;
hubSyncTimer?.unref?.();

// Built-in automatic online VACUUM INTO backup worker for auth.db.
// Matches Rust mstack services (MSTACK_BACKUP_INTERVAL_MINS, MSTACK_BACKUP_DIR, MSTACK_BACKUP_KEEP).
let shuttingDown = false;
let backupStartTimer = null;
let backupIntervalTimer = null;

function parseBackupIntervalMins(raw) {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return 360;
  if (/^(0|off|false|disabled)$/i.test(trimmed)) return 0;
  const parsed = Number.parseInt(trimmed, 10);
  if (Number.isFinite(parsed) && parsed > 0) return parsed;
  console.warn(
    JSON.stringify({
      level: "warn",
      msg: "invalid-backup-interval-using-default",
      value: trimmed,
      defaultMins: 360,
    }),
  );
  return 360;
}

function runAuthBackupOnce(backupDir, keep) {
  if (shuttingDown) return;
  mkdirSync(backupDir, { recursive: true });
  const ts = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const dest = join(backupDir, `auth-${ts}.db`);
  const tmp = join(backupDir, `.auth-${ts}.${process.pid}.tmp`);
  rmSync(tmp, { force: true });
  try {
    db.exec(`VACUUM INTO '${tmp.replace(/'/g, "''")}'`);
    const sizeBytes = statSync(tmp).size;
    renameSync(tmp, dest);

    const latestPath = join(backupDir, "auth-latest.db");
    const latestTmp = join(backupDir, `.auth-latest.${process.pid}.tmp`);
    rmSync(latestTmp, { force: true });
    try {
      linkSync(dest, latestTmp);
    } catch {
      copyFileSync(dest, latestTmp);
    }
    renameSync(latestTmp, latestPath);

    const snapshots = readdirSync(backupDir)
      .filter((name) => /^auth-\d{8}T\d{6}Z\.db$/.test(name))
      .sort();
    let pruned = 0;
    const excess = Math.max(0, snapshots.length - keep);
    for (const old of snapshots.slice(0, excess)) {
      try {
        rmSync(join(backupDir, old), { force: true });
        pruned++;
      } catch {
        // ignore best-effort prune error
      }
    }
    console.log(
      JSON.stringify({
        level: "info",
        msg: "backup-completed",
        path: dest,
        latest: latestPath,
        sizeBytes,
        pruned,
      }),
    );
  } catch (err) {
    rmSync(tmp, { force: true });
    console.warn(JSON.stringify({ level: "warn", msg: "backup-failed", err: String(err) }));
  }
}

const backupIntervalMins = parseBackupIntervalMins(process.env.MSTACK_BACKUP_INTERVAL_MINS);
if (backupIntervalMins > 0) {
  const backupDir = (process.env.MSTACK_BACKUP_DIR ?? "").trim() || join(dirname(dbPath), "backups");
  const parsedKeep = Number.parseInt((process.env.MSTACK_BACKUP_KEEP ?? "").trim(), 10);
  const backupKeep = Number.isFinite(parsedKeep) && parsedKeep > 0 ? parsedKeep : 48;
  const intervalMs = backupIntervalMins * 60_000;
  const latestPath = join(backupDir, "auth-latest.db");
  let initialDelayMs = 5_000;
  if (existsSync(latestPath)) {
    try {
      const ageMs = Date.now() - statSync(latestPath).mtimeMs;
      if (ageMs >= 0 && ageMs < intervalMs) {
        initialDelayMs = Math.max(5_000, intervalMs - ageMs);
      }
    } catch {
      // keep 5s initial delay
    }
  }
  console.log(
    JSON.stringify({
      level: "info",
      msg: "backup-worker-enabled",
      dir: backupDir,
      intervalMins: backupIntervalMins,
      keep: backupKeep,
    }),
  );
  backupStartTimer = setTimeout(() => {
    runAuthBackupOnce(backupDir, backupKeep);
    backupIntervalTimer = setInterval(() => runAuthBackupOnce(backupDir, backupKeep), intervalMs);
    backupIntervalTimer.unref?.();
  }, initialDelayMs);
  backupStartTimer.unref?.();
}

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
    res.end("Auth UI not built. Run: cd services/auth/web && npm install && npm run build");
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
    candidate.startsWith(webDir) &&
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

function allowedLogoutOrigins() {
  const origins = new Set();
  const addUrl = (raw) => {
    if (!raw || typeof raw !== "string") return;
    try {
      const u = new URL(raw.trim());
      if (u.protocol === "http:" || u.protocol === "https:") {
        origins.add(u.origin);
      }
    } catch {
      // ignore invalid URLs
    }
  };
  addUrl(authUrl);
  addUrl(hubUrl);
  for (const r of resources) addUrl(r);

  // Also allow origins of dynamically registered OAuth clients (e.g. Hub & SPA apps).
  for (const [table, col] of [
    ["oauthClient", "redirectUris"],
    ["oauthApplication", "redirectURLs"],
    ["oauthApplication", "redirectUrls"],
  ]) {
    try {
      const rows = db.prepare(`SELECT ${col} AS urls FROM ${table}`).all();
      for (const row of rows) {
        const raw = row?.urls;
        if (!raw || typeof raw !== "string") continue;
        if (raw.trim().startsWith("[")) {
          try {
            const arr = JSON.parse(raw);
            if (Array.isArray(arr)) arr.forEach(addUrl);
          } catch {
            // ignore malformed JSON
          }
        } else {
          raw.split(",").forEach(addUrl);
        }
      }
    } catch {
      // table/column may not exist in this schema version
    }
  }
  return origins;
}

function safeLogoutRedirect(raw) {
  const fallback = `${authUrl}/sign-in`;
  if (!raw || typeof raw !== "string") return fallback;
  try {
    const parsed = new URL(raw);
    if (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      allowedLogoutOrigins().has(parsed.origin)
    ) {
      return parsed.toString();
    }
  } catch {
    // invalid redirect URL
  }
  return fallback;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", authUrl);

  if (url.pathname === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true, mode: authMode, providers: authProviders }));
    return;
  }

  if (url.pathname === "/logout" && (req.method === "GET" || req.method === "POST")) {
    const target = safeLogoutRedirect(url.searchParams.get("redirect"));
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
      console.warn(JSON.stringify({ level: "warn", msg: "logout-signout-failed", err: String(err) }));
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
    return authHandler(req, res);
  }

  if (req.method === "GET" || req.method === "HEAD") {
    serveAuthSpa(url.pathname, res);
    return;
  }

  res.writeHead(404);
  res.end("not found");
});

server.listen(port, "0.0.0.0", () => {
  console.log(JSON.stringify({ level: "info", msg: "listening", port, authUrl }));
});

const shutdown = (signal) => {
  shuttingDown = true;
  if (hubSyncTimer) clearInterval(hubSyncTimer);
  if (backupStartTimer) clearTimeout(backupStartTimer);
  if (backupIntervalTimer) clearInterval(backupIntervalTimer);
  console.log(JSON.stringify({ level: "info", msg: "shutting down", signal }));
  server.close(() => {
    db.close();
    process.exit(0);
  });
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
