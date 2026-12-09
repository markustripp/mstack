---
name: mstack-init
description: Scaffold a new single-tenant Rust MCP service from markustripp/mstack using the copy-own-adapt model.
---

# mstack-init

Use this skill when creating a new Rust MCP service based on `mstack`.

## Inputs

- `service_name`: lowercase slug (e.g. `headcode`, `analytics`, `finance`).
- `target_dir`: directory for the new service.
- `modules`: subset of `core`, `auth`, `db-turso`, `events` (default: all four).
- `session_mode`: `stateless` (default) or `stateful` (only if tools use MCP Elicitation or Tasks).

## Steps

1. Read `mstack.json` in `markustripp/mstack`.
2. Copy `services/template/` into `target_dir`.
3. Copy each selected module's files listed in `mstack.json` from `registry/` into `target_dir/src/kit/`.
4. Record the exact module versions in `target_dir/mstack.json`.
5. Update `SERVICE_NAME` in `src/main.rs`, package name in `Cargo.toml`, and binary name in `Dockerfile`.
6. Replace the example `notes` table, tools, and `skills/usage/SKILL.md` with the service's real domain.
7. Keep the service **single-tenant** (`/mcp`, `/health`, one `app.db` file), **zero-PII** (store only `caller.sub`), and start every `#[tool]` handler with `audit::begin(...)` (keep `[lints.clippy]` + `clippy.toml` intact).
8. For internal UIs, customize `web/` (Vite + React + Tailwind v4 + `shadcn/ui` `--base ui-sdk`, keeping ESLint guardrails banning `useEffect` in UI components and isolating `fetch` in `src/api/`) and serve it directly from the same container via `src/kit/spa.rs`. Remove `web/` if the service is headless MCP-only.
9. Verify before finishing:
   ```bash
   cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test
   # if web/ is present:
   cd web && npm run lint && npm run typecheck && npm run build
   ```
