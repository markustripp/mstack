# mstack

**Build internal business tools once — use them from web apps, AI assistants, and automated workflows.**

`mstack` is an open-source starter kit for self-hosted Rust MCP services (`rmcp`, `axum`, `sqlx`), PostgreSQL 19, OAuth 2.1 ([Better Auth](services/auth) / Microsoft Entra ID), an embedded Vite UI, and [Uncloud](https://uncloud.run) deployment.

[![AI Architecture: People and triggers use apps, AI chats, and workflows to call internal and external MCP services.](docs/ai-architecture.svg)](docs/ai-architecture.svg)

## Why mstack?

- **Every consequential action must be attributable, explainable and verifiable.** Services record tool calls. Workflows should link decisions and approvals to confirmed results.
- **Simple, fast, secure.** mstack must remain fully functional without mstack-hub. The Hub simplifies discovery, configuration, access management and governance across multiple applications. Keep mstack-audit and agent frameworks optional.
- **Build business capabilities independently of the agents that use them.** Expose reusable tools through MCP. Each service owns its business rules, enforces permissions and records what it did. Web apps, AI clients and workflow engines can change independently.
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
- **Database rollback.** Append migrations. Never edit an applied step. Start an additive SQL step with `-- backward-compatible` on its own first line only after testing the previous release against the new schema. Older runtimes with `db-postgres` 0.2.0 or later check SQLx checksums and refuse unknown steps without that marker. Roll back the binary only, without rerunning its migrator. Remove obsolete columns in a later release.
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

The [prototype skill](skills/mstack-prototype/SKILL.md) starts Vite on loopback. Replace the named `Overview` export in `team-overview/src/Overview.tsx` while pnpm installs. Start with one action and a few synthetic records. Share the URL after that action works. Add navigation in `src/App.tsx` as needed. Keep the sample-data badge.

The starter includes seven [Nova blocks](services/template/web/src/components/mstack).

| Block | Use |
| --- | --- |
| AppShell | Optional sidebar with groups, page search (⌘K or Ctrl+K) and account slot |
| Page | Heading, primary action at top right, filters and content |
| DataTable | Sort, paginate and open rows |
| RecordSheet | Edit on the right, surface errors and confirm discarded changes |
| Form fields | Text and number inputs, select, searchable and multiple choice |
| DateField and DateRangeField | Localized typing, calendar popover and ISO dates in FormData |
| Records | Combine a list with create, edit and optional delete actions |

Use the bundled shadcn controls for selection, menus, progress, charts and empty states. For dates import from `@/components/mstack/date-field`.

```tsx
<DateField name="due" label="Due" required />
<DateRangeField label="Period" startName="start" endName="end" endLabel="End date" />
```

### Company design

Start without configuration for neutral Nova. To share a design, host two optional files on a trusted static server or an mstack Hub. The URL can include a directory.

```sh
MSTACK_DESIGN_URL=https://design.example.org node "$MSTACK_ROOT/skills/mstack-prototype/start.mjs" leave "Team leave"
```

For a new service, run `MSTACK_DESIGN_URL=https://design.example.org pnpm design` once in its copied `web/` directory. The starter saves `public/theme.css` and merges registry namespaces into the project's `components.json`. Vite and the built app use the saved theme. A mounted `MSTACK_THEME_CSS` can override it at runtime. Existing apps keep their design when the provider changes or goes offline.

| File | Contents | Local override |
| --- | --- | --- |
| `theme.css` | Self-contained CSS variables such as `--primary`, `--sidebar`, `--radius` and `--app-font` | `MSTACK_THEME_CSS` |
| `components.json` | Public shadcn registry URLs for company components such as `@company/app-shell` | `MSTACK_UI_CONFIG` |

For each file, an explicit local path takes priority. An empty override skips that file. Without a design URL, the starter looks in `~/.config/mstack/`. With a URL it ignores machine defaults. A 404 skips that file. Other download errors stop setup before creating a prototype.

Use HTTPS (HTTP on loopback for development), correct MIME types (`text/css`, `application/json`), no redirects and at most 256 KiB per file. Keep CSS assets local and avoid `@import` and `url()`. Only use trusted providers. Review registry code separately before installing it.

**Component discovery.** Use company and mstack components first. Search official shadcn/ui and its examples, then the [Directory](https://ui.shadcn.com/docs/directory) before writing a custom control. Use [shadcn MCP](https://ui.shadcn.com/docs/mcp) or run `pnpm exec shadcn search @kibo-ui -q gantt` from the generated app. The CLI can resolve Directory namespaces that MCP may not see from another working directory. Inspect dependencies and changes with `shadcn add --dry-run` before installation.

**Example components.json**

```json
{
  "registries": {
    "@mstack": "https://ui.example.org/r/{name}.json",
    "@company": "https://ui.example.org/company/{name}.json"
  }
}
```

Generate the static JSON with `cd services/template/web && pnpm exec shadcn build -o dist/r`. Publish only that directory on your static host. Install company additions with e.g. `pnpm exec shadcn add @company/product-picker` from the generated app. Registry items copy source. Review diffs before updating. Keep credentials out of configuration and browser assets.

## Production setup (Uncloud & Entra ID)

- **Provision PostgreSQL on an Uncloud host:** Run `infra/postgres/provision.sh auth hub my_app` as root. It starts private PostgreSQL 19 on the `uncloud` network and writes separate `migrate_*.env` and `runtime_*.env` files to `/etc/mstack-postgres`.
- **Backups & restore checks:** Schedule `infra/postgres/backup.sh` on the host and verify recovery with `infra/postgres/check-restore.sh <backup-dir>`.
- **Connect to `mstack-hub`:** Set `MSTACK_HUB_URL` and a shared `MSTACK_HUB_SECRET` on Auth and Hub, and configure `AUTH_ISSUERS` on each service.
- **Auth rate limits.** Better Auth limits requests per IP and path in each process. Magic links and client registrations each allow five per minute. Shared app servers can exchange 120 tokens per minute per IP. Only set `AUTH_TRUST_PROXY=true` when the listener is private and the only ingress is a proxy that overwrites `X-Forwarded-For` with the client IP. Otherwise Auth uses the socket address.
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

## Roadmap

- **Connections.** Apps declare the services and operations they need. Review those permissions with the app version. Use delegated OAuth for personal access or a restricted machine identity for shared work. Operators bind credentials from their secret manager at deployment. The optional Hub shows approved connections. Keep secrets out of prompts, app manifests and audit logs.

- **Delegated access.** Let an agent act on a user's behalf within a specific scope and time limit. Distinguish delegated calls from jobs running under their own identity. Verify that a revoked grant blocks the next action.
- **Cross-service audit.** Use the [case ID](#follow-an-mcp-request) to link the initiating user, acting agent, decision, approved version and confirmed result across services and retries. Flag missing evidence, including cases where the destination accepted a request but never confirmed the change.

### Open architecture question

**Does every business function need its own Rust service?** If confirming an order and reserving stock must succeed or fail together, could one service expose a single MCP tool and handle both in one PostgreSQL transaction?

Compare two decisions separately. Where do we need independent deployments or distinct access controls? Within one service, which rules are simpler to maintain in Rust and which belong in PostgreSQL constraints or functions?

### Long-term ideas

**Company app skeletons.** [Prototype evaluation](docs/prototype-evaluation.md) covers Management, Dashboard and Planner. Test the existing shell and blocks first. Add a dedicated layout when several apps need the same interaction.

| Skeleton | First interaction |
| --- | --- |
| Management | Edit a record from a table |
| Dashboard | Filter metrics and charts |
| Planner | Select a date range and review conflicts in a calendar or timeline |
| Workspace | Inspect and edit an item across linked views |
| Assistant | Ask a question and interact with the results |

Explore two independent MCP services that teams can use across AI clients and agent frameworks.

- **Enterprise Knowledge.** Search company documents, respect each source's access rules and link results to the original passages.
- **Enterprise Memory.** Share selected observations across sessions with authorized teams. Keep personal notes private by default and let teams review, correct or delete shared entries. Business records and approvals remain authoritative in their source systems.

## Ecosystem

- **[mstack.mext.at](https://mstack.mext.at)** · Architecture overview, diagrams, and UI walkthrough
- **[`markustripp/mstack-hub`](https://github.com/markustripp/mstack-hub)** · Internal AI App Store, catalog, and role management
- **[Headcode CMS](https://headcodecms.com)** · Single-tenant agentic CMS built on `mstack`
- **[mext.at](https://mext.at)** · Articles and architecture notes

## License

MIT
