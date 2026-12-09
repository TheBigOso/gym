#!/usr/bin/env bash
# Puts every migration that is not applied yet on a database, in number order (sort -V), one transaction per file.
# Use this instead of `supabase db push`: the Supabase CLI sorts versions as text, so 10000 would run before 2000
# (supabase/cli issue 6036). See supabase/scripts/push-order.md.
#
# Usage:
#   DATABASE_URL='postgresql://...' supabase/scripts/push.sh            apply what is missing
#   DATABASE_URL='postgresql://...' supabase/scripts/push.sh --dry-run  list what would run, change nothing
#   DATABASE_URL='postgresql://...' supabase/scripts/push.sh --baseline 9120
#       record every file up to and including version 9120 as applied without running it (for a database whose
#       earlier files were applied by hand and never recorded); then run again without --baseline.
#
# Applied versions are kept where the Supabase CLI keeps them, supabase_migrations.schema_migrations
# (version text primary key, name text, statements text[]); the table is made when it is missing. Each file and its
# version record go in one transaction, so a file that fails leaves nothing behind and stops the run.
# DATABASE_URL comes from the environment only; never put it in a file.
set -euo pipefail

dry_run=0
baseline=""
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) dry_run=1 ;;
    --baseline) baseline="${2:?--baseline needs a version}"; shift ;;
    -h|--help) sed -n '2,17p' "$0"; exit 0 ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
  shift
done

: "${DATABASE_URL:?set DATABASE_URL in the shell (never in a file)}"
here="$(cd "$(dirname "$0")/.." && pwd)"
dir="${MIGRATIONS_DIR:-$here/migrations}"
case "$baseline" in ''|*[!0-9]*) [ -z "$baseline" ] || { echo "--baseline must be a number" >&2; exit 2; } ;; esac

q() { psql "$DATABASE_URL" -X -q -At -v ON_ERROR_STOP=1 "$@"; }

table_exists="$(q -c "select to_regclass('supabase_migrations.schema_migrations') is not null")"
if [ "$table_exists" != "t" ] && [ "$dry_run" -eq 0 ]; then
  q -c "create schema if not exists supabase_migrations;
        create table if not exists supabase_migrations.schema_migrations (
          version text primary key, name text, statements text[]);"
  table_exists=t
fi
applied=""
if [ "$table_exists" = "t" ]; then
  applied="$(q -c "select version from supabase_migrations.schema_migrations")"
fi
newest_applied="$(printf '%s\n' "$applied" | grep -E '^[0-9]+$' | sort -n | tail -1 || true)"

files="$(ls "$dir"/*.sql 2>/dev/null | xargs -n1 basename 2>/dev/null | sort -V || true)"
[ -n "$files" ] || { echo "no migrations in $dir"; exit 1; }

ran=0; skipped=0; marked=0
for f in $files; do
  version="${f%%_*}"
  name="${f#*_}"; name="${name%.sql}"
  case "$version" in ''|*[!0-9]*) echo "skipping $f: name must be <number>_<what>.sql" >&2; continue ;; esac
  if printf '%s\n' "$applied" | grep -qx "$version"; then
    skipped=$((skipped + 1)); continue
  fi
  if [ -n "$baseline" ] && [ "$version" -le "$baseline" ]; then
    if [ "$dry_run" -eq 1 ]; then echo "would mark applied $f"; else
      printf "insert into supabase_migrations.schema_migrations (version, name) values (:'v', :'n') on conflict (version) do nothing;\n" \
        | q -v v="$version" -v n="$name" -f -
      echo "marked applied $f"
    fi
    marked=$((marked + 1)); continue
  fi
  if [ -n "$newest_applied" ] && [ "$version" -lt "$newest_applied" ]; then
    echo "note: $f is older than the newest applied version $newest_applied; it runs now, in number order"
  fi
  if [ "$dry_run" -eq 1 ]; then echo "would apply $f"; ran=$((ran + 1)); continue; fi
  record="$(mktemp)"
  {
    printf '\\set body `cat %q`\n' "$dir/$f"
    printf "insert into supabase_migrations.schema_migrations (version, name, statements) values (:'v', :'n', array[:'body']);\n"
  } >"$record"
  echo "== $f"
  if ! psql "$DATABASE_URL" -X -q -1 -v ON_ERROR_STOP=1 -v v="$version" -v n="$name" -f "$dir/$f" -f "$record"; then
    rm -f "$record"
    echo "STOPPED at $f (nothing from it was kept)" >&2
    exit 1
  fi
  rm -f "$record"
  ran=$((ran + 1))
done

if [ "$dry_run" -eq 1 ]; then
  echo "dry run: would apply $ran, would mark $marked, already applied $skipped"
else
  echo "applied $ran, marked $marked, already applied $skipped"
fi
