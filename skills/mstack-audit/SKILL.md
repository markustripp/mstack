---
name: mstack-audit
description: Source-first security audit for mstack Rust MCP services using trust-boundary checks and separate hunter/verifier passes.
---

# mstack-audit

Use this skill to find logic and security bugs in service code (complementing the daily dependency scan).

For deep pre-release audits on large codebases, pair with `cloudflare/security-audit-skill`.

## Core rules

1. **Trust boundary required:** Only report a finding if it violates a concrete trust boundary (untrusted input -> unauthorized principal, resource, or data leak). Drop theoretical noise.
2. **Hunter != Verifier:** Run discovery first, then verify every candidate in a fresh pass (or subagent) whose sole job is to disprove it against the actual code. Only confirmed findings survive.

## Audit checklist (9 mstack surfaces)

1. **JWT & JWKS (`src/kit/auth.rs`):** Enforces `typ == "at+jwt"`, algorithm allowlist (`EdDSA`/`ES256`/`RS256`), `iss`, `aud` bound to this service's `/mcp` URL, `exp` with tight leeway, `azp`, JWKS TTL, and HTTP timeouts.
2. **MCP tool authorization:** Every tool extracts `auth::caller(&parts)?` and checks local roles before reading or mutating private state. No confused-deputy calls.
3. **PostgreSQL SQL (SQLx):** Parameterized queries only — no `format!` interpolation of user input. Multi-statement writes wrapped in SQLx transactions (`begin` / `commit`). Runtime `DATABASE_URL` uses a restricted role without schema `CREATE`; migrations run via `--migrate` with the deployment role.
4. **Storage:** `LocalStorage` rejects `..` and absolute paths; no user-controlled filesystem paths. Backups run outside the service via `infra/postgres/backup.sh`.
5. **Pub/Sub webhooks:** Receivers verify HMAC-SHA256 in constant time (`events::verify`) and reject stale timestamps (e.g. > 5 min). Outgoing URLs are admin-configured, never user-supplied (no SSRF).
6. **HTTP hardening:** `StreamableHttpServerConfig::with_allowed_hosts` set; private/draft routes send `Cache-Control: private, no-store`; no `unwrap()`/`expect()` on request paths.
7. **Zero-PII contract:** No emails, tokens, or secrets stored in service tables or emitted in JSON `tracing` logs.
8. **Container & host:** `Dockerfile` runs as non-root `USER`, contains no baked secrets, and firewall exposes only `22/tcp`, `80/tcp`, `443/tcp`, and `51820/udp`.
9. **Audit trail:** Check that allowed and denied calls record the tool, decision and outcome. Use `trace_id`, `span_id` and optional `parent_span_id` for correlation only. Check valid MCP `_meta.traceparent` first, then the HTTP header, then a fresh trace. Keep optional workflow `case_id` separate from the scoped `conversation_id` hash. Never log prompts or raw tool inputs or outputs.

## UI dependencies

For new controls, check the [component search order](../mstack-prototype/SKILL.md#finding-components) and run `pnpm lint` in the web app. Review registry diffs, package scripts, outbound requests and data access. Keep design deviations separate from security findings.

## Output

Produce a short list of confirmed findings with file/line references, concrete exploit path, and minimal fix.
