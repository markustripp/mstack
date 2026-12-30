# mstack — Agent Guide

This repo is an agent-first kit for building, deploying, and patching single-tenant Rust MCP services. Humans read `README.md`; agents execute everything via `skills/`.

## Philosophy

- **Standards first.** Check MCP, installed SDKs and client features before writing custom code. Wait for upstream support when the use case allows it. Measure before adding infrastructure.
- **Simple, fast, secure.** mstack must remain fully functional without mstack-hub. The Hub simplifies discovery, configuration, access management and governance across multiple applications. Keep mstack-audit and agent frameworks optional.
- **Separation of concerns.** Prefer deep modules with small interfaces. Keep each decision in one place. For example, the Hub publishes public design files. The mstack starter owns source selection, validation and installation. Apps use local files.
- **Build business capabilities independently of the agents that use them.** Expose reusable tools through MCP. Keep business rules, authorization and audit in the service so clients and workflow engines can change independently.
- **Every consequential action must be attributable, explainable and verifiable.** Record the caller, authority, target and outcome. Workflows link the decision and approval to the actual effect. Keep secrets, personal details and raw prompts out of logs.
- **Simple first.** Plain functions and structs. Add a trait or generic only when a second implementation exists.
- **Before adding a Rust service**, ask whether an existing service can own the operation. Consider which changes must commit together and which need separate permissions or deployments.
- **Copy, own, adapt.** Never publish `mstack` as a black-box framework crate. Copy modules from `registry/` into `<app>/src/kit/` and record their versions in `<app>/mstack.json`.
- **Single-tenant by default.** One container and its own PostgreSQL 19 database or schema/role per service/project (per-environment single instance: Auth and Hub use dedicated databases; app services use dedicated schemas and roles in the `apps` database). Routes are `/mcp` and `/health` (no `tenant_id`, no `project_id`).
- **Zero PII in services.** Verify RFC 9068 JWTs via multi-issuer JWKS; identify callers by `(iss, sub)`. Send user notifications and cross-service events as HMAC-signed pub/sub webhooks via the local `outbox` table.
- **Workflow boundary (MCP Tasks vs. Agents).** Deterministic, service-local jobs (bulk imports, exports, re-indexing) belong *inside* the MCP service as **MCP Tasks** backed by the service's PostgreSQL schema/database (no second database). Cross-service or LLM-driven workflows belong in the calling **agent / orchestrator**, not inside the MCP service.
- **No `unwrap()`, `expect()`, `panic!`, or `todo!` outside tests.** Mechanically enforced via `[lints.clippy]` in `Cargo.toml` + `clippy.toml` (`allow-*-in-tests = true`). Prefer `audit::begin(...)` as the default entry point in every `#[tool]` handler so the shortest path is audited. Always handle `SIGTERM` and `SIGINT` gracefully.
- **Writing style.** Short, direct, no AI filler (follow `unslop` principles).

## Layout

- `compose.yaml` — 3-minute local quickstart (PostgreSQL 19 in Docker + `services/auth` + `services/template`).
- `registry/` — Source of truth for copyable Rust modules (`core` incl. `audit.rs` & `spa.rs`, `auth`, `db-postgres`, `events`, `members`).
- `mstack.json` — Module versions, target paths, and required Cargo dependencies.
- `services/template/` — Compilable reference service embedding all `registry/` modules, `web/` (Vite + Tailwind v4 + `shadcn/ui` `--base ui-sdk` SPA with Dune ESLint guardrails), and `scripts/smoke.mjs`.
- `services/auth/` — Better Auth server (Node 26 + `pg`, embedded Vite + `shadcn/ui` SPA in `web/`, Magic Link default, `@better-auth/mcp`, `@better-auth/cimd`, `@better-auth/agent-auth`).
- `infra/` — Uncloud Compose templates, PostgreSQL backup script (`infra/postgres/backup.sh`), agent-first observability (OpenObserve on Rust + DataFusion with built-in MCP server, Vector, Beszel), provider helpers (`providers/hetzner/`), and CI templates. The daily scan runs from `.github/workflows/security.yml`.
- `skills/` — Executable agent playbooks:
  - `skills/mstack-prototype/SKILL.md` — Start a local Business App with synthetic data.
  - `skills/mstack-init/SKILL.md` — Scaffold a new MCP service.
  - `skills/mstack-deploy/SKILL.md` — Provision host, init Uncloud, set DNS, deploy, smoke test.
  - `skills/mstack-move/SKILL.md` — Move a service (and local files, if any) to another host.
  - `skills/mstack-sync/SKILL.md` — Propagate `registry/` security fixes across derived repos using `mstack.json`.
  - `skills/mstack-audit/SKILL.md` — Source-first security audit (trust boundaries + hunter/verifier pass).

## Tests

Keep shared Rust tests in the template, after the production code in each module. Distribute only the source from `registry/`. Prefer end-to-end checks for user flows. Keep focused tests for security boundaries, failure cases and data integrity. Rust tests require `TEST_DATABASE_URL` pointing to a disposable PostgreSQL database.

## Independent review before release

Have a second reviewer inspect the diff against current upstream documentation and the threat model. Report concrete failures first. Check role isolation, concurrency, retries, query counts and restore. Suggest deletions only when the remaining tests exercise the same risk. Verify changes with the real database and a user flow before release. Never give the reviewer secrets or production data.

## Verification before commits

```bash
cd services/template && cargo fmt --check && cargo clippy --all-targets -- -D warnings && TEST_DATABASE_URL=<disposable-pg-url> cargo test
cd services/template/web && pnpm lint && pnpm typecheck && pnpm build
cd services/auth/web && pnpm lint && pnpm typecheck && pnpm build
```
