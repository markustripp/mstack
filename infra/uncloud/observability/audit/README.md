# Private MCP audit stream

This optional stack runs on one Linux Docker host alongside Uncloud.
Vector selects containers by name prefix and the `uncloud.service.name` label.
OpenObserve stores the resulting events locally in `default / mstack_audit`.
No port is published. Each host has its own credentials and data.

## Install or update

Copy `compose.yaml`, `.dockerignore`, `haproxy.cfg`, `vector.toml` and `start.sh`
into a root-owned directory at `/opt/mstack-audit` (mode 0700).
Use Docker Compose with BuildKit, Bash, curl, OpenSSL and Python 3.
On the host, run the following for services whose containers start with `commerce-`.

```sh
cd /opt/mstack-audit
./start.sh commerce-
docker compose ps
```

The first run creates `admin.env` and `writer.json` with mode 0600.
Keep both files and the Docker volumes when updating. Set `AUDIT_DAYS`
before setup to change the 30-day default. After editing a bind-mounted
configuration, recreate the affected container to load it.

## Inspect

Run `./tunnel.sh user@host` on your workstation with the same SSH options
you use to administer the host. Open <http://127.0.0.1:5080> and sign in
with the credentials from the host's protected `admin.env`. Keep them out of
chat and logs. Close the tunnel with Ctrl+C.

Select Logs and the `mstack_audit` stream. Filter by `case_id` when the client supplies a workflow UUID, or by `trace_id` for one trace.
A hashed `conversation_id` can cover multiple workflows. Headcode reports `content_version`
for tools that select live or draft content. Older events lack these fields.

To count tool calls per service within the selected time range, use

```sql
SELECT service, decision, status, count(DISTINCT event_id) AS calls
FROM mstack_audit
WHERE event_type = 'mcp.tool.call'
GROUP BY service, decision, status
```

Invalid bearer tokens produce `mcp.auth.denied` events. Requests without a
token receive an OAuth challenge and do not produce this event.

## Boundaries

- The collector keeps selected identifiers, role, access decision, outcome,
  timing and an optional argument hash. Treat subject IDs as pseudonymous.
  Raw arguments, messages, target IDs and error details are excluded.
- HAProxy has no network interface outside its namespace. Its Unix socket
  allows Docker discovery, inspect, events and logs. Docker inspect can expose
  container environments. Treat the relay and Vector as trusted host infrastructure.
  Only the ingestion token is mounted in Vector. Its token cannot query logs.
- The disk queue buffers accepted events during transient outages. An unavailable
  collector can miss calls. Check `docker compose logs --since 15m vector`
  for drops. Application redeployments are discovered automatically.
- This is operational telemetry. Keep binding decisions and approvals in
  application transactions. The PostgreSQL backup excludes these Docker volumes.
