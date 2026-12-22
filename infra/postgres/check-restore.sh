#!/usr/bin/env bash
# Verify one backup on a disposable, offline cluster. Supply the backup directory.
set -euo pipefail
cd "${1:?pass the directory printed by backup.sh}"
sha256sum --check SHA256SUMS
for media in *-media.tgz; do
  if [[ -f $media ]]; then tar tzf "$media" >/dev/null; fi
done
# Use a different bootstrap user so the original postgres role can be restored.
id=$(docker run --rm -d --network none --tmpfs /var/lib/postgresql:rw \
  -e POSTGRES_USER=restore_check -e POSTGRES_HOST_AUTH_METHOD=trust postgres:19-bookworm)
trap 'docker rm -f "$id" >/dev/null' EXIT
pg() { docker exec -i -u postgres "$id" "$@" -U restore_check; }
for i in {1..60}; do
  if pg pg_isready -h 127.0.0.1 -d postgres >/dev/null; then break; fi
  sleep 1
done
pg psql -X -q -v ON_ERROR_STOP=1 -d postgres <globals.sql
for db in auth hub apps; do
  pg pg_restore -e -C -d postgres <"$db.dump"
  pg psql -X -At -v ON_ERROR_STOP=1 -d "$db" -c \
    "SELECT current_database(), count(*) FROM pg_tables WHERE schemaname NOT IN ('pg_catalog','information_schema')"
done
