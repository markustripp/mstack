---
name: mstack-deploy
description: Provision a Linux host, initialize Uncloud with automatic HTTPS, configure DNS, deploy an mstack service, and run an E2E check.
---

# mstack-deploy

Use this skill to bring a new `mstack` service online on any Linux VM with SSH (default: Hetzner ARM64 `cax11` + Vercel DNS).

## Prerequisites

- Image built for `linux/arm64` (preferred: Blacksmith ARM64 CI → GHCR; local dev: Kiri / Docker).
- `uc` (Uncloud CLI) installed.
- Firewall allows `22/tcp`, `80/tcp`, `443/tcp`, and `51820/udp` (WireGuard mesh).

## Steps

1. **Provision host (Hetzner example):**
   ```bash
   hcloud server create --name <host> --type cax11 --image ubuntu-24.04 --location fsn1 \
     --ssh-key <key> --firewall <fw> --user-data-from-file infra/providers/hetzner/cloud-init.yaml
   ```
2. **Initialize Uncloud (first machine in cluster):**
   ```bash
   uc machine init root@<ip> -n <host> --no-dns -y
   ```
   For additional machines in an existing cluster, run `uc machine add root@<ip> -n <host> -y`.
3. **Point DNS (Vercel DNS example):**
   ```bash
   vercel dns add <domain> <subdomain> A <ip> --scope <team>
   ```
4. **Register resource in Better Auth:**
   Add `https://<subdomain>.<domain>/mcp` to `MCP_RESOURCES` in the auth service env and redeploy `auth`.
5. **Deploy service:**
   Ensure `compose.yaml` defines `x-ports: [<subdomain>.<domain>:3080/https]` and a persistent `/data` volume, then run:
   ```bash
   uc deploy -f compose.yaml -y
   ```
6. **Verify:**
   - `GET https://<subdomain>.<domain>/health` returns `200 {"ok":true,...}`.
   - `POST https://<subdomain>.<domain>/mcp` without token returns `401` with `WWW-Authenticate: Bearer resource_metadata="..."`.
   - Complete OAuth 2.1 flow and confirm tool calls + `VACUUM INTO` snapshot succeed.
