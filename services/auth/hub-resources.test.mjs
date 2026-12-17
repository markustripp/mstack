import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { syncResources } from "./hub-resources.mjs";

test("only a valid Hub snapshot can retire and restore Hub resources", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE oauthResource (id, identifier UNIQUE, name, dpopBoundAccessTokensRequired,
    disabled DEFAULT 0, policyVersion, metadata, createdAt, updatedAt)`);
  const fixed = "https://hub.example/mcp";
  const app = "https://app.example/mcp";
  const sync = (list) => syncResources(db, [fixed], list);
  const state = () => db.prepare("SELECT disabled FROM oauthResource WHERE identifier=?").get(app).disabled;
  db.prepare("INSERT INTO oauthResource(identifier) VALUES (?), ('manual')").run(fixed);
  assert.deepEqual(sync([app, fixed, app]), [fixed, app]);
  assert.throws(() => sync([null]));
  assert.throws(() => sync(undefined));
  assert.equal(state(), 0);
  assert.deepEqual(sync([]), [fixed]);
  assert.equal(state(), 1);
  assert.equal(db.prepare("SELECT count(*) n FROM oauthResource WHERE disabled=0").get().n, 2);
  sync([{ resource: app }]);
  assert.equal(state(), 0);
  db.prepare("UPDATE oauthResource SET disabled=1 WHERE identifier=?").run(app);
  sync([]);
  assert.deepEqual(sync([app]), [fixed]);
  assert.equal(state(), 1);
  db.close();
});
