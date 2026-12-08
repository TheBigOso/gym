#!/usr/bin/env bash
# Self-test for scan_bundles.py: a clean folder must pass, and every test string and secret shape must be caught.
# The fake secrets are assembled at run time so no secret-looking text is ever committed.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
scan() { python3 -I "$here/scan_bundles.py" "$@"; }
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
pass=0; fail=0
ok() { pass=$((pass+1)); }
bad() { fail=$((fail+1)); echo "FAILED: $1"; }

b64() { printf '%s' "$1" | base64 -w0 | tr '+/' '-_' | tr -d '='; }
jwt() { echo "$(b64 '{"alg":"HS256","typ":"JWT"}').$(b64 "$1").c2lnbmF0dXJlc2lnbmF0dXJl"; }
x40="$(printf 'A%.0s' $(seq 1 40))"

# 1. Clean bundle, including an anon (publishable) key, which the app is allowed to hold.
mkdir -p "$tmp/clean/client"
printf 'var url="https://x.supabase.co",key="%s";function test(){return "testing is fine"}\n' \
  "$(jwt '{"iss":"supabase","role":"anon"}')" > "$tmp/clean/client/app.js"
if scan "$tmp/clean" >/dev/null; then ok; else bad "clean folder was flagged"; fi

# 2. Each test string on its own must fail the scan.
i=0
for s in 'Skip (test only)' 'Test only' 'test build' 'StandInSwitches' 'standInPurchase' 'Try a failed purchase' \
         'EXPO_PUBLIC_TEST_BUILD'; do
  i=$((i+1)); mkdir -p "$tmp/t$i/server"
  printf 'x="%s";\n' "$s" > "$tmp/t$i/server/render.js"
  if scan "$tmp/t$i" >/dev/null; then bad "missed test string: $s"; else ok; fi
done

# 3. Each secret shape on its own must fail the scan.
secrets=(
  "$(jwt '{"iss":"supabase","role":"service_role"}')"
  "sk-ant-api03-${x40}"
  "sk-${x40}"
  "gh""p_${x40}"
  "github""_pat_${x40}"
  "-----BEGIN ""PRIVATE KEY-----"
  "-----BEGIN RSA ""PRIVATE KEY-----"
  "sb_""secret_${x40}"
)
for s in "${secrets[@]}"; do
  i=$((i+1)); mkdir -p "$tmp/t$i/client"
  printf 'k="%s";\n' "$s" > "$tmp/t$i/client/chunk.js"
  if scan "$tmp/t$i" >/dev/null; then bad "missed secret shape: ${s:0:12}"; else ok; fi
done

# 4. Secret values are never printed in full.
out="$(scan "$tmp/t$((i))" || true)"
if printf '%s' "$out" | grep -q "${x40}"; then bad "scanner printed a full secret"; else ok; fi

echo "scanner self-test: passed $pass, failed $fail"
[ "$fail" -eq 0 ]
