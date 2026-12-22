# mstack

Build independent Rust MCP services. Start with the [notes service](services/template). Copy the [modules](registry) you need, own the code and track updates in [mstack.json](mstack.json).

## Design

- **Standards first.** Use MCP, the Rust SDK (`rmcp`) and native client features. Add custom code only for a proven gap.
- **One service, one data volume.** Rust serves the tools and optional Vite UI. Embedded Turso keeps the same app runnable locally and on Uncloud.
- **Keep work close to its data.** The service runs local jobs. The calling agent coordinates work across services. Measure before adding infrastructure.

## Run the demo

From the repository root, use Docker Compose and Node.js 26.

```bash
docker compose up -d --build --wait
node services/template/scripts/smoke.mjs
docker compose logs service | grep mstack::audit
docker compose down
```

The service runs at [localhost:3080](http://localhost:3080) with MCP at `/mcp`. [Auth](services/auth) runs on port 3081. The test signs in through a development magic link, calls the tools and checks permissions. Compose keeps the data volumes after shutdown.

For a native build, run `npm ci` in `services/auth` and `npm ci && npm run build` in both `services/auth/web` and `services/template/web`. Start Auth with `node server.mjs` from its directory and the service with `cargo run` from `services/template`. Set a random `BETTER_AUTH_SECRET` and enable `MSTACK_LOCAL_DEMO=true` on Auth for the local demo. When running outside Compose, point `SMOKE_AUTH_LOG` at a private file containing Auth's development output. Sign-in links grant access. Keep those logs private.

## How access works

Better Auth handles sign-in and stores account data. The Rust service verifies the token's signature, issuer and intended resource. It identifies the caller by the pair `(iss, sub)`. The template checks the role on each tool call.

| Tool | Allowed roles |
| --- | --- |
| `notes_list` | viewer, editor, admin |
| `note_create` | editor, admin |
| `backup_snapshot` | admin |

The local demo issues `admin` for the first resource in `MCP_RESOURCES` only when Auth uses a loopback URL and both Hub settings are empty. Leave demo mode off on servers. To test another role, set `SMOKE_EXPECT_ROLE` to `viewer`, `editor` or `none`. This changes the test expectation only.

For [mstack Hub](https://github.com/markustripp/mstack-hub), configure `MSTACK_HUB_URL` and `MSTACK_HUB_SECRET` on Auth. Use the same secret on the Hub. Include the Hub MCP endpoint in `MCP_RESOURCES`. Set `AUTH_ISSUERS` on each Rust service. Auth asks the Hub for registered resources and the user's role when it issues a token. A failed lookup grants no role. An app can also enforce its own membership rules, as [Headcode CMS](https://github.com/headcodecms/headcodecms) does.

Auth syncs the Hub’s live resources every 30 seconds. When a resource disappears from a valid response, Auth disables its Hub-managed registration. It restores that registration when the service returns. Entries in `MCP_RESOURCES` stay configured. Review older, unmarked registrations manually. Existing access tokens can remain valid until expiry.

### Test Microsoft Entra ID

Register a single-tenant **Web** application in a test directory. For local Auth on port 3081 use `http://localhost:3081/api/auth/callback/microsoft`. Set `AUTH_URL=http://localhost:3081`, `MICROSOFT_TENANT_ID` to the directory ID, `MICROSOFT_CLIENT_ID` and `MICROSOFT_CLIENT_SECRET` on Auth. Keep the secret outside Git. Disable demo mode.

Set `AUTH_DISABLE_MAGIC_LINK=true` to test SSO alone. Verify that `/api/auth-ui-config` lists only `microsoft` before inviting users. Missing client credentials enable the magic-link fallback. Test an authorized member, an account without a Hub grant and an account outside the tenant. Check the actual tool calls as well as sign-in.

## Components and operation

- The template uses Axum, `rmcp 3.11.0` and embedded `turso 0.9.0-pre.6`. Rust serves the built Vite UI. The registry includes authentication, audit, membership, database and event modules.
- In `db-turso` 0.3, use `?` inside `db::transaction` to preserve the database error. Convert business errors with `.into()`. The helper retries transient conflicts up to four attempts in total. Keep network calls outside the closure and write delivery requests to the outbox.
- Use one writer per data volume. The snapshot worker defaults to six-hour intervals and 48 timestamped backups. Configure `MSTACK_BACKUP_INTERVAL_MINS`, `MSTACK_BACKUP_KEEP` and a separate `MSTACK_BACKUP_DIR` per instance.
- Local snapshots share the host's failure risk. The optional [restic script](infra/uncloud/backup.sh) takes explicit `*-latest.db` files. Pass the media directory immediately after each `headcode-latest.db`. The script rejects symlinks, empty snapshots and snapshots older than the configured limit (420 minutes by default). Configure the repository and retention separately.
- [CI](.github/workflows/ci.yml) checks the template and builds images. [CVE Radar](infra/ci/cve-radar.yml) is an optional workflow. Before an upgrade, test a restore in a separate directory. Stop the old writer before starting its replacement, then check health, authentication and tool access.

## Agent instructions

Read [AGENTS.md](AGENTS.md) and choose a task. [Create a service](skills/mstack-init/SKILL.md) · [Sync modules](skills/mstack-sync/SKILL.md) · [Audit](skills/mstack-audit/SKILL.md) · [Deploy](skills/mstack-deploy/SKILL.md) · [Move a service](skills/mstack-move/SKILL.md)

[Architecture](https://mstack.mext.at) · [Headcode CMS](https://headcodecms.com) · [Articles](https://mext.at)

## License

MIT
