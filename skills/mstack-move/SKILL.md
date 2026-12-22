---
name: mstack-move
description: Move an mstack service (and local files, if any) to another host in an Uncloud cluster without waiting for DNS propagation.
---

# mstack-move

Use this skill when a service needs a faster server or when replacing a host for a zero-drift OS/kernel upgrade.

## Steps

1. **Add target machine** to the Uncloud cluster if not present:
   ```bash
   uc machine add root@<new-ip> -n <new-host> -y
   ```
2. **Take a pre-move backup** of PostgreSQL with `infra/postgres/backup.sh`.
3. **Transfer local files (if any):** Services keep database state in the environment's PostgreSQL 19 instance via `DATABASE_URL`. If the service stores local files (such as Headcode CMS `/data/media`), transfer that volume to the target host (owned by UID `1001:1001`).
   - If using an image not yet in a registry, transfer it server-to-server: `docker save <image> | ssh root@<new-ip> docker load`.
4. **Update placement** in `compose.yaml`:
   ```yaml
   x-machines:
     - <new-host>
   ```
5. **Deploy:**
   ```bash
   uc deploy -f compose.yaml -y
   ```
   Uncloud stops the old container (`SIGTERM`), starts the new one on `<new-host>`, and routes existing Caddy ingress over the WireGuard mesh immediately — no DNS change required.
6. **Verify:**
   - `uc inspect <service>` shows the container running on `<new-host>`.
   - `GET https://<service-url>/health` returns the new container hostname and reads existing data.
7. Optionally update DNS A-records later when retiring the old host.
