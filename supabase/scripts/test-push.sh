#!/usr/bin/env bash
# Checks push.sh on a scratch local database (never a real project).
# Usage: supabase/scripts/test-push.sh [database]   (default gym_push_test; the database is dropped and made again)
# Fails unless:
#   1. --dry-run on a fresh database lists every file in sort -V order and changes nothing;
#   2. the first run applies every file in sort -V order (10000 after 9990) and records each version;
#   3. the second run applies 0;
#   4. a failing file stops the run, keeps nothing from that file and records no version for it, and the next
#      run after the fix picks up from there;
#   5. --baseline records versions without running them.
set -euo pipefail
db="${1:-gym_push_test}"
here="$(cd "$(dirname "$0")/.." && pwd)"
export PGUSER="${PGUSER:-claude}" PGPASSWORD="${PGPASSWORD:-claude}" PGHOST="${PGHOST:-localhost}"
export DATABASE_URL="postgresql://$PGUSER@$PGHOST/$db"
push="$here/scripts/push.sh"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
fail() { echo "FAILED: $*"; exit 1; }
fresh() { dropdb --if-exists "$db" >/dev/null 2>&1 || true; createdb "$db"; psql -q -X -v ON_ERROR_STOP=1 -d "$db" -f "$here/tests/auth-stub.sql"; }
count() { psql -X -At -d "$db" -c "select count(*) from supabase_migrations.schema_migrations"; }

expected="$(ls "$here"/migrations/*.sql | xargs -n1 basename | sort -V)"
total="$(printf '%s\n' "$expected" | wc -l)"

# 1. Dry run.
fresh
"$push" --dry-run >"$work/dry.log"
[ "$(sed -n 's/^would apply //p' "$work/dry.log")" = "$expected" ] || fail "dry run order"
[ "$(psql -X -At -d "$db" -c "select to_regclass('supabase_migrations.schema_migrations') is null and to_regclass('public.profiles') is null")" = t ] \
  || fail "dry run changed the database"
echo "ok 1: dry run lists $total files in order, changes nothing"

# 2. First run.
"$push" >"$work/first.log" 2>&1 || { tail -20 "$work/first.log"; fail "first run"; }
[ "$(sed -n 's/^== //p' "$work/first.log")" = "$expected" ] || fail "first run order"
grep -q "^applied $total, marked 0, already applied 0$" "$work/first.log" || fail "first run summary"
[ "$(count)" = "$total" ] || fail "versions recorded"
last_old="$(printf '%s\n' "$expected" | grep -n '^9990_' | cut -d: -f1)"
first_new="$(printf '%s\n' "$expected" | grep -n '^10000_' | cut -d: -f1)"
[ -n "$first_new" ] && [ "$first_new" -gt "$last_old" ] || fail "10000 must come after 9990"
[ "$(psql -X -At -d "$db" -c "select statements[1] like '%use_last_time%' from supabase_migrations.schema_migrations where version = '10000'")" = t ] \
  || fail "statements recorded"
echo "ok 2: first run applied $total in sort -V order, 10000 after 9990"

# 3. Second run.
"$push" >"$work/second.log" 2>&1 || fail "second run"
grep -q "^applied 0, marked 0, already applied $total$" "$work/second.log" || { cat "$work/second.log"; fail "second run applied something"; }
echo "ok 3: second run applied 0"

# 4. A failing file stops the run and keeps nothing; after the fix the run picks up.
mkdir "$work/m"
cp "$here"/migrations/*.sql "$work/m/"
printf 'create table public.push_test_kept (id int);\nselect 1/0;\n' >"$work/m/99990_push_test_bad.sql"
printf 'create table public.push_test_after (id int);\n' >"$work/m/99991_push_test_after.sql"
if MIGRATIONS_DIR="$work/m" "$push" >"$work/bad.log" 2>&1; then fail "a failing file did not stop the run"; fi
grep -q "STOPPED at 99990_push_test_bad.sql" "$work/bad.log" || fail "stop message"
[ "$(psql -X -At -d "$db" -c "select to_regclass('public.push_test_kept') is null and to_regclass('public.push_test_after') is null
  and not exists (select from supabase_migrations.schema_migrations where version in ('99990', '99991'))")" = t ] \
  || fail "the failing file left something behind or the run went on"
printf 'create table public.push_test_kept (id int);\n' >"$work/m/99990_push_test_bad.sql"
MIGRATIONS_DIR="$work/m" "$push" >"$work/fixed.log" 2>&1 || { cat "$work/fixed.log"; fail "run after the fix"; }
grep -q "^applied 2, marked 0, already applied $total$" "$work/fixed.log" || { cat "$work/fixed.log"; fail "run after the fix summary"; }
echo "ok 4: a failing file stops the run and keeps nothing; the next run picks up"

# 5. Baseline: the files up to 9990 were applied by hand and never recorded (like gymbro-dev before push.sh).
fresh
for f in $(printf '%s\n' "$expected" | awk -F_ '$1 <= 9990'); do
  psql -q -X -1 -v ON_ERROR_STOP=1 -d "$db" -f "$here/migrations/$f" >/dev/null 2>&1 || fail "hand apply $f"
done
new_files="$(printf '%s\n' "$expected" | awk -F_ '$1 > 9990' | wc -l)"
"$push" --baseline 9990 >"$work/base.log" 2>&1 || { tail -5 "$work/base.log"; fail "baseline run"; }
grep -q "^applied $new_files, marked $((total - new_files)), already applied 0$" "$work/base.log" || { cat "$work/base.log"; fail "baseline summary"; }
[ "$(psql -X -At -d "$db" -c "select count(*) filter (where statements is null) = $((total - new_files)) and count(*) = $total from supabase_migrations.schema_migrations")" = t ] \
  || fail "baseline records versions without statements"
"$push" >"$work/base2.log" 2>&1 || fail "run after baseline"
grep -q "^applied 0, marked 0, already applied $total$" "$work/base2.log" || fail "run after baseline applied something"
echo "ok 5: baseline marked $((total - new_files)) hand-applied files and applied the $new_files newer ones"

dropdb "$db"
echo "test-push: all checks passed"
