#!/usr/bin/env bash
# Builds the catalog seed and checks it loads: fresh database with every migration (db-test.sh), then the seed twice.
# The second load must change nothing (same catalog version). Then a few searches over the real library.
# Usage: supabase/scripts/catalog/check-seed.sh <database> [exercise folder]
set -euo pipefail
db="${1:?database name}"
here="$(cd "$(dirname "$0")" && pwd)"
supa="$(cd "$here/../.." && pwd)"
src="${2:-${GYM_EXERCISES_DIR:-$supa/../src/exercises}}"
export PGUSER="${PGUSER:-claude}" PGPASSWORD="${PGPASSWORD:-claude}" PGHOST="${PGHOST:-localhost}"
out="$here/seed.sql"
python3 -I "$here/make_seed.py" --src "$src" --out "$out"
"$supa/scripts/db-test.sh" "$db"
psql -q -v ON_ERROR_STOP=1 -d "$db" -f "$out"
first="$(psql -Atq -d "$db" -c "select catalog_version()")"
psql -q -v ON_ERROR_STOP=1 -d "$db" -f "$out"
second="$(psql -Atq -d "$db" -c "select catalog_version()")"
live="$(psql -Atq -d "$db" -c "select count(*) from public.exercises where removed_at is null and id not like 't3%'")"
echo "live exercises $live, version after first load $first, after second load $second"
[ "$first" = "$second" ] || { echo "FAILED: loading the same seed again moved the version"; exit 1; }
psql -q -d "$db" -c "select kind, id, rank, total_exercises from public.search_catalog('pecs', 3)"
psql -q -d "$db" -c "select kind, id, rank, total_exercises from public.search_catalog('db row', 3)"
echo "seed ok"
