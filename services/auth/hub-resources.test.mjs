import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { promisify } from "node:util";

import pg from "pg";

import { syncResources } from "./hub-resources.mjs";

const execFileAsync = promisify(execFile);
const { Pool } = pg;

const serverPath = fileURLToPath(new URL("./server.mjs", import.meta.url));
const testDatabaseUrl = (process.env.TEST_DATABASE_URL ?? "").trim();

function withSearchPath(baseUrl, schema) {
  const url = new URL(baseUrl);
  const existing = url.searchParams.get("options");
  url.searchParams.set("options", existing ? `${existing} -c search_path=${schema}` : `-c search_path=${schema}`);
  return url.toString();
}

test("rejects invalid Hub snapshots before touching PostgreSQL", async () => {
  const fixed = "https://hub.example/mcp";
  const unusedPool = {
    async connect() {
      throw new Error("should not connect on invalid snapshot");
    },
  };
  await assert.rejects(() => syncResources(unusedPool, [fixed], undefined), /Missing Hub resources/);
  await assert.rejects(() => syncResources(unusedPool, [fixed], [null]), /Invalid Hub resource/);
  await assert.rejects(
    () => syncResources(unusedPool, [fixed], ["ftp://bad.example/mcp"]),
    /Invalid Hub resource/,
  );
  await assert.rejects(
    () => syncResources(unusedPool, [fixed], ["javascript:alert(1)"]),
    /Invalid Hub resource/,
  );
  await assert.rejects(() => syncResources(unusedPool, [fixed], ["not-a-url"]));
});

test(
  "reconciles Hub resources in PostgreSQL while preserving manual disable and manual re-enable",
  { skip: !testDatabaseUrl ? "TEST_DATABASE_URL is not set" : false },
  async () => {
    const schema = `hub_res_test_${randomBytes(6).toString("hex")}`;
    const adminPool = new Pool({ connectionString: testDatabaseUrl });
    let pool;
    try {
      await adminPool.query(`CREATE SCHEMA "${schema}"`);
      const schemaUrl = withSearchPath(testDatabaseUrl, schema);
      await execFileAsync(process.execPath, [serverPath, "--migrate"], {
        env: { ...process.env, DATABASE_URL: schemaUrl },
      });

      pool = new Pool({ connectionString: schemaUrl });
      const fixed = "https://hub.example/mcp";
      const app = "https://app.example/mcp";
      const sync = (list) => syncResources(pool, [fixed], list);
      const getRow = async (identifier) => {
        const { rows } = await pool.query(
          `SELECT "disabled", "metadata" FROM "oauthResource" WHERE "identifier" = $1`,
          [identifier],
        );
        return rows[0];
      };
      const enabledCount = async () => {
        const { rows } = await pool.query(
          `SELECT COUNT(*)::int AS n FROM "oauthResource" WHERE COALESCE("disabled", false) = false`,
        );
        return rows[0].n;
      };

      const now = new Date();
      await pool.query(
        `INSERT INTO "oauthResource"
          ("id", "identifier", "name", "dpopBoundAccessTokensRequired", "disabled", "policyVersion", "createdAt", "updatedAt")
         VALUES ($1, $2, $2, false, false, 1, $5, $5), ($3, $4, $4, false, false, 1, $5, $5)`,
        [randomUUID(), fixed, randomUUID(), "https://manual.example/mcp", now],
      );

      // Add Hub resource (deduplicating duplicates and skipping configured).
      assert.deepEqual(await sync([app, fixed, app]), [fixed, app]);
      await assert.rejects(() => sync([null]));
      await assert.rejects(() => sync(undefined));
      assert.deepEqual(await getRow(app), { disabled: false, metadata: { mstack: "hub" } });

      // Retire Hub resource when omitted; configured and manual rows stay enabled.
      assert.deepEqual(await sync([]), [fixed]);
      assert.deepEqual(await getRow(app), { disabled: true, metadata: { mstack: "retired" } });
      assert.equal(await enabledCount(), 2);

      // Manual re-enable of a retired Hub resource is preserved across empty snapshots.
      await pool.query(`UPDATE "oauthResource" SET "disabled" = false WHERE "identifier" = $1`, [app]);
      assert.deepEqual(await sync([]), [fixed]);
      assert.deepEqual(await getRow(app), { disabled: false, metadata: { mstack: "retired" } });

      // Returning in a Hub snapshot promotes it back to active Hub management.
      assert.deepEqual(await sync([{ resource: app }]), [fixed, app]);
      assert.deepEqual(await getRow(app), { disabled: false, metadata: { mstack: "hub" } });

      // Manual disable of an active Hub resource stays in force across retire/restore cycles.
      await pool.query(`UPDATE "oauthResource" SET "disabled" = true WHERE "identifier" = $1`, [app]);
      assert.deepEqual(await sync([]), [fixed]);
      assert.deepEqual(await getRow(app), { disabled: true, metadata: { mstack: "hub" } });
      assert.deepEqual(await sync([app]), [fixed]);
      assert.deepEqual(await getRow(app), { disabled: true, metadata: { mstack: "hub" } });

      // Manual re-enable restores eligibility on the next sync.
      await pool.query(`UPDATE "oauthResource" SET "disabled" = false WHERE "identifier" = $1`, [app]);
      assert.deepEqual(await sync([app]), [fixed, app]);
      assert.deepEqual(await getRow(app), { disabled: false, metadata: { mstack: "hub" } });
    } finally {
      await pool?.end().catch(() => {});
      await adminPool.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`).catch(() => {});
      await adminPool.end().catch(() => {});
    }
  },
);
