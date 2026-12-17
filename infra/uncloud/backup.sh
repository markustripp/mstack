#!/usr/bin/env bash
# Pass each instance's latest snapshot, followed by its media directory for Headcode.
# Example: backup.sh /data/auth/backups/auth-latest.db /data/www/backups/headcode-latest.db /data/www/media
# Initialize the encrypted restic repository and configure retention separately.
set -euo pipefail

fail() { echo "$*" >&2; exit 1; }
(( $# )) || fail "Pass the *-latest.db files to back up"
max_age=${MSTACK_MAX_SNAPSHOT_MINUTES:-420}
[[ $max_age =~ ^[1-9][0-9]*$ ]] || fail "Invalid snapshot age limit"
sources=()
while (( $# )); do
  snapshot=$1
  shift
  [[ $snapshot == *-latest.db && -f $snapshot && -s $snapshot && ! -L $snapshot ]] || fail "Invalid snapshot: $snapshot"
  [[ -n $(find "$snapshot" -mmin "-$max_age" -print) ]] || fail "Stale snapshot: $snapshot"
  sources+=("$snapshot")
  if [[ ${snapshot##*/} == headcode-latest.db ]]; then
    [[ $# -gt 0 && -d ${1:-} && ! -L ${1:-} ]] || fail "Missing media directory for $snapshot"
    sources+=("$1")
    shift
  fi
done

restic backup --tag mstack -- "${sources[@]}"
