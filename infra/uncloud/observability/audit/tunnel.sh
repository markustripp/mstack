#!/usr/bin/env bash
# Pass the same options and user@host as for SSH to the Docker host.
set -euo pipefail
ip=$(ssh "$@" 'cd /opt/mstack-audit && docker inspect -f "{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}" "$(docker compose ps -q openobserve)"')
[[ $ip =~ ^[0-9.]+$ ]] || exit 1
echo 'Open http://127.0.0.1:5080 after SSH connects. Ctrl+C closes the tunnel.'
exec ssh -o ExitOnForwardFailure=yes -N -L "127.0.0.1:5080:$ip:5080" "$@"
