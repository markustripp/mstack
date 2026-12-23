# mstack

Build a business capability once and make it available to people and agents. A web app, a chat assistant and a scheduled workflow can all ask the same service whether an image is licensed for print. The service checks the caller’s permissions and applies the same rules each time.

[![AI Architecture. People and triggers use apps, AI assistants and workflows to call internal and external MCP services.](docs/ai-architecture.svg)](docs/ai-architecture.svg)

## Inside an mstack service

Build independent Rust MCP services. Start with the [notes service](services/template). Copy the [modules](registry) you need, own the code and track updates in [mstack.json](mstack.json).

[![Rust serves MCP tools and the internal web app. Each service uses a PostgreSQL 19 schema and separate logins for migrations and runtime.](docs/mstack.svg)](docs/mstack.svg)

[All architecture diagrams](https://mstack.mext.at/#architecture) · [Download the Excalidraw source](https://mstack.mext.at/diagrams/ai-architecture.excalidraw)

## Design

- **Standards first.** Use MCP, the Rust SDK (`rmcp`) and native client features. Add custom code only for a proven gap.
- **One service, one schema.** Rust serves the tools and optional Vite UI. In a full environment, one PostgreSQL 19 instance hosts three databases. Auth and Hub each have their own database. Services use separate schemas and roles in `apps`.
- **Keep work close to its data.** The service runs local jobs. The calling agent coordinates work across services. Measure before adding infrastructure.

## Try a UI idea

From an empty directory outside your repo, set `MSTACK_ROOT` to your mstack checkout. Use Node 26 and npm.

```sh
node "$MSTACK_ROOT/skills/mstack-prototype/start.mjs" team-overview "Team overview"
```

Edit `team-overview/src/App.tsx` and try the result in the browser. The [prototype skill](skills/mstack-prototype/SKILL.md) uses the template's React and shadcn/ui components with sample data. Restart with `npm run dev` in the generated folder. Add Rust and authentication when the screen is ready for review.

## Run the demo

From the repository root, use Docker Compose and Node.js 26.

```bash
docker compose up -d --build --wait
node services/template/scripts/smoke.mjs
docker compose logs service | grep mstack::audit
docker compose down
```

Filter `mstack::audit` by `trace_id` to see related tool calls. Each call has a `span_id`. When the client sends a valid `traceparent`, `parent_span_id` identifies the upstream span. These IDs help with diagnostics. Use the verified actor and the recorded decision for access reviews.

Compose starts PostgreSQL 19, [Auth](services/auth) on port 3081, and the service at [localhost:3080](http://localhost:3080) with MCP at `/mcp`. The test signs in through a development magic link, calls the tools and checks permissions. Compose keeps the PostgreSQL volume after shutdown.

For a native build, start a local PostgreSQL 19 container in Docker and set `DATABASE_URL` for both Auth and the service. Run `npm ci` in `services/auth` and `npm ci && npm run build` in both `services/auth/web` and `services/template/web`. After migration, start Auth with `node server.mjs` from its directory and the service with `cargo run` from `services/template`. Set a random `BETTER_AUTH_SECRET` and enable `MSTACK_LOCAL_DEMO=true` on Auth for the local demo. When running outside Compose, point `SMOKE_AUTH_LOG` at a private file containing Auth's development output. Sign-in links grant access. Keep those logs private.

Use separate URLs for each service. Run migrations with the deployment login before startup (`node server.mjs --migrate` for Auth and `cargo run -- --migrate` for Rust). Switch to the runtime login for normal use. In a disposable local database only, `MSTACK_ALLOW_DDL=1` permits running with a schema owner after migration.

## How access works

Better Auth handles sign-in and stores account data. The Rust service verifies the token's signature, issuer and intended resource. It identifies the caller by the pair `(iss, sub)`. The template checks the role on each tool call.

| Tool | Allowed roles |
| --- | --- |
| `notes_list` | viewer, editor, admin |
| `note_create` | editor, admin |

The local demo issues `admin` for the first resource in `MCP_RESOURCES` only when Auth uses a loopback URL and both Hub settings are empty. Leave demo mode off on servers. To test another role, set `SMOKE_EXPECT_ROLE` to `viewer`, `editor` or `none`. This changes the test expectation only.

For [mstack Hub](https://github.com/markustripp/mstack-hub), configure `MSTACK_HUB_URL` and `MSTACK_HUB_SECRET` on Auth. Use the same secret on the Hub. Include the Hub MCP endpoint in `MCP_RESOURCES`. Set `AUTH_ISSUERS` on each Rust service. Auth asks the Hub for registered resources and the user's role when it issues a token. A failed lookup grants no role. An app can also enforce its own membership rules, as [Headcode CMS](https://github.com/headcodecms/headcodecms) does.

Auth syncs the Hub’s live resources every 30 seconds. When a resource disappears from a valid response, Auth disables its Hub-managed registration. It restores that registration when the service returns. Entries in `MCP_RESOURCES` stay configured. Review older, unmarked registrations manually. Existing access tokens can remain valid until expiry.

### Test Microsoft Entra ID

Register a single-tenant **Web** application in a test directory. For local Auth on port 3081 use `http://localhost:3081/api/auth/callback/microsoft`. Set `AUTH_URL=http://localhost:3081`, `MICROSOFT_TENANT_ID` to the directory ID, `MICROSOFT_CLIENT_ID` and `MICROSOFT_CLIENT_SECRET` on Auth. Keep the secret outside Git. Disable demo mode.

Set `AUTH_DISABLE_MAGIC_LINK=true` to test SSO alone. Verify that `/api/auth-ui-config` lists only `microsoft` before inviting users. Missing client credentials enable the magic-link fallback. Test an authorized member, an account without a Hub grant and an account outside the tenant. Check the actual tool calls as well as sign-in.

## Components and operation

- The template uses Axum, `rmcp 3.11.0` and `sqlx 0.9` with PostgreSQL 19. Auth runs on Node 26 with `pg`. Rust serves the built Vite UI. The registry includes authentication, audit, membership, database (`db-postgres`) and event modules.
- Run one PostgreSQL 19 instance per environment: Auth and Hub each have their own database, while app services share an `apps` database with dedicated schemas and roles.
- Services connect with a restricted runtime `DATABASE_URL` (no schema `CREATE`). Before starting a release with new migrations, run the same binary with `--migrate` using the deployment role.
- Wrap multi-statement writes in SQLx transactions (`pool.begin()`). Keep network calls outside transactions and write delivery requests to the outbox. Rust tests require `TEST_DATABASE_URL` pointing to a disposable PostgreSQL database.
- Back up PostgreSQL with `infra/postgres/backup.sh`. Services with local files (such as Headcode CMS media in `/data`) back up `/data` alongside PostgreSQL. Set `MSTACK_BACKUP_DIR` on the host. The default keeps roughly a week of local copies. A local copy cannot protect against loss of the host.
- [CI](.github/workflows/ci.yml) checks the template and builds images. [CVE Radar](infra/ci/cve-radar.yml) is an optional workflow. Before an upgrade, test a restore into a disposable database, run `--migrate` with the deployment role, then check health, authentication and tool access.

## Agent instructions

Read [AGENTS.md](AGENTS.md) and choose a task. [Create a service](skills/mstack-init/SKILL.md) · [Sync modules](skills/mstack-sync/SKILL.md) · [Audit](skills/mstack-audit/SKILL.md) · [Deploy](skills/mstack-deploy/SKILL.md) · [Move a service](skills/mstack-move/SKILL.md)

[Architecture](https://mstack.mext.at) · [Headcode CMS](https://headcodecms.com) · [Articles](https://mext.at)

## License

MIT


### PostgreSQL on a single Uncloud host

Run `infra/postgres/provision.sh auth hub my_app` as root. The script starts a private PostgreSQL container on the existing `uncloud` network and writes separate environment files to `/etc/mstack-postgres`. Pass `migrate_my_app.env` only to a one-shot container running the release binary with `--migrate`. Repeat provisioning to restrict access to migration metadata and audit history. Run the application with `runtime_my_app.env`. Keep both files out of Git.

Schedule `infra/postgres/backup.sh` on the host. It exports global roles, databases and media directories from Docker volumes ending in `_data`. Restrict access to the backups because they include password hashes and Auth data. Run `infra/postgres/check-restore.sh <backup-directory>` to verify checksums, read media archives and restore into a temporary offline PostgreSQL container. Allow enough memory for the restored database. Verify the affected site or app separately before switching traffic.
