#!/usr/bin/env bash
# The release step (GYM-80.1). Run it before anything goes to production.
#   1. The release gate (release_gate.py) reads frontend-tickets.md. If any MVP ticket's check task (GYM-<n>.1 in
#      the current ticket format) or function review (GYM-<n>.2) is still open, it lists them, writes
#      docs/reviews/release-<date>.md marked REFUSED, and the step stops here.
#   2. Otherwise the release check (release-check.sh) builds what really ships (server switch on, model storage
#      mode on) and the switch-off build, with the iPhone and Android bundles too, and scans them.
#   3. The release file is written again with the release check result. Exit 0 only when both passed.
#
# Usage:
#   scripts/release/release.sh [--only GYM-07,GYM-241] [--date YYYY-MM-DD] [--no-native] [--out FILE]
#   --only       release only these tickets (default: every MVP ticket; see release_gate.py for the scope)
#   --no-native  skip the iPhone and Android exports (for a machine that cannot build them; the release file says so)
#   --out        write the release file somewhere else (CI keeps it as a build artifact instead of committing it)
#
# The step never ticks a ticket box and never commits the release file: a person reviews and commits it.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
gate_args=()
native=1
while [ $# -gt 0 ]; do
  case "$1" in
    --only|--date|--out) gate_args+=("$1" "${2:?value}"); shift ;;
    --no-native) native=0 ;;
    -h|--help) sed -n '2,17p' "$0"; exit 0 ;;
    *) echo "unknown option $1" >&2; exit 2 ;;
  esac
  shift
done

echo "== release gate"
set +e
python3 -I "$here/release_gate.py" "${gate_args[@]}" --release-check "not run, the release gate refused the release first"
gate=$?
set -e
if [ "$gate" -ne 0 ]; then
  echo "release stopped by the release gate (exit $gate)" >&2
  exit "$gate"
fi

echo "== release check"
check_args=(--mode both)
what="web in switch off and ship mode"
if [ "$native" = "1" ]; then check_args+=(--native); what="$what, iPhone and Android in ship mode"; fi
set +e
bash "$here/release-check.sh" "${check_args[@]}"
check=$?
set -e
if [ "$check" -eq 0 ]; then
  result="PASSED ($what)"
else
  result="FAILED with exit $check ($what); see the release-check.sh output"
fi
[ "$native" = "1" ] || result="$result; native bundles not checked (--no-native)"

python3 -I "$here/release_gate.py" "${gate_args[@]}" --release-check "$result" >/dev/null
echo "release check: $result"
if [ "$check" -ne 0 ]; then exit 1; fi
echo "RELEASE STEP PASSED"
