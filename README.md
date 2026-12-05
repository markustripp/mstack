# mstack

An agent-first **MCP SDK and backend stack for Rust**, built on [`rmcp`](https://github.com/modelcontextprotocol/rust-sdk) — the official Rust MCP SDK (created by Anthropic's Model Context Protocol team).

> Architecture overview & diagrams: **[mstack.mext.at](https://mstack.mext.at)** · Internal MCP App Store: **[`mstack-hub`](https://github.com/markustripp/mstack-hub)** · Flagship CMS: **[Headcode CMS](https://headcodecms.com)**

- **Starts in milliseconds** — ~14 ms boot including database migrations.
- **Memory in MB, not GB** — ~7 MiB RAM per service; run 100+ isolated internal MCP services on one €4 ARM server.
- **Built for agents** — coding agents scaffold, deploy, back up, move services across hosts, and patch CVEs from Linux to app code.
- **Copy, own, adapt** — like `shadcn/ui`, `mstack` copies small, readable Rust files into your repo. No black-box library, no lock-in.
- **No Kubernetes, no Postgres clusters, no $200/mo PaaS bills.**

---

## Why not the old way?

| | Old stack | `mstack` |
|---|---|---|
| **Orchestration** | Kubernetes or heavy PaaS UIs (1–2 GB RAM just idling) | Standard containers + [Uncloud](https://uncloud.run) (~70 MiB RAM for Caddy + WireGuard mesh) |
| **Deployments** | Manual SSH scripts, click-ops dashboards, slow x86 builds | 100 % CLI/agent-driven (`uc`, `gh`, `vercel dns`, Blacksmith ARM64 → GHCR) |
| **Database** | One shared Postgres cluster, `tenant_id`/`project_id` in every query | One embedded [Turso](https://turso.tech) Rust DB file per service (`~7 MiB` RAM, zero network hop) |
| **Backups** | Complex cluster dumps, broken volume snapshots | Single-file `VACUUM INTO` snapshot → encrypted `restic` to S3 |
| **Scaling / Moves** | Re-architect DB + wait on DNS propagation | Move one container + `.db` file over WireGuard mesh, zero DNS wait |
| **Security patching** | Months of OS/DB/runtime drift | `unattended-upgrades` + daily `cargo audit`/`trivy` + agent PRs via `mstack.json` |
| **Docs & Setup** | 40-page human tutorials | This README for humans; `skills/` for coding agents |

---

## What's inside

- **Copy, own, adapt (`registry/`):** Plain Rust modules (`mcp.rs`, `auth.rs`, `db.rs`, `events.rs`, `members.rs`, `skills.rs`, `storage.rs`) — no traits, no hidden framework magic. Single-tenant by design: one container, one `.db` file, routes at `/mcp` and `/health` (no `tenant_id`, no `project_id`).
- **Rust + `rmcp 3.11`:** Stateless by default, optional stateful sessions for MCP **Elicitation** & **Tasks**, built-in **MCP Skills (`skills-fs`)** served straight from your server with SHA-256 verification. Rule of thumb: deterministic, service-local jobs belong inside the MCP service as **MCP Tasks**; cross-service LLM workflows belong in the orchestrator/agent.
- **Native Turso (`0.9`):** Embedded Rust SQLite rewrite with MVCC (`BEGIN CONCURRENT` + automatic conflict retry), `PRAGMA user_version` migrations, and online `VACUUM INTO` backups — no `sqlx` layer needed. Unless a single service needs 100+ tables, 100M+ rows, or Postgres-only extensions, an embedded `.db` file beats a shared database cluster on speed, isolation, and cost.
- **Zero-PII Auth (`services/auth`):** Powered by [Better Auth](https://better-auth.com) — magic links by default, plus email/password, social login, OAuth 2.1 (`@better-auth/mcp`, `@better-auth/cimd`, `@better-auth/agent-auth`), and enterprise SSO when needed. Services verify RFC 9068 JWTs via multi-issuer JWKS and only ever see `sub` (never emails or secrets).
- **Pub/Sub Event Outbox:** Services write domain events (e.g. `headcode.published`, `analytics.dataset.updated`, `user.notify`) with a CloudEvents `source` inside the same DB transaction. A background worker delivers HMAC-SHA256-signed webhooks to Vercel Eve, Mastra, or any HTTP endpoint.
- **Agent-First Observability & Provider-Neutral:** Services log structured JSON via `tracing` to `stdout` (`uc logs` by default, 0 MB overhead). When scaling to multiple services, add self-hosted **OpenObserve** (Rust + Apache DataFusion, ~200 MiB RAM on ARM64, built-in native MCP server at `/api/default/mcp` for agent evals, debugging, and automated fix PRs) via Vector. Hetzner ARM64, Kiri, Vercel DNS, and OpenObserve are the defaults — swap any piece without touching app code.

---

## Fast patching across all 5 layers — zero manual work

No manual patching, no SSH maintenance weekends — **agents detect, audit, test, and roll out updates automatically** across every layer:

| Layer | Mechanism | Typical downtime |
|---|---|---|
| **OS (Linux / Docker)** | `unattended-upgrades` daily; critical kernel CVE → agent spins up fresh host, moves services via Uncloud, deletes old host | 0 s / ~2 s |
| **Infra (`uncloudd`, `caddy`)** | `uncloudd` updates don't restart apps; agent rolls proxy via `uc caddy deploy` | 0–2 s |
| **Libs & Base Image** | Daily `cargo audit` + `trivy` → agent opens PR → Blacksmith ARM64 build (~45 s) → GHCR → `uc deploy` | 0 s (stateless) / ~1–2 s (stateful) |
| **Database (`turso`)** | Compiled into the binary — patched like any Rust crate, with pre-deploy `VACUUM INTO` backup | ~1–2 s |
| **Auth / Web** | Vercel frontend switches atomically; Better Auth rolls via `uc deploy` with `SIGTERM` shutdown | 0 s / ~1–2 s |

Single-writer embedded DBs intentionally trade 1–2 seconds on container swap (`stop-first` + `SIGTERM` + 14 ms Rust boot) for massive simplicity and isolation. Cached frontends never notice.

---

## Getting started (for your coding agent)

`mstack` is not meant to be set up manually. Point Claude Code, Codex, Cursor, or Antigravity at this repo:

> "Use the skills in `markustripp/mstack` to scaffold a new MCP service called `my-service` and deploy it."

- Agent instructions: [`AGENTS.md`](AGENTS.md)
- Registry manifest: [`mstack.json`](mstack.json)
- Agent playbooks: [`skills/mstack-init`](skills/mstack-init/SKILL.md), [`skills/mstack-deploy`](skills/mstack-deploy/SKILL.md), [`skills/mstack-move`](skills/mstack-move/SKILL.md), [`skills/mstack-sync`](skills/mstack-sync/SKILL.md), [`skills/mstack-audit`](skills/mstack-audit/SKILL.md)

## Ecosystem

- **[mstack.mext.at](https://mstack.mext.at)** — Architecture overview, diagrams, and walkthrough
- **[`markustripp/mstack-hub`](https://github.com/markustripp/mstack-hub)** — Scale `mstack` services into an internal MCP App Store (catalog, role bundles, zero-PII onboarding)
- **[Headcode CMS](https://headcodecms.com)** ([`headcodecms/headcodecms`](https://github.com/headcodecms/headcodecms)) — Single-tenant agentic web CMS built on `mstack`
- **[mext.at](https://mext.at)** — Articles and notes by Markus Tripp

## License

MIT
