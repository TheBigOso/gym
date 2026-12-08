#!/usr/bin/env bash
# Fresh local database, Supabase auth stand-in, every migration in order, then every test.
# Usage: supabase/scripts/db-test.sh <database>
# The catalog seed (scripts/catalog/seed.sql, 2871 exercises) is loaded after the migrations, the same order as a real
# push (see scripts/push-order.md), because training rows must name a real exercise. Set SKIP_SEED=1 to leave it out.
set -euo pipefail
db="${1:?database name}"
here="$(cd "$(dirname "$0")/.." && pwd)"
export PGUSER="${PGUSER:-claude}" PGPASSWORD="${PGPASSWORD:-claude}" PGHOST="${PGHOST:-localhost}"
dropdb --if-exists "$db" >/dev/null 2>&1 || true
createdb "$db"
psql -q -v ON_ERROR_STOP=1 -d "$db" -f "$here/tests/auth-stub.sql"
for f in $(ls "$here"/migrations/*.sql 2>/dev/null | sort -V); do
  psql -q -v ON_ERROR_STOP=1 -d "$db" -f "$f" || { echo "FAILED migration $f"; exit 1; }
done
seed="$here/scripts/catalog/seed.sql"
if [ -z "${SKIP_SEED:-}" ] && [ -f "$seed" ]; then
  psql -q -v ON_ERROR_STOP=1 -d "$db" -f "$seed" >/dev/null || { echo "FAILED seed $seed"; exit 1; }
fi
pass=0; fail=0
for t in $(ls "$here"/tests/*.test.sql 2>/dev/null | sort -V); do
  if psql -q -v ON_ERROR_STOP=1 -d "$db" -1 -f "$t" >"/tmp/db-test-$db.log" 2>&1; then pass=$((pass+1)); else fail=$((fail+1)); echo "FAILED test $t"; tail -5 "/tmp/db-test-$db.log"; fi
done
echo "migrations ok, tests passed $pass, failed $fail"
[ "$fail" -eq 0 ]
