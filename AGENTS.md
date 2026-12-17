# mstack — Agent Guide

This repo is an agent-first kit for building, deploying, and patching single-tenant Rust MCP services. Humans read `README.md`; agents execute everything via `skills/`.

## Philosophy

- **Standards first.** Check MCP, installed SDKs and client features before writing custom code. Wait for upstream support when the use case allows it. Measure before adding infrastructure.
- **Simple first.** Plain functions and structs. Add a trait or generic only when a second implementation exists.
- **Copy, own, adapt.** Never publish `mstack` as a black-box framework crate. Copy modules from `registry/` into `<app>/src/kit/` and record their versions in `<app>/mstack.json`.
- **Single-tenant by default.** One container + one embedded Turso `.db` file per service/project. Routes are `/mcp` and `/health` (no `tenant_id`, no `project_id`).
- **Zero PII in services.** Verify RFC 9068 JWTs via multi-issuer JWKS; identify callers by `(iss, sub)`. Send user notifications and cross-service events as HMAC-signed pub/sub webhooks via the local `outbox` table.
- **Workflow boundary (MCP Tasks vs. Agents).** Deterministic, service-local jobs (bulk imports, exports, re-indexing, backups) belong *inside* the MCP service as **MCP Tasks** backed by the service's own Turso DB (1 DB, 1 transaction, 1 backup — no second embedded DB). Cross-service or LLM-driven workflows belong in the calling **agent / orchestrator**, not inside the MCP service.
- **No `unwrap()`, `expect()`, `panic!`, or `todo!` outside tests.** Mechanically enforced via `[lints.clippy]` in `Cargo.toml` + `clippy.toml` (`allow-*-in-tests = true`). Prefer `audit::begin(...)` as the default entry point in every `#[tool]` handler so the shortest path is audited. Always handle `SIGTERM` and `SIGINT` gracefully.
- **Writing style.** Short, direct, no AI filler (follow `unslop` principles).

## Layout

- `compose.yaml` — 3-minute local quickstart (`services/auth` + `services/template`, zero external dependencies).
- `registry/` — Source of truth for copyable Rust modules (`core` incl. `audit.rs` & `spa.rs`, `auth`, `db-turso`, `events`, `members`).
- `mstack.json` — Module versions, target paths, and required Cargo dependencies.
- `services/template/` — Compilable reference service embedding all `registry/` modules, `web/` (Vite + Tailwind v4 + `shadcn/ui` `--base ui-sdk` SPA with Dune ESLint guardrails), and `scripts/smoke.mjs`.
- `services/auth/` — Better Auth server (Node 26 + `node:sqlite`, embedded Vite + `shadcn/ui` SPA in `web/`, Magic Link default, `@better-auth/mcp`, `@better-auth/cimd`, `@better-auth/agent-auth`).
- `infra/` — Uncloud Compose templates, backup scripts, agent-first observability (OpenObserve on Rust + DataFusion with built-in MCP server, Vector, Beszel), provider helpers (`providers/hetzner/`), and Blacksmith CI / CVE radar workflows.
- `skills/` — Executable agent playbooks:
  - `skills/mstack-init/SKILL.md` — Scaffold a new MCP service.
  - `skills/mstack-deploy/SKILL.md` — Provision host, init Uncloud, set DNS, deploy, smoke test.
  - `skills/mstack-move/SKILL.md` — Move a stateful service + Turso snapshot to another host.
  - `skills/mstack-sync/SKILL.md` — Propagate `registry/` security fixes across derived repos using `mstack.json`.
  - `skills/mstack-audit/SKILL.md` — Source-first security audit (trust boundaries + hunter/verifier pass).

## Tests

Keep shared Rust tests in the template, after the production code in each module. Distribute only the source from `registry/`. Prefer end-to-end checks for user flows. Keep focused tests for security boundaries, failure cases and data integrity.

## Verification before commits

```bash
cd services/template && cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test
cd services/template/web && npm run lint && npm run typecheck && npm run build
cd services/auth/web && npm run lint && npm run typecheck && npm run build
```
