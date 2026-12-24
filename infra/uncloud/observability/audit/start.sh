#!/usr/bin/env bash
# Run from a private, root-owned directory on the Docker host.
set -euo pipefail
cd "$(dirname "$0")"
umask 077
prefix=${1:?Pass the container name prefix, including the trailing dash}
[[ $prefix =~ ^[a-z0-9][a-z0-9-]*-$ ]] || exit 2
if [[ ! -e admin.env ]]; then
  password=$(openssl rand -hex 32)
  printf 'ZO_ROOT_USER_EMAIL=audit-admin@example.org\nZO_ROOT_USER_PASSWORD=Aa9!%s\n' "$password" >admin.env
fi

docker compose up -d --build openobserve docker-logs
address=$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' "$(docker compose ps -q openobserve)")
url="http://${address:?}:5080"
curl --noproxy '*' -fsS --retry 15 --retry-all-errors --retry-delay 2 --max-time 4 "$url/healthz" >/dev/null
NO_PROXY='*' python3 - "$prefix" "$url" <<'PY'
import base64, json, sys, urllib.request
from pathlib import Path

prefix = sys.argv[1]
writer = Path('writer.json')
if writer.exists():
    if json.loads(writer.read_text())['prefix'] != prefix:
        sys.exit("This collector already has a different container prefix")
else:
    env = dict(line.split('=', 1) for line in Path('admin.env').read_text().splitlines())
    admin = env['ZO_ROOT_USER_EMAIL'] + ':' + env['ZO_ROOT_USER_PASSWORD']
    request = urllib.request.Request(
        sys.argv[2] + '/api/default/ingestion-tokens',
        data=b'{"name":"vector-audit","description":"MCP audit stream"}',
        headers={'Content-Type': 'application/json',
                 'Authorization': 'Basic ' + base64.b64encode(admin.encode()).decode()})
    with urllib.request.urlopen(request, timeout=15) as response:
        token = json.load(response)['data']['token']
    with writer.open('x') as out:
        json.dump({'prefix': prefix, 'token': token}, out)
PY
docker compose up -d --build --no-deps vector
