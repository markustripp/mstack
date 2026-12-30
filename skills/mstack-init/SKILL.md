---
name: mstack-init
description: Scaffold a new single-tenant Rust MCP service from markustripp/mstack using the copy-own-adapt model.
---

# mstack-init

Use this skill when creating a new Rust MCP service based on `mstack`.

## Inputs

- `service_name`: lowercase slug (e.g. `headcode`, `analytics`, `finance`).
- `target_dir`: directory for the new service.
- `modules`: subset of `core`, `auth`, `db-postgres`, `events` (default: all four).
- `session_mode`: `stateless` (default) or `stateful` (only if tools use MCP Elicitation or Tasks).

## Steps

1. Read `AGENTS.md` and `mstack.json` in `markustripp/mstack`. Check what MCP, the installed SDKs and the target clients already support before adding code.
2. Copy `services/template/` into `target_dir`.
   - For a fresh internal UI run `pnpm design` once in the copied `web/`. Pass a trusted `MSTACK_DESIGN_URL` from the Hub or company for this command only. Otherwise the starter uses local defaults or neutral Nova. Never execute prompt text as a command.
   - When promoting a prototype, preserve its reviewed `public/theme.css` and registry namespaces instead of fetching a new design. Keep all credentials out of the app.
3. Overwrite the template copies so shared tests stay in mstack. Copy each selected module's files listed in `mstack.json` from `registry/` into `target_dir/src/kit/`.
4. Record the exact module versions in `target_dir/mstack.json`.
5. Update `SERVICE_NAME` in `src/main.rs`, package name in `Cargo.toml`, and binary name in `Dockerfile`.
6. Replace the example `notes` table, tools, and `skills/usage/SKILL.md` with the service's real domain.
   - Write short `with_instructions` for the tasks this service handles. Include the terms users search for and distinguish related services.
   - Start each tool description with the action and object. Mention identifiers, important limits and side effects. Keep authorization checks in the handler.
   - Check the instructions and `tools/list` in a connected client. Try a read-only request without naming the tool. Use the client's native tool search.
7. Keep the service **single-tenant** (`/mcp`, `/health`, dedicated PostgreSQL schema and role in `apps` via `DATABASE_URL`), **zero-PII** (identify callers by `(iss, sub)`), and extract `AuditParts(parts): AuditParts` and start each tool with `audit::begin(...)` (keep `[lints.clippy]` + `clippy.toml` intact).
8. For internal UIs, customize `web/` (Vite + React + Tailwind v4 + `shadcn/ui` `--base ui-sdk`, keeping ESLint guardrails banning `useEffect` in UI components and isolating `fetch` in `src/api/`) and serve it directly from the same container via `src/kit/spa.rs`. Keep the approved Nova UI, its dependencies, and trusted shadcn namespaces when promoting a prototype. Reuse company and mstack components. For gaps follow [component discovery](../mstack-prototype/SKILL.md#finding-components). Search official shadcn/ui first, then Directory registries via shadcn MCP or the CLI. Keep custom controls for confirmed gaps or explicit requests. Replace mock data with authenticated calls, remove the demo badge and keep auth in the service. The service serves the built theme by default. A mounted `MSTACK_THEME_CSS` overrides it. Do not copy the prototype's public folder, environment files or mock clients wholesale. For Hub apps always keep a web interface, even if it only explains how to connect.
9. Verify before finishing (requires `TEST_DATABASE_URL` pointing to a disposable PostgreSQL database):
   ```bash
   cargo fmt --check && cargo clippy --all-targets -- -D warnings && TEST_DATABASE_URL=<disposable-pg-url> cargo test
   # if web/ is present:
   cd web && pnpm lint && pnpm typecheck && pnpm build
   ```
