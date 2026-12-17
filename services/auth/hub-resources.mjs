import { randomUUID } from "node:crypto";

// Only retire rows created by this sync. A manual disable stays in force.
const active = JSON.stringify({ mstack: "hub" });
const retired = JSON.stringify({ mstack: "retired" });

export function syncResources(db, configured, list) {
  if (!Array.isArray(list)) throw new Error("Missing Hub resources");
  const targets = new Set(configured);
  for (const item of list) {
    const url = typeof item === "string" ? item : item?.resource;
    if (typeof url !== "string" || !["https:", "http:"].includes(new URL(url).protocol))
      throw new Error("Invalid Hub resource");
    targets.add(url);
  }

  const now = new Date().toISOString();
  const insert = db.prepare(
    `INSERT OR IGNORE INTO oauthResource
      (id, identifier, name, dpopBoundAccessTokensRequired, disabled, policyVersion, metadata, createdAt, updatedAt)
     VALUES (?, ?, ?, 0, 0, 1, ?, ?, ?)`,
  );
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const url of targets) {
      if (!configured.includes(url)) insert.run(randomUUID(), url, url, active, now, now);
    }
    const urls = JSON.stringify([...targets]);
    db.prepare(`UPDATE oauthResource SET disabled=1, metadata=?, updatedAt=?
      WHERE metadata=? AND disabled=0 AND identifier NOT IN (SELECT value FROM json_each(?))`)
      .run(retired, now, active, urls);
    db.prepare(`UPDATE oauthResource SET disabled=0, metadata=?, updatedAt=?
      WHERE metadata=? AND identifier IN (SELECT value FROM json_each(?))`)
      .run(active, now, retired, urls);
    // A disabled default would block registration even for unrelated services.
    for (const row of db.prepare("SELECT identifier FROM oauthResource WHERE disabled=1").all()) {
      if (!configured.includes(row.identifier)) targets.delete(row.identifier);
    }
    db.exec("COMMIT");
    return [...targets];
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
