#!/usr/bin/env bash
# Encrypted S3 backup of Turso VACUUM INTO snapshots via restic.
# Expects RESTIC_REPOSITORY, RESTIC_PASSWORD, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY.
set -euo pipefail

BACKUP_DIR="${1:-/var/lib/docker/volumes/service-data/_data/backups}"
if [ ! -d "$BACKUP_DIR" ]; then
  echo "No backup dir at $BACKUP_DIR" >&2
  exit 1
fi

restic snapshots >/dev/null 2>&1 || restic init
restic backup "$BACKUP_DIR" --tag mstack
restic forget --keep-daily 30 --keep-monthly 12 --prune
