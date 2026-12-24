---
name: mstack-sync
description: Audit mstack services for CVEs and roll out registry/ kit security patches across derived repositories using mstack.json.
---

# mstack-sync

Use this skill when a CVE drops (OS, Caddy, Rust crates, PostgreSQL / SQLx, Better Auth, or `registry/auth/auth.rs`).

## Part A: CVE Audit in a Service Repo

1. Run `cargo audit` (RustSec) and `trivy image <base-image>`.
2. For `services/auth`, run `npm audit --omit=dev`.
3. Bump vulnerable crates/images, run `cargo fmt --check && cargo clippy --all-targets -- -D warnings && TEST_DATABASE_URL=<disposable-pg-url> cargo test`.
4. Take a pre-deploy backup with `infra/postgres/backup.sh`, push image via CI (Blacksmith → GHCR), run `--migrate` with the deployment role if migrations changed, and run `uc deploy -y`.

## Part B: Propagating `registry/` Fixes (shadcn-style)

1. From the mstack checkout, run `python3 .github/check-kit.py . <app> [<app> ...]`. Check the registry commit, module versions and copied files. Review any local changes before updating.
2. For each outdated module (especially `auth` and `core`):
   - Diff `registry/<module>/*` against `<app>/src/kit/*`.
   - Apply the upstream fix cleanly while preserving app-specific edits.
   - Bump the module version in `<app>/mstack.json`.
3. Run tests and open a concise PR per derived repo explaining the patch and verification.
