import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import {
  createHash,
  createPublicKey,
  generateKeyPairSync,
  randomBytes,
  sign as cryptoSign,
  verify as cryptoVerify,
} from "node:crypto";
import { createServer as createNetServer } from "node:net";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { promisify } from "node:util";

import pg from "pg";
import { rateLimitStorage } from "./rate-limit.mjs";

test("steady refreshes never extend a rate limit window", async () => {
  let time = 0;
  const store = rateLimitStorage(() => time);
  const refresh = () => store.consume("app", { window: 60, max: 120 });
  for (let n = 0; n < 180; n++, time += 500) assert.ok((await refresh()).allowed);
});

const execFileAsync = promisify(execFile);
const { Pool } = pg;

const serverPath = fileURLToPath(new URL("./server.mjs", import.meta.url));
const testDatabaseUrl = (process.env.TEST_DATABASE_URL ?? "").trim();

const b64url = (input) => Buffer.from(input).toString("base64url");
const decodeJwtPart = (part) => JSON.parse(Buffer.from(part, "base64url").toString("utf8"));

function withSearchPath(baseUrl, schema, creds) {
  const url = new URL(baseUrl);
  if (creds) {
    url.username = creds.username;
    url.password = creds.password;
  }
  const existing = url.searchParams.get("options");
  url.searchParams.set(
    "options",
    existing ? `${existing} -c search_path=${schema}` : `-c search_path=${schema}`,
  );
  return url.toString();
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = createNetServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function signEdDsaJwt(privateKey, header, payload) {
  const encodedHeader = b64url(JSON.stringify(header));
  const encodedPayload = b64url(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const signature = cryptoSign(null, Buffer.from(signingInput), privateKey).toString("base64url");
  return `${signingInput}.${signature}`;
}

function extractLastMagicLink(text) {
  const matches = text.match(/https?:\/\/[^\s"\\]+magic-link\/verify\?[^\s"\\]+/g);
  return matches?.at(-1) ?? "";
}

async function waitForHealth(authUrl, child, getLogs) {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`auth server exited early (${child.exitCode}):\n${getLogs()}`);
    }
    try {
      const res = await fetch(`${authUrl}/health`);
      if (res.ok) return await res.json();
    } catch {
      // server not ready yet
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`auth server did not become healthy:\n${getLogs()}`);
}

function parseMigrateSummary(stdout) {
  for (const line of stdout.trim().split("\n")) {
    try {
      const parsed = JSON.parse(line);
      if (parsed?.msg === "migrations-completed") return parsed;
    } catch {
      // ignore non-JSON log lines
    }
  }
  return null;
}

test("fails fast when DATABASE_URL is missing", async () => {
  await assert.rejects(
    execFileAsync(process.execPath, [serverPath], {
      env: { ...process.env, DATABASE_URL: "" },
    }),
    (err) => err.code !== 0 && /DATABASE_URL is required/.test(err.stderr),
  );
});

test("incomplete or shared Entra tenants never enable sign-in", async () => {
  for (const tenant of ["", "common", "organizations", "consumers"]) {
    await assert.rejects(
      execFileAsync(process.execPath, [serverPath], {
        env: {
          DATABASE_URL: "postgres://localhost:1/test",
          MICROSOFT_CLIENT_ID: "fixture",
          MICROSOFT_CLIENT_SECRET: "fixture",
          MICROSOFT_TENANT_ID: tenant,
        },
      }),
      (err) => /single MICROSOFT_TENANT_ID/.test(err.stderr),
    );
  }
});

test(
  "migrates via --migrate, runs under a restricted PostgreSQL role without DDL, and completes MCP, Agent Auth, and safe logout flows",
  { skip: !testDatabaseUrl ? "TEST_DATABASE_URL is not set" : false },
  async () => {
    const suffix = randomBytes(6).toString("hex");
    const schema = `auth_e2e_${suffix}`;
    const restrictedRole = `auth_rt_${suffix}`;
    const restrictedPassword = randomBytes(16).toString("hex");
    let createdRestrictedRole = false;

    const adminPool = new Pool({ connectionString: testDatabaseUrl });
    let child = null;
    let logs = "";

    try {
      await adminPool.query(`CREATE SCHEMA "${schema}"`);
      const migrationUrl = withSearchPath(testDatabaseUrl, schema);

      // 1. Run explicit --migrate twice to verify schema creation and idempotency.
      const firstMigrate = await execFileAsync(process.execPath, [serverPath, "--migrate"], {
        env: { ...process.env, DATABASE_URL: migrationUrl },
      });
      const firstSummary = parseMigrateSummary(firstMigrate.stdout);
      assert.ok(firstSummary, `missing migration summary: ${firstMigrate.stdout}`);
      assert.ok(firstSummary.created > 0, "expected initial migration to create Better Auth tables");

      const secondMigrate = await execFileAsync(process.execPath, [serverPath, "--migrate"], {
        env: { ...process.env, DATABASE_URL: migrationUrl },
      });
      const secondSummary = parseMigrateSummary(secondMigrate.stdout);
      assert.ok(secondSummary, `missing migration summary: ${secondMigrate.stdout}`);
      assert.equal(secondSummary.created, 0);
      assert.equal(secondSummary.altered, 0);
      assert.equal(secondSummary.indexes, 0);

      // 2. Provision a restricted runtime role with DML-only privileges (zero DDL).
      await adminPool.query(
        `CREATE ROLE "${restrictedRole}" LOGIN PASSWORD '${restrictedPassword}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT`,
      );
      createdRestrictedRole = true;
      await adminPool.query(`GRANT USAGE ON SCHEMA "${schema}" TO "${restrictedRole}"`);
      await adminPool.query(
        `GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA "${schema}" TO "${restrictedRole}"`,
      );
      await adminPool.query(`ALTER ROLE "${restrictedRole}" SET search_path = "${schema}"`);
      const runtimeUrl = withSearchPath(testDatabaseUrl, schema, {
        username: restrictedRole,
        password: restrictedPassword,
      });

      // Prove the runtime role cannot execute DDL.
      const probePool = new Pool({ connectionString: runtimeUrl });
      try {
        await assert.rejects(
          () => probePool.query(`CREATE TABLE "${schema}"."_ddl_forbidden" (id int)`),
          (err) => err?.code === "42501",
        );
      } finally {
        await probePool.end();
      }

      // 3. Start auth server with the restricted runtime role (no DDL at startup).
      const port = await getFreePort();
      const authUrl = `http://127.0.0.1:${port}`;
      const mcpResource = "http://127.0.0.1:39080/mcp";
      const clientRedirectUri = "http://127.0.0.1:19999/callback";
      const clientPostLogoutUri = "http://127.0.0.1:19998/bye";

      child = spawn(process.execPath, [serverPath], {
        env: {
          ...process.env,
          DATABASE_URL: runtimeUrl,
          NODE_ENV: "production",
          AUTH_TRUST_PROXY: "false",
          PORT: String(port),
          AUTH_URL: authUrl,
          AUTH_WEB_DIR: fileURLToPath(new URL("./web", import.meta.url)),
          MCP_RESOURCES: mcpResource,
          MSTACK_LOCAL_DEMO: "true",
          BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
          RESEND_API_KEY: "",
          MSTACK_HUB_URL: "",
          MSTACK_HUB_SECRET: "",
        },
        stdio: ["ignore", "pipe", "pipe"],
      });
      child.stdout.on("data", (chunk) => {
        logs += chunk.toString("utf8");
      });
      child.stderr.on("data", (chunk) => {
        logs += chunk.toString("utf8");
      });

      const health = await waitForHealth(authUrl, child, () => logs);
      assert.deepEqual(health, {
        ok: true,
        mode: "magic-link-only",
        providers: ["magic-link"],
      });

      // 4. Discovery metadata and disabled /api/auth/token boundary.
      const oauthMeta = await fetch(`${authUrl}/.well-known/oauth-authorization-server/api/auth`).then(
        (r) => r.json(),
      );
      assert.equal(oauthMeta.issuer, `${authUrl}/api/auth`);
      assert.ok(oauthMeta.registration_endpoint);
      assert.ok(oauthMeta.authorization_endpoint);
      assert.ok(oauthMeta.token_endpoint);

      const agentMeta = await fetch(`${authUrl}/.well-known/agent-configuration`).then((r) => r.json());
      assert.ok(agentMeta && typeof agentMeta === "object");

      const disabledTokenRes = await fetch(`${authUrl}/api/auth/token`);
      assert.equal(disabledTokenRes.status, 404);

      // 5. MCP OAuth 2.1 flow: DCR -> Magic Link -> PKCE + Consent -> EdDSA at+jwt + Refresh.
      const registered = await fetch(oauthMeta.registration_endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          client_name: "pg19-e2e-mcp-client",
          redirect_uris: [clientRedirectUri],
          post_logout_redirect_uris: [clientPostLogoutUri],
          token_endpoint_auth_method: "none",
          grant_types: ["authorization_code", "refresh_token"],
          response_types: ["code"],
        }),
      }).then((r) => r.json());
      assert.ok(registered.client_id, `DCR failed: ${JSON.stringify(registered)}`);

      const authBase = `${authUrl}/api/auth`;
      const prevMagicLink = extractLastMagicLink(logs);
      const magicRes = await fetch(`${authBase}/sign-in/magic-link`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: authUrl },
        body: JSON.stringify({ email: "e2e@mstack.local", callbackURL: "/" }),
      });
      assert.equal(magicRes.ok, true);

      let verifyUrl = "";
      for (let i = 0; i < 40; i++) {
        const candidate = extractLastMagicLink(logs);
        if (candidate && candidate !== prevMagicLink) {
          verifyUrl = candidate;
          break;
        }
        await new Promise((r) => setTimeout(r, 100));
      }
      assert.ok(verifyUrl, `magic link not captured in logs:\n${logs}`);

      const verified = await fetch(verifyUrl, { redirect: "manual" });
      const cookie = verified.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; ");
      assert.ok(cookie, "expected session cookie after magic link verification");

      const session = await fetch(`${authBase}/get-session`, { headers: { cookie } }).then((r) => r.json());
      assert.equal(session.user.email, "e2e@mstack.local");
      const client = await fetch(`${authBase}/oauth2/public-client?client_id=${encodeURIComponent(registered.client_id)}`, {
        headers: { cookie },
      }).then((r) => r.json());
      assert.equal(client.client_name, "pg19-e2e-mcp-client");

      const verifier = b64url(randomBytes(32));
      const authorize = new URL(oauthMeta.authorization_endpoint);
      authorize.search = new URLSearchParams({
        response_type: "code",
        client_id: registered.client_id,
        redirect_uri: clientRedirectUri,
        scope: "openid offline_access",
        claims: JSON.stringify({ userinfo: { email: null } }),
        state: "pg19-e2e",
        code_challenge: b64url(createHash("sha256").update(verifier).digest()),
        code_challenge_method: "S256",
        resource: mcpResource,
      });

      let location = await fetch(authorize, { headers: { cookie }, redirect: "manual" }).then(
        async (r) => r.headers.get("location") ?? (await r.json()).url,
      );
      {
        const page = new URL(location, authUrl);
        assert.equal(page.pathname, "/consent");
        assert.ok(page.searchParams.get("claims")?.includes("email"));
        assert.equal((await fetch(page)).status, 200);
        page.searchParams.set("redirect_uri", "https://example.invalid/");
        assert.equal((await fetch(page)).status, 400);
        const consent = await fetch(`${authBase}/oauth2/consent`, {
          method: "POST",
          headers: { "content-type": "application/json", origin: authUrl, cookie },
          body: JSON.stringify({
            accept: true,
            oauth_query: new URL(location, authUrl).search.slice(1),
          }),
        }).then((r) => r.json());
        location = consent.url;
      }
      const code = location && new URL(location).searchParams.get("code");
      assert.ok(code, `expected authorization code, got location=${location}`);

      const token = await fetch(oauthMeta.token_endpoint, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: clientRedirectUri,
          client_id: registered.client_id,
          code_verifier: verifier,
          resource: mcpResource,
        }),
      }).then((r) => r.json());

      const parts = (token.access_token ?? "").split(".");
      assert.equal(parts.length, 3, `expected JWT access token: ${JSON.stringify(token)}`);
      const jwtHeader = decodeJwtPart(parts[0]);
      const jwtClaims = decodeJwtPart(parts[1]);
      assert.equal(jwtHeader.typ, "at+jwt");
      assert.equal(jwtHeader.alg, "EdDSA");
      assert.ok([jwtClaims.aud].flat().includes(mcpResource));
      assert.equal(jwtClaims.role, "admin");
      assert.ok(jwtClaims.sub);
      assert.equal(jwtClaims.email, undefined, "access token must not contain email PII");

      // Cryptographically verify JWT signature against JWKS.
      const jwks = await fetch(`${authBase}/jwks`).then((r) => r.json());
      const signingKey = jwks.keys.find((k) => k.kid === jwtHeader.kid);
      assert.ok(signingKey, "signing key not found in JWKS");
      const pubKey = createPublicKey({ key: signingKey, format: "jwk" });
      assert.equal(
        cryptoVerify(
          null,
          Buffer.from(`${parts[0]}.${parts[1]}`),
          pubKey,
          Buffer.from(parts[2], "base64url"),
        ),
        true,
        "EdDSA JWT signature verification failed",
      );

      // Refresh token exchange.
      assert.ok(token.refresh_token, "expected refresh_token for offline_access");
      const refreshed = await fetch(oauthMeta.token_endpoint, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: token.refresh_token,
          client_id: registered.client_id,
          resource: mcpResource,
        }),
      }).then((r) => r.json());
      assert.equal((refreshed.access_token ?? "").split(".").length, 3);

      // 6. Agent Auth E2E flow: host/create -> agent/register (host+jwt) -> capability/execute (agent+jwt).
      const hostKeys = generateKeyPairSync("ed25519");
      const hostKid = `host-${suffix}`;
      const hostPubJwk = {
        ...hostKeys.publicKey.export({ format: "jwk" }),
        kid: hostKid,
        alg: "EdDSA",
        use: "sig",
      };
      const agentKeys = generateKeyPairSync("ed25519");
      const agentKid = `agent-${suffix}`;
      const agentPubJwk = {
        ...agentKeys.publicKey.export({ format: "jwk" }),
        kid: agentKid,
        alg: "EdDSA",
        use: "sig",
      };

      const hostRes = await fetch(`${authBase}/host/create`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: authUrl, cookie },
        body: JSON.stringify({ name: "pg19-test-host", public_key: hostPubJwk }),
      });
      const hostBody = await hostRes.json();
      assert.equal(hostRes.ok, true, `host/create failed: ${JSON.stringify(hostBody)}`);
      assert.equal(hostBody.status, "active");
      assert.ok(hostBody.hostId);

      const nowSec = Math.floor(Date.now() / 1000);
      const hostJwt = signEdDsaJwt(
        hostKeys.privateKey,
        { alg: "EdDSA", typ: "host+jwt", kid: hostKid },
        {
          iss: hostBody.hostId,
          aud: authUrl,
          iat: nowSec,
          exp: nowSec + 60,
          jti: randomBytes(12).toString("hex"),
          agent_public_key: agentPubJwk,
        },
      );
      const agentRegRes = await fetch(`${authBase}/agent/register`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${hostJwt}`,
        },
        body: JSON.stringify({ name: "pg19-test-agent", capabilities: ["ping"] }),
      });
      const agentRegBody = await agentRegRes.json();
      assert.equal(agentRegRes.ok, true, `agent/register failed: ${JSON.stringify(agentRegBody)}`);
      assert.equal(agentRegBody.status, "active");
      assert.ok(agentRegBody.agent_id);

      const agentJwt = signEdDsaJwt(
        agentKeys.privateKey,
        { alg: "EdDSA", typ: "agent+jwt", kid: agentKid },
        {
          iss: hostBody.hostId,
          sub: agentRegBody.agent_id,
          aud: authUrl,
          iat: nowSec,
          exp: nowSec + 60,
          jti: randomBytes(12).toString("hex"),
          capabilities: ["ping"],
        },
      );
      const pingRes = await fetch(`${authBase}/capability/execute`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${agentJwt}`,
        },
        body: JSON.stringify({ capability: "ping", arguments: {} }),
      });
      const pingBody = await pingRes.json();
      assert.equal(pingRes.ok, true, `capability/execute failed: ${JSON.stringify(pingBody)}`);
      assert.equal(pingBody.data?.ok, true);
      assert.equal(pingBody.data?.capability, "ping");

      // 7. Safe dynamic logout destinations (untrusted blocked, active client origins allowed, disabled blocked).
      for (const badRedirect of [
        "https://evil.example/phish",
        "//evil.example/phish",
        "javascript:alert(1)",
        "http://user:pass@127.0.0.1:19999/after-logout",
      ]) {
        const res = await fetch(
          `${authUrl}/logout?redirect=${encodeURIComponent(badRedirect)}`,
          { redirect: "manual" },
        );
        assert.equal(res.status, 302);
        assert.equal(res.headers.get("location"), `${authUrl}/sign-in`);
      }

      const postLogoutAllowed = await fetch(
        `${authUrl}/logout?redirect=${encodeURIComponent("http://127.0.0.1:19998/bye")}`,
        { redirect: "manual" },
      );
      assert.equal(postLogoutAllowed.status, 302);
      assert.equal(postLogoutAllowed.headers.get("location"), "http://127.0.0.1:19998/bye");

      const signedOut = await fetch(
        `${authUrl}/logout?redirect=${encodeURIComponent("http://127.0.0.1:19999/after-logout")}`,
        { headers: { cookie }, redirect: "manual" },
      );
      assert.equal(signedOut.status, 302);
      assert.equal(signedOut.headers.get("location"), "http://127.0.0.1:19999/after-logout");
      assert.equal(signedOut.headers.get("cache-control"), "no-store");
      assert.ok(signedOut.headers.getSetCookie().length > 0);

      const sessionAfterLogout = await fetch(`${authBase}/get-session`, {
        headers: { cookie },
      }).then((r) => r.json());
      assert.equal(sessionAfterLogout, null);

      // Disabling the OAuth client revokes its origin from dynamic logout allowlist.
      await adminPool.query(
        `UPDATE "${schema}"."oauthClient" SET "disabled" = true WHERE "clientId" = $1`,
        [registered.client_id],
      );
      const disabledClientLogout = await fetch(
        `${authUrl}/logout?redirect=${encodeURIComponent("http://127.0.0.1:19999/after-logout")}`,
        { redirect: "manual" },
      );
      assert.equal(disabledClientLogout.status, 302);
      assert.equal(disabledClientLogout.headers.get("location"), `${authUrl}/sign-in`);

      // The OAuth flow used one request on each path. Direct clients cannot reset
      // either counter by changing a forwarded header.
      for (const endpoint of [oauthMeta.registration_endpoint, `${authBase}/sign-in/magic-link`]) {
        for (let n = 2; n <= 6; n++) {
          const response = await fetch(endpoint, {
            method: "POST",
            headers: { "content-type": "application/json", origin: authUrl, "x-forwarded-for": `192.0.2.${n}` },
            body: JSON.stringify(endpoint === oauthMeta.registration_endpoint
              ? { redirect_uris: [clientRedirectUri], token_endpoint_auth_method: "none" }
              : { email: "e2e@mstack.local" }),
          });
          if (n <= 5) assert.ok(response.ok, `${endpoint}: ${response.status}`);
          else assert.equal(response.status, 429);
        }
      }

      // 8. Graceful SIGTERM shutdown.
      const exitCode = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("SIGTERM shutdown timed out")), 5000);
        child.once("exit", (code) => {
          clearTimeout(timer);
          resolve(code);
        });
        child.kill("SIGTERM");
      });
      assert.equal(exitCode, 0);
      child = null;
    } finally {
      if (child && child.exitCode === null) {
        child.kill("SIGKILL");
      }
      await adminPool.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`).catch(() => {});
      if (createdRestrictedRole) {
        await adminPool.query(`DROP ROLE IF EXISTS "${restrictedRole}"`).catch(() => {});
      }
      await adminPool.end().catch(() => {});
    }
  },
);
