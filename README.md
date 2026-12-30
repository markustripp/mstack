# mstack

**Build internal business tools once — use them from web apps, AI assistants, and automated workflows.**

`mstack` is an open-source starter kit for self-hosted Rust MCP services (`rmcp`, `axum`, `sqlx`), PostgreSQL 19, OAuth 2.1 ([Better Auth](services/auth) / Microsoft Entra ID), an embedded Vite UI, and [Uncloud](https://uncloud.run) deployment.

[![AI Architecture: People and triggers use apps, AI chats, and workflows to call internal and external MCP services.](docs/ai-architecture.svg)](docs/ai-architecture.svg)

## Why mstack?

- **Every consequential action must be attributable, explainable and verifiable.** Services record tool calls. Workflows should link decisions and approvals to confirmed results.
- **One service for humans and agents.** Your internal web UI, Claude/ChatGPT, and automated workflows call the same MCP tools with the same permissions and audit logs.
- **EU data sovereignty & full control.** Host every app, auth server, and PostgreSQL database on your own EU or on-premise servers — built for GDPR and independence from the US CLOUD Act. Pair with self-hosted or EU AI inference (e.g. Hetzner in Germany) for a 100% independent AI stack.
- **Own the code, no black-box framework.** Copy modules from [`registry/`](registry) into your service and track updates via [`mstack.json`](mstack.json) (shadcn-style).
- **Isolated and zero-PII by design.** One container and one PostgreSQL schema per service. Services verify OAuth 2.1 JWTs and identify callers by `(iss, sub)` — no emails or PII in app databases.
- **Simple self-hosted operations.** Run lean Rust containers on Linux hosts with Uncloud (automatic Caddy HTTPS, WireGuard mesh, zero-downtime deploys).

## Inside an mstack service

Start from [`services/template`](services/template) and keep each capability as an independent Rust service.

[![Inside an mstack service: Rust serves MCP tools and the Vite UI, backed by an isolated PostgreSQL 19 schema.](docs/mstack.svg)](docs/mstack.svg)

| Layer | What it does |
| --- | --- |
| **MCP + Web UI** | One Rust binary (`axum` + `rmcp`) exposes typed MCP tools at `/mcp`, logs audited calls (`mstack::audit`), and serves the built Vite + `shadcn/ui` app at `/`. |
| **PostgreSQL 19** | One instance per environment: separate `auth` and `hub` databases, plus one schema and two logins per app in `apps` (`migrate_*` for deploys, restricted `runtime_*` for live traffic). |
| **Auth (OAuth 2.1)** | Shared Better Auth service ([`services/auth`](services/auth)) with Magic Link or Microsoft Entra ID. Connects to [`mstack-hub`](https://github.com/markustripp/mstack-hub) for central role lookups. |
| **Public websites** | Optional Next.js sites (e.g. [Headcode CMS](https://headcodecms.com)) read published content via HTTP API with no database credentials. |

## Follow an MCP request

Filter JSON logs by `target = 'mstack::audit'` and `event_type = 'mcp.tool.call'`. Each call has a unique `event_id`, decision, outcome and duration. Use `AuditParts(parts): AuditParts` in tool handlers to keep MCP metadata available to the audit code.

- **Workflow**. Generate one UUID per operation and reuse it across services in `params._meta["at.mext.mstack/caseId"]`. The log records it as `case_id`. Omit it when the operation is unknown.
- **Trace**. A valid W3C `_meta.traceparent` takes precedence over the HTTP `traceparent` header. If neither is valid, the service starts a new trace.
- **Conversation**. A UUID in `_meta.threadId` becomes a hash scoped to issuer, subject and client (`conversation_id`). A conversation can span several operations.

These client-provided IDs help find related calls. They never grant access or prove who initiated a workflow.

## Deploy, CI & security updates

[![Deploy, CI & Security: Git PR to GitHub CI, Uncloud deployment with migrations, and continuous security updates.](docs/deploy-security.svg)](docs/deploy-security.svg)

- **CI/CD:** [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs `cargo fmt`, `clippy`, `cargo test`, Vite builds, and smoke tests, then pushes multi-arch images to GHCR.
- **Safe Uncloud deploys:** Back up PostgreSQL and `/data` with [`infra/postgres/backup.sh`](infra/postgres/backup.sh), run `--migrate` with the deployment role, then `uc deploy` with the restricted runtime role.
- [Daily security checks](.github/workflows/security.yml) scan lockfiles, Auth and PostgreSQL images. Trivy blocks critical findings and fixable high findings. High findings without a listed fix stay visible as warnings in scheduled scans. [Dependabot](.github/dependabot.yml) checks Docker images daily and other dependencies weekly. Enable Dependabot alerts and security updates separately in GitHub for advisory-driven PRs.
- [Auth runtime](.github/workflows/auth-runtime.yml) checks the [deployed digest](infra/security/auth-image) against Node 26 LTS every six hours. [Host checks](infra/security/README.md) also verify the running process.
- On Linux, run `docker ps -q | xargs -r docker inspect --format '{{.Name}} {{.Config.Image}} {{.Image}}'` to see which images are running. Use `docker image inspect --format '{{json .RepoDigests}}' IMAGE_ID` on that host to compare registry digests with release pins. Locally built images require a separate build record.
- [mstack-sync](skills/mstack-sync/SKILL.md) checks copied modules against the registry. Review differences before applying fixes.

[All architecture diagrams](https://mstack.mext.at/#architecture) · [Download Excalidraw source](https://mstack.mext.at/diagrams/ai-architecture.excalidraw)

## Quickstart (3 minutes)

Requires Docker Compose and Node.js 26 LTS (26.15.1 or later). Use pnpm 12.18.0 for local JS development. Starts PostgreSQL 19, Auth (`:3081`), and the template Notes service (`:3080`, MCP at `/mcp`).

```bash
docker compose up -d --build --wait
node services/template/scripts/smoke.mjs
docker compose logs service | grep mstack::audit
docker compose down
```

The smoke script signs in via local Magic Link, calls `notes_list` and `note_create`, and verifies role enforcement (`viewer`, `editor`, `admin`).

### Prototype a UI first

Test an app idea with sample data before adding Rust or auth (set `MSTACK_ROOT` to this repo):

```bash
node "$MSTACK_ROOT/skills/mstack-prototype/start.mjs" team-overview "Team overview"
```

Edit `team-overview/src/App.tsx` and preview with `pnpm dev`. See [`skills/mstack-prototype`](skills/mstack-prototype/SKILL.md).

## Production setup (Uncloud & Entra ID)

- **Provision PostgreSQL on an Uncloud host:** Run `infra/postgres/provision.sh auth hub my_app` as root. It starts private PostgreSQL 19 on the `uncloud` network and writes separate `migrate_*.env` and `runtime_*.env` files to `/etc/mstack-postgres`.
- **Backups & restore checks:** Schedule `infra/postgres/backup.sh` on the host and verify recovery with `infra/postgres/check-restore.sh <backup-dir>`.
- **Connect to `mstack-hub`:** Set `MSTACK_HUB_URL` and a shared `MSTACK_HUB_SECRET` on Auth and Hub, and configure `AUTH_ISSUERS` on each service.
- **Enable Microsoft Entra ID:** Register a single-tenant Web app (`<AUTH_URL>/api/auth/callback/microsoft`), set `MICROSOFT_TENANT_ID` (directory GUID), `MICROSOFT_CLIENT_ID`, and `MICROSOFT_CLIENT_SECRET` on Auth, and disable demo mode. Add `AUTH_DISABLE_MAGIC_LINK=true` for SSO-only sign-in.

## Agent skills

AI agents operate the full lifecycle via [`AGENTS.md`](AGENTS.md) and the playbooks in [`skills/`](skills):

| Skill | Purpose |
| --- | --- |
| [`mstack-prototype`](skills/mstack-prototype/SKILL.md) | Spin up a local React + `shadcn/ui` prototype with sample data |
| [`mstack-init`](skills/mstack-init/SKILL.md) | Scaffold a new Rust MCP service from the template |
| [`mstack-deploy`](skills/mstack-deploy/SKILL.md) | Provision host, init Uncloud, set DNS, run migrations, deploy |
| [`mstack-move`](skills/mstack-move/SKILL.md) | Move a service to another host over WireGuard without DNS downtime |
| [`mstack-sync`](skills/mstack-sync/SKILL.md) | Audit CVEs and propagate `registry/` patches via `mstack.json` |
| [`mstack-audit`](skills/mstack-audit/SKILL.md) | Run a source-first security audit across trust boundaries |

## Ecosystem

- **[mstack.mext.at](https://mstack.mext.at)** · Architecture overview, diagrams, and UI walkthrough
- **[`markustripp/mstack-hub`](https://github.com/markustripp/mstack-hub)** · Internal AI App Store, catalog, and role management
- **[Headcode CMS](https://headcodecms.com)** · Single-tenant agentic CMS built on `mstack`
- **[mext.at](https://mext.at)** · Articles and architecture notes

## License

MIT
