import { randomUUID } from "node:crypto";

// Only retire rows created by this sync. A manual disable stays in force.
const active = JSON.stringify({ mstack: "hub" });
const retired = JSON.stringify({ mstack: "retired" });

export async function syncResources(pool, configured, list) {
  if (!Array.isArray(list)) throw new Error("Missing Hub resources");
  const targets = new Set(configured);
  for (const item of list) {
    const url = typeof item === "string" ? item : item?.resource;
    if (typeof url !== "string" || !["https:", "http:"].includes(new URL(url).protocol)) {
      throw new Error("Invalid Hub resource");
    }
    targets.add(url);
  }

  const now = new Date();
  const targetUrls = [...targets];
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const url of targetUrls) {
      if (!configured.includes(url)) {
        await client.query(
          `INSERT INTO "oauthResource"
            ("id", "identifier", "name", "dpopBoundAccessTokensRequired", "disabled", "policyVersion", "metadata", "createdAt", "updatedAt")
           VALUES ($1, $2, $3, false, false, 1, $4::jsonb, $5, $6)
           ON CONFLICT ("identifier") DO NOTHING`,
          [randomUUID(), url, url, active, now, now],
        );
      }
    }
    await client.query(
      `UPDATE "oauthResource"
       SET "disabled" = true, "metadata" = $1::jsonb, "updatedAt" = $2
       WHERE "metadata" = $3::jsonb
         AND COALESCE("disabled", false) = false
         AND NOT ("identifier" = ANY($4::text[]))`,
      [retired, now, active, targetUrls],
    );
    await client.query(
      `UPDATE "oauthResource"
       SET "disabled" = false, "metadata" = $1::jsonb, "updatedAt" = $2
       WHERE "metadata" = $3::jsonb
         AND "identifier" = ANY($4::text[])`,
      [active, now, retired, targetUrls],
    );
    // A disabled default would block registration even for unrelated services.
    const { rows } = await client.query(
      `SELECT "identifier" FROM "oauthResource" WHERE "disabled" = true`,
    );
    for (const row of rows) {
      if (!configured.includes(row.identifier)) targets.delete(row.identifier);
    }
    await client.query("COMMIT");
    return [...targets];
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
