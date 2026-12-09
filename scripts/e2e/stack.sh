#!/usr/bin/env bash
# Local stand-in of Supabase (Auth + PostgREST + a gateway) plus the Rust api, for end to end tests of the app with
# the server switch on. Local tests only: nothing here touches a real project. See scripts/e2e/README.md.
#
# Usage:
#   scripts/e2e/stack.sh db      fresh database (drops and makes $E2E_DB), Auth migrations, repo migrations, seed
#   scripts/e2e/stack.sh up      new signing key, then start Auth, PostgREST, gateway and api (database must exist)
#   scripts/e2e/stack.sh down    stop everything this script started (keeps the run folder's keys)
#   scripts/e2e/stack.sh down --forget   also delete the run folder (keys, passwords, logs) and clear the
#                                e2e login roles' passwords
#   scripts/e2e/stack.sh env     print the app build settings (EXPO_PUBLIC_*) for the running stack
#
# Settings (environment): E2E_BIN (folder with auth/ and postgrest/ from their GitHub releases, default
# /home/claude/e2e-bin), E2E_DB (default gym_e2e), E2E_PORT_BASE (default 8240: gateway +0, auth +1, rest +2,
# api +3, web +4, rest admin +5, storage stand-in +6), E2E_RUN (run folder, default /tmp/gym-e2e-run), API_BIN (gymbro-api binary,
# default $CARGO_TARGET_DIR/debug/gymbro-api; E2E_NO_API=1 starts the rest without it), PGUSER/PGPASSWORD/PGHOST (default claude/claude/localhost).
# Keys and passwords are made fresh at run time and kept only in $E2E_RUN (mode 0700); `down` removes them.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
repo="$(cd "$here/../.." && pwd)"
bin="${E2E_BIN:-/home/claude/e2e-bin}"
db="${E2E_DB:-gym_e2e}"
base="${E2E_PORT_BASE:-8240}"
run="${E2E_RUN:-/tmp/gym-e2e-run}"
gw=$base; auth_port=$((base + 1)); rest_port=$((base + 2)); api_port=$((base + 3)); web_port=$((base + 4)); admin_port=$((base + 5)); storage_port=$((base + 6))
api_bin="${API_BIN:-${CARGO_TARGET_DIR:-/home/claude/cargo-target-e2e}/debug/gymbro-api}"
export PGUSER="${PGUSER:-claude}" PGPASSWORD="${PGPASSWORD:-claude}" PGHOST="${PGHOST:-localhost}"
gateway="http://127.0.0.1:$gw"

mkdir -p "$run"; chmod 700 "$run"
secrets="$run/secrets.env"
rand() { node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"; }

ensure_passwords() {
  if [ ! -f "$secrets" ]; then
    umask 077
    { echo "AUTH_PW=$(rand)"; echo "REST_PW=$(rand)"; echo "SVC_PW=$(rand)"; echo "LEGACY_JWT_SECRET=$(rand)$(rand)"; } >"$secrets"
  fi
  # shellcheck disable=SC1090
  . "$secrets"
}

wait_http() { # url, name
  for _ in $(seq 1 60); do curl -fsS -o /dev/null "$1" 2>/dev/null && return 0; sleep 0.5; done
  echo "$2 did not answer at $1 (log: $run/$2.log)" >&2; tail -20 "$run/$2.log" >&2 || true; return 1
}

cmd_db() {
  ensure_passwords
  dropdb --if-exists "$db"
  rm -rf "$run/storage"   # the Storage stand-in's files belong to the database being dropped
  createdb "$db"
  psql -X -q -d "$db" -v DBNAME="$db" -v auth_pw="$AUTH_PW" -v rest_pw="$REST_PW" -f "$here/prepare.sql"
  # Storage stays out of this stand-in; the migrations still need its tables (avatars bucket rules), so the
  # repo's own Storage stand-in from the test harness is used for those.
  sed -n '/^create schema if not exists storage;/,$p' "$repo/supabase/tests/auth-stub.sql" | psql -X -q -v ON_ERROR_STOP=1 -d "$db" -f -
  echo "== Supabase Auth migrations"
  GOTRUE_DB_DRIVER=postgres GOTRUE_DB_MIGRATIONS_PATH="$bin/auth/migrations" \
    DATABASE_URL="postgres://supabase_auth_admin:$AUTH_PW@127.0.0.1:5432/$db?search_path=auth&sslmode=disable" \
    GOTRUE_JWT_SECRET="$LEGACY_JWT_SECRET" API_EXTERNAL_URL="$gateway/auth/v1" GOTRUE_SITE_URL="http://127.0.0.1:$web_port" \
    "$bin/auth/auth" migrate >"$run/auth-migrate.log" 2>&1 || { tail -30 "$run/auth-migrate.log"; exit 1; }
  echo "== repo migrations (push.sh)"
  DATABASE_URL="postgresql://$PGUSER:$PGPASSWORD@$PGHOST:5432/$db" "$repo/supabase/scripts/push.sh" | tail -3
  echo "== catalog seed"
  psql -X -q -v ON_ERROR_STOP=1 -d "$db" -f "$repo/supabase/scripts/catalog/seed.sql" >/dev/null
  # The api logs in as its own e2e role, a member of gymbro_service that inherits its rights (and, like it,
  # bypasses no row level security). gymbro_service itself keeps no password: roles are shared by the whole
  # cluster, and the 10010 test checks that no password was set.
  psql -X -q -v ON_ERROR_STOP=1 -d "$db" -v svc_pw="$SVC_PW" -f - <<'SQL'
select 'create role gym_e2e_service login noinherit nobypassrls' where not exists (select from pg_roles where rolname = 'gym_e2e_service') \gexec
alter role gym_e2e_service with login nobypassrls password :'svc_pw';
grant gymbro_service to gym_e2e_service with inherit true;
SQL
  psql -X -At -d "$db" -c "select 'exercises: ' || count(*) from public.exercises"
}

start_bg() { # name, then command
  local name="$1"; shift
  nohup "$@" >"$run/$name.log" 2>&1 &
  echo $! >"$run/$name.pid"
}

cmd_up() {
  ensure_passwords
  [ -n "${E2E_NO_API:-}" ] || [ -x "$api_bin" ] || { echo "no api binary at $api_bin (build: cargo build -p gymbro-api)" >&2; exit 1; }
  umask 077
  # One signing key per run folder: kept across down/up so a web export made for it keeps working, made anew
  # after `down --forget`.
  [ -s "$run/keys.env" ] || node "$here/keys.mjs" "$gateway/auth/v1" >"$run/keys.env"
  # shellcheck disable=SC1091
  . "$run/keys.env"
  env -i PATH=/usr/bin:/bin HOME="$run" \
    GOTRUE_API_HOST=127.0.0.1 PORT="$auth_port" API_EXTERNAL_URL="$gateway/auth/v1" \
    GOTRUE_SITE_URL="http://127.0.0.1:$web_port" GOTRUE_URI_ALLOW_LIST="http://127.0.0.1:$web_port/**,http://localhost:$web_port/**" \
    GOTRUE_DB_DRIVER=postgres GOTRUE_DB_MIGRATIONS_PATH="$bin/auth/migrations" \
    DATABASE_URL="postgres://supabase_auth_admin:$AUTH_PW@127.0.0.1:5432/$db?search_path=auth&sslmode=disable" \
    GOTRUE_JWT_SECRET="$LEGACY_JWT_SECRET" GOTRUE_JWT_KEYS="$E2E_JWT_KEYS" GOTRUE_JWT_ISSUER="$gateway/auth/v1" \
    GOTRUE_JWT_AUD=authenticated GOTRUE_JWT_EXP=3600 GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated \
    GOTRUE_JWT_ADMIN_ROLES=service_role GOTRUE_MAILER_AUTOCONFIRM=true GOTRUE_EXTERNAL_EMAIL_ENABLED=true \
    GOTRUE_DISABLE_SIGNUP=false GOTRUE_MFA_TOTP_ENROLL_ENABLED=true GOTRUE_MFA_TOTP_VERIFY_ENABLED=true \
    GOTRUE_RATE_LIMIT_EMAIL_SENT=1000 GOTRUE_RATE_LIMIT_TOKEN_REFRESH=1000 GOTRUE_RATE_LIMIT_VERIFY=1000 \
    GOTRUE_RATE_LIMIT_SIGN_UP_SIGN_IN=1000 GOTRUE_LOG_LEVEL=info \
    nohup "$bin/auth/auth" serve >"$run/auth.log" 2>&1 &
  echo $! >"$run/auth.pid"
  env -i PATH=/usr/bin:/bin HOME="$run" \
    PGRST_DB_URI="postgres://authenticator:$REST_PW@127.0.0.1:5432/$db?sslmode=disable" PGRST_DB_SCHEMAS=public \
    PGRST_DB_ANON_ROLE=anon PGRST_DB_EXTRA_SEARCH_PATH=public,extensions PGRST_DB_MAX_ROWS=1000 \
    PGRST_JWT_SECRET="$E2E_JWKS" PGRST_SERVER_HOST=127.0.0.1 PGRST_SERVER_PORT="$rest_port" \
    PGRST_ADMIN_SERVER_PORT="$admin_port" PGRST_LOG_LEVEL=info \
    nohup "$bin/postgrest/postgrest" >"$run/rest.log" 2>&1 &
  echo $! >"$run/rest.pid"
  # Storage stand-in (storage.mjs): Supabase ships Storage as a Docker image only, so the app's few Storage calls
  # are answered here, as the caller's role with the repo's storage.objects rules.
  mkdir -p "$run/storage"
  start_bg storage env -i PATH=/usr/bin:/bin HOME="$run" STORAGE_ROOT="$run/storage" E2E_JWKS="$E2E_JWKS" \
    STORAGE_DB_URI="postgres://authenticator:$REST_PW@127.0.0.1:5432/$db?sslmode=disable" \
    "$(command -v node)" "$here/storage.mjs" "$storage_port"
  start_bg proxy env E2E_BLOCK_FILE="$run/block" node "$here/proxy.mjs" "$gw" "$auth_port" "$rest_port" "$storage_port"
  wait_http "http://127.0.0.1:$auth_port/health" auth
  wait_http "http://127.0.0.1:$admin_port/ready" rest
  wait_http "http://127.0.0.1:$storage_port/status" storage
  wait_http "$gateway/auth/v1/.well-known/jwks.json" proxy
  if [ -n "${E2E_NO_API:-}" ]; then echo "stack up without the api (E2E_NO_API)"; return 0; fi
  start_bg api env -i PATH=/usr/bin:/bin HOME="$run" RUST_LOG=info,gymbro=debug \
    SUPABASE_URL="$gateway" DATABASE_URL="postgres://gym_e2e_service:$SVC_PW@127.0.0.1:5432/$db?sslmode=disable" \
    SUPABASE_SECRET_KEY="$E2E_SERVICE_KEY" PORT="$api_port" API_PUBLIC_URL="http://127.0.0.1:$api_port" \
    CORS_ALLOWED_ORIGINS="http://127.0.0.1:$web_port,http://localhost:$web_port" \
    "$api_bin"
  wait_http "http://127.0.0.1:$api_port/health" api
  echo "stack up: gateway $gateway, api http://127.0.0.1:$api_port, web port for the app $web_port"
}

cmd_env() {
  # shellcheck disable=SC1091
  . "$run/keys.env"
  echo "EXPO_PUBLIC_USE_SERVER=1"
  echo "EXPO_PUBLIC_SUPABASE_URL=$gateway"
  echo "EXPO_PUBLIC_SUPABASE_ANON_KEY=$E2E_ANON_KEY"
  echo "EXPO_PUBLIC_API_URL=http://127.0.0.1:$api_port"
}

cmd_down() {
  for name in api proxy storage rest auth; do
    if [ -f "$run/$name.pid" ]; then kill "$(cat "$run/$name.pid")" 2>/dev/null || true; rm -f "$run/$name.pid"; fi
  done
  rm -f "$run/block"
  if [ "${1:-}" = "--forget" ]; then
    for r in gym_e2e_service authenticator supabase_auth_admin; do
      psql -X -q -d postgres -c "alter role $r with password null" >/dev/null 2>&1 || true
    done
    rm -rf "$run"
  fi
  echo "stack down"
}

case "${1:-}" in
  db) cmd_db ;;
  up) cmd_up ;;
  env) cmd_env ;;
  down) shift; cmd_down "${1:-}" ;;
  *) sed -n '2,19p' "$0"; exit 2 ;;
esac
