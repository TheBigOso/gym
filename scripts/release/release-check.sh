#!/usr/bin/env bash
# Release check (GYM-93.3, GYM-80.1, GYM-43): export release builds of the app with no test flag, then fail if any
# bundle (web client, web server, and native bundles when asked) holds test-only code or anything shaped like a secret.
#
# Two build modes, both by default:
#   off    the server switch off (EXPO_PUBLIC_USE_SERVER empty), models bundled: the build the checks use today.
#   ship   what really ships: the server switch on (EXPO_PUBLIC_USE_SERVER=1) and model storage mode on
#          (EXPO_PUBLIC_MODEL_SOURCE=storage). This build must also hold no .glb model (they come from Storage) and
#          must carry the Supabase address it was built with (proof the switch reached the build).
#          The Supabase address and publishable key come from the shell when set, else harmless placeholders
#          (https://release-check.invalid); a service key is never needed or allowed.
#
# Usage:
#   scripts/release/release-check.sh                     export web in both modes, scan dist/client and dist/server
#   scripts/release/release-check.sh --mode off|ship     one mode only (CI runs off on every pull request)
#   scripts/release/release-check.sh --native            also export ios and android (in ship mode, or in off mode
#                                                        when only off is asked) and scan those bundles
#   scripts/release/release-check.sh --scan <dir>        scan an existing export folder only (no build)
#   KEEP=1 scripts/release/release-check.sh              keep the temp export folders for a look afterwards
#
# The exports run under flock -o /tmp/gym-heavy.lock so they never fight other heavy jobs on a shared machine.
# Exit code 0 when clean, 1 when the scan or a ship mode check finds anything, 2 on bad usage, 3 when an export fails.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
repo="$(cd "$here/../.." && pwd)"
app="${APP_DIR:-$repo/gymbro}"
lock="${HEAVY_LOCK:-/tmp/gym-heavy.lock}"
scanner="$here/scan_bundles.py"
placeholder_url="https://release-check.invalid"

native=0
scan_only=""
mode="both"
while [ $# -gt 0 ]; do
  case "$1" in
    --native) native=1 ;;
    --scan) scan_only="${2:?folder}"; shift ;;
    --mode) mode="${2:?off, ship or both}"; shift ;;
    -h|--help) sed -n '2,23p' "$0"; exit 0 ;;
    *) echo "unknown option $1" >&2; exit 2 ;;
  esac
  shift
done
case "$mode" in off|ship|both) ;; *) echo "unknown mode $mode (want off, ship or both)" >&2; exit 2 ;; esac

if [ -n "$scan_only" ]; then
  exec python3 -I "$scanner" "$scan_only"
fi

# A release build must never carry the test flag, from the shell or from a .env file Expo would load.
unset EXPO_PUBLIC_TEST_BUILD
for envfile in "$app"/.env "$app"/.env.local "$app"/.env.production "$app"/.env.production.local; do
  if [ -f "$envfile" ] && grep -Eq '^[[:space:]]*(export[[:space:]]+)?EXPO_PUBLIC_TEST_BUILD=' "$envfile"; then
    echo "FAIL: $envfile sets EXPO_PUBLIC_TEST_BUILD; a release build must not." >&2
    exit 1
  fi
done

out="$(mktemp -d "${TMPDIR:-/tmp}/gym-release-XXXXXX")"
if [ "${KEEP:-0}" != "1" ]; then trap 'rm -rf "$out"' EXIT; fi
log="$out/export.log"
echo "release export into $out (log $log)"

# Values set in the shell win over gymbro/.env files (Expo never overwrites a variable that is already set, even
# to an empty value), so each mode sets every switch it depends on explicitly.
ship_url="${EXPO_PUBLIC_SUPABASE_URL:-$placeholder_url}"
ship_key="${EXPO_PUBLIC_SUPABASE_ANON_KEY:-release-check-placeholder-publishable-key}"

export_platform() {
  local which="$1" platform="$2" dest="$3"
  local -a envs=(NODE_ENV=production CI=1 EXPO_NO_TELEMETRY=1)
  if [ "$which" = "ship" ]; then
    envs+=(EXPO_PUBLIC_USE_SERVER=1 EXPO_PUBLIC_MODEL_SOURCE=storage
           EXPO_PUBLIC_SUPABASE_URL="$ship_url" EXPO_PUBLIC_SUPABASE_ANON_KEY="$ship_key")
  else
    envs+=(EXPO_PUBLIC_USE_SERVER= EXPO_PUBLIC_MODEL_SOURCE=)
  fi
  echo "== export $which $platform"
  echo "== export $which $platform" >>"$log"
  # No --dev: the same settings a store or hosting release uses.
  if ! (cd "$app" && env "${envs[@]}" flock -o "$lock" npx expo export -p "$platform" --output-dir "$dest" --clear) >>"$log" 2>&1; then
    echo "FAIL: expo export -p $platform ($which mode) failed; last lines of the log:" >&2
    tail -20 "$log" >&2
    exit 3
  fi
}

modes=()
case "$mode" in off) modes=(off) ;; ship) modes=(ship) ;; both) modes=(off ship) ;; esac
native_mode="${modes[${#modes[@]}-1]}"

targets=()
ship_targets=()
for m in "${modes[@]}"; do
  export_platform "$m" web "$out/$m-web"
  targets+=("$out/$m-web")
  [ "$m" = "ship" ] && ship_targets+=("$out/$m-web")
  if [ "$native" = "1" ] && [ "$m" = "$native_mode" ]; then
    export_platform "$m" ios "$out/$m-ios"
    export_platform "$m" android "$out/$m-android"
    targets+=("$out/$m-ios" "$out/$m-android")
    [ "$m" = "ship" ] && ship_targets+=("$out/$m-ios" "$out/$m-android")
  fi
done

for t in "${targets[@]}"; do
  echo "== $(basename "$t"): $(find "$t" -type f | wc -l) files, $(find "$t" -type f -name '*.glb' | wc -l) .glb"
done

failed=0
if ! python3 -I "$scanner" "${targets[@]}"; then failed=1; fi

# Ship mode: the models come from Storage, so no .glb may be bundled, and the build must carry the address it was
# given (otherwise the switch did not reach the build and the scan above proved nothing about the shipped app).
for t in "${ship_targets[@]}"; do
  glbs="$(find "$t" -type f -name '*.glb' | wc -l)"
  if [ "$glbs" -ne 0 ]; then
    echo "FOUND $glbs bundled .glb models in $(basename "$t"); ship mode must download them from Storage" >&2
    failed=1
  fi
  if ! grep -rqaF --include='*.js' --include='*.hbc' --include='*.bundle' "$ship_url" "$t"; then
    echo "FOUND no Supabase address in $(basename "$t"); the server switch did not reach this build" >&2
    failed=1
  fi
done

if [ "$failed" = "0" ]; then
  echo "RELEASE CHECK PASSED (modes: ${modes[*]}$([ "$native" = "1" ] && echo ", native in $native_mode mode"))"
else
  echo "RELEASE CHECK FAILED: remove the test code or secrets above before releasing." >&2
  [ "${KEEP:-0}" = "1" ] && echo "export kept at $out" >&2
  exit 1
fi
