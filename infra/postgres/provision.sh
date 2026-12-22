#!/usr/bin/env bash
# Run as root on a single Uncloud host. One login + one migrator per service.
# Usage: provision.sh auth hub cms inventory order pim
set -euo pipefail
umask 077
dir=${MSTACK_PG_DIR:-/etc/mstack-postgres}
container=${MSTACK_PG_CONTAINER:-mstack-postgres}
network=${MSTACK_NETWORK:-uncloud}
install -d -m 700 "$dir"
if ! docker container inspect "$container" >/dev/null 2>&1; then
  test -s "$dir/password" || openssl rand -hex 32 >"$dir/password"
  docker run -d --name "$container" --network "$network" --restart unless-stopped \
    -v "$dir/password:/run/secrets/pg:ro" -e POSTGRES_PASSWORD_FILE=/run/secrets/pg \
    -v "${container}-data:/var/lib/postgresql" --shm-size 256m \
    postgres:19-bookworm -c shared_preload_libraries=pg_stat_statements
fi
for i in {1..60}; do
  if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres >/dev/null; then break; fi
  sleep 1
done
sql() { docker exec -i -u postgres "$container" psql -X -qAt -v ON_ERROR_STOP=1 "$@"; }
sql <<'SQL'
REVOKE CONNECT ON DATABASE postgres, template1 FROM PUBLIC;
SELECT format('CREATE DATABASE %I', name) FROM (VALUES ('apps'),('auth'),('hub')) AS d(name)
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = name) \gexec
REVOKE ALL ON DATABASE apps, auth, hub FROM PUBLIC;
SQL

for service in "$@"; do
  [[ $service =~ ^[a-z][a-z0-9_]{0,40}$ ]] || exit 2
  case "$service" in
    auth|hub) db=$service; schema=public ;;
    *) db=apps; schema=app_$service ;;
  esac
  owner=migrate_$service
  app=runtime_$service
  for role in "$owner" "$app"; do
    file="$dir/$role.env"
    if [[ ! -s $file ]]; then
      password=$(openssl rand -hex 32)
      printf 'DATABASE_URL=postgres://%s:%s@%s:5432/%s\n' "$role" "$password" "$container" "$db" >"$file"
    fi
    url=$(cat "$file")
    password=${url#*://*:}
    password=${password%%@*}
    [[ $password =~ ^[a-f0-9]{64}$ ]] || exit 2
    sql -d "$db" <<SQL
SELECT 'CREATE ROLE $role LOGIN PASSWORD ''$password''' WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '$role') \gexec
ALTER ROLE $role IN DATABASE $db SET search_path = $schema;
GRANT CONNECT ON DATABASE $db TO $role;
SQL
  done
  sql -d "$db" <<SQL
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA IF NOT EXISTS $schema;
GRANT USAGE, CREATE ON SCHEMA $schema TO $owner;
GRANT USAGE ON SCHEMA $schema TO $app;
ALTER ROLE $app NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT CONNECTION LIMIT 12;
ALTER ROLE $app SET lock_timeout = '4s';
ALTER ROLE $app SET statement_timeout = '15s';
ALTER ROLE $app SET idle_in_transaction_session_timeout = '30s';
ALTER ROLE $app SET transaction_timeout = '30s';
ALTER ROLE $owner SET lock_timeout = '5s';
ALTER DEFAULT PRIVILEGES FOR ROLE $owner IN SCHEMA $schema
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO $app;
ALTER DEFAULT PRIVILEGES FOR ROLE $owner IN SCHEMA $schema
  GRANT USAGE, SELECT ON SEQUENCES TO $app;
SELECT 'REVOKE INSERT, UPDATE, DELETE ON $schema._sqlx_migrations FROM $app'
  WHERE to_regclass('$schema._sqlx_migrations') IS NOT NULL \gexec
SELECT 'REVOKE UPDATE, DELETE ON $schema.audit_log FROM $app'
  WHERE to_regclass('$schema.audit_log') IS NOT NULL \gexec
SQL
  echo "$service ready in $db.$schema"
done
