#!/usr/bin/env bash
# Run on the Docker host. Keep a complete backup until the next one is verified.
set -euo pipefail
# Keep docker exec -i from consuming the caller's remaining SSH commands.
exec </dev/null
umask 077
dir=${MSTACK_BACKUP_DIR:-/var/backups/mstack-postgres}
container=${MSTACK_PG_CONTAINER:-mstack-postgres}
install -d -m 700 "$dir"
stage=$(mktemp -d "$dir/.partial-XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
pg() { docker exec -i -u postgres "$container" "$@"; }
pg pg_dumpall --globals-only >"$stage/globals.sql"
test -s "$stage/globals.sql"
for db in auth hub apps; do
  pg pg_dump -Fc -d "$db" >"$stage/$db.dump"
  pg pg_restore --list <"$stage/$db.dump" >/dev/null
done
for volume in $(docker volume ls -q --filter name='_data$'); do
  path=$(docker volume inspect -f '{{.Mountpoint}}' "$volume")
  if [[ -d $path/media ]]; then
    tar -C "$path" -czf "$stage/$volume-media.tgz" media
  fi
done
(cd "$stage"; sha256sum -- * >SHA256SUMS)
dest="$dir/pg-backup-$(date -u +%Y%m%dT%H%M%SZ)"
mv -T "$stage" "$dest"
echo "$dest"
find "$dir" -maxdepth 1 -type d -name 'pg-backup-20??????T??????Z' -mtime +7 -exec rm -rf -- {} +
