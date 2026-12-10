#!/usr/bin/env bash
# Smoke test for a deployed gymbro api (GYM-246). Read only: it never writes a row, never deletes, never posts a
# real coach message or ticket. Run it right after every deploy (the deploy workflow does) and after a rollback.
#
# Usage:
#   services/scripts/smoke-api.sh https://gymbro-api.fly.dev
#   services/scripts/smoke-api.sh http://127.0.0.1:8080          (http only for localhost or 127.0.0.1)
#
# What it checks, with no sign in:
#   1. GET /health answers 200 with {"status":"ok"} (and shows the version).
#   2. Every route that needs a sign in answers 401 "unauthorized" with no token: GET /v1/me, DELETE /v1/account,
#      POST /v1/billing/refresh, POST /v1/coach/messages, GET /v1/dev/tickets, POST /v1/dev/tickets/draft,
#      POST /v1/dev/tickets, GET /v1/dev/costs.
#   3. A token that is not a token answers 401 (never 200, never 500).
#   4. A well formed ES256 token with a key id the project does not have answers 401. 503 here means the api could
#      not load the project's signing keys (asymmetric JWT signing keys not on, or SUPABASE_URL wrong).
#   5. The RevenueCat webhook with no Authorization answers 401 (or 503 not_configured before RevenueCat is set up,
#      reported as a warning, not a failure).
#   6. An unknown address answers 404, and answers carry an x-request-id header.
#
# With a real sign in (optional; values come from the environment, typed in the shell, never saved, never printed):
#   SMOKE_ACCESS_TOKEN=<a Supabase access token>                       or
#   SMOKE_EMAIL, SMOKE_PASSWORD, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY (the script signs in with a password grant)
#   7. GET /v1/me answers 200 with the same user id.
#   8. GET /v1/dev/costs answers 403 needs_two_factor for a one step (aal1) sign in, or 403 not_developer / 200 for
#      aal2, never 401 or 500.
#
# Optional: SMOKE_WEB_ORIGIN=https://app.example (the web build's address in CORS_ALLOWED_ORIGINS): checks the
# browser preflight for /v1/me allows that origin.
#
# Exit code 0 when every check passed, 1 when any failed, 2 for wrong usage. Needs curl and python3.
set -uo pipefail

base="${1:-}"
if [ -z "$base" ] || [ "$base" = "-h" ] || [ "$base" = "--help" ]; then
  sed -n '2,32p' "$0"; exit 2
fi
base="${base%/}"
case "$base" in
  https://*) ;;
  http://localhost:*|http://127.0.0.1:*|http://localhost|http://127.0.0.1) ;;
  *) echo "The api address must start with https:// (http only for localhost)." >&2; exit 2 ;;
esac
command -v curl >/dev/null || { echo "curl is needed" >&2; exit 2; }
command -v python3 >/dev/null || { echo "python3 is needed" >&2; exit 2; }

checks=0
fails=0
warns=0
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
chmod 700 "$tmp"

pass() { checks=$((checks + 1)); echo "ok    $1"; }
fail() { checks=$((checks + 1)); fails=$((fails + 1)); echo "FAIL  $1"; }
warn() { warns=$((warns + 1)); echo "warn  $1"; }

# request METHOD PATH [AUTH_HEADER_VALUE] [BODY] [EXTRA_HEADERS separated by |]: sets status, body file and header file.
# The Authorization value goes through a curl config file on stdin, so it never shows in the process list.
request() {
  local method="$1" path="$2" auth="${3:-}" data="${4:-}" extra="${5:-}"
  : >"$tmp/body"; : >"$tmp/headers"
  {
    printf 'url = "%s%s"\n' "$base" "$path"
    printf 'request = "%s"\n' "$method"
    [ -n "$auth" ] && printf 'header = "Authorization: %s"\n' "$auth"
    [ -n "$data" ] && { printf 'header = "Content-Type: application/json"\n'; printf 'data = "%s"\n' "${data//\"/\\\"}"; }
    if [ -n "$extra" ]; then
      local h
      IFS='|' read -ra hs <<<"$extra"
      for h in "${hs[@]}"; do printf 'header = "%s"\n' "$h"; done
    fi
  } >"$tmp/curl.conf"
  status="$(curl -sS --max-time 25 -o "$tmp/body" -D "$tmp/headers" -w '%{http_code}' -K - <"$tmp/curl.conf" 2>"$tmp/err")" || status="000"
}

json_field() { # file, dotted path: prints the value or nothing
  python3 -I -c '
import json, sys
try:
    v = json.load(open(sys.argv[1]))
    for k in sys.argv[2].split("."):
        v = v[k]
    print(v)
except Exception:
    pass
' "$1" "$2"
}

error_code() { json_field "$tmp/body" error.code; }

echo "Smoke test of $base"

# 1. Health
request GET /health
if [ "$status" = "200" ] && [ "$(json_field "$tmp/body" status)" = "ok" ]; then
  pass "GET /health 200 ok (version $(json_field "$tmp/body" version))"
else
  fail "GET /health answered $status: $(head -c 200 "$tmp/body") $(cat "$tmp/err")"
fi
if grep -qi '^x-request-id:' "$tmp/headers"; then pass "answers carry x-request-id"; else fail "no x-request-id header on /health"; fi

# 2. Signed in routes, no token
while read -r method path data; do
  request "$method" "$path" "" "${data:-}"
  code="$(error_code)"
  if [ "$status" = "401" ] && [ "$code" = "unauthorized" ]; then
    pass "$method $path with no token: 401 unauthorized"
  else
    fail "$method $path with no token answered $status ${code:-$(head -c 120 "$tmp/body")} (want 401 unauthorized)"
  fi
done <<'ROUTES'
GET /v1/me
DELETE /v1/account {"confirm":false}
POST /v1/billing/refresh {}
POST /v1/coach/messages {}
GET /v1/dev/tickets
POST /v1/dev/tickets/draft {}
POST /v1/dev/tickets {}
GET /v1/dev/costs
ROUTES

# 3. Not a token
request GET /v1/me "Bearer not-a-token"
if [ "$status" = "401" ]; then pass "GET /v1/me with a broken token: 401"; else fail "GET /v1/me with a broken token answered $status (want 401)"; fi

# 4. Well formed ES256 token, unknown key id: proves the api reached the project's signing keys.
fake="$(python3 -I -c '
import base64, json, time
def b64(o):
    return base64.urlsafe_b64encode(json.dumps(o, separators=(",", ":")).encode()).rstrip(b"=").decode()
h = {"alg": "ES256", "typ": "JWT", "kid": "gymbro-smoke-unknown-key"}
p = {"sub": "00000000-0000-0000-0000-000000000000", "aud": "authenticated", "role": "authenticated", "exp": int(time.time()) + 300}
print(b64(h) + "." + b64(p) + "." + base64.urlsafe_b64encode(b"\0" * 64).rstrip(b"=").decode())
')"
request GET /v1/me "Bearer $fake"
if [ "$status" = "401" ]; then
  pass "unknown signing key: 401 (the api loaded the project's signing keys)"
elif [ "$status" = "503" ]; then
  fail "unknown signing key answered 503: the api has no usable signing keys. Turn on asymmetric JWT signing keys (ES256) and run services/scripts/check-jwks.sh; check SUPABASE_URL."
else
  fail "unknown signing key answered $status (want 401)"
fi

# 5. RevenueCat webhook with no Authorization
request POST /v1/webhooks/revenuecat "" '{}'
code="$(error_code)"
if [ "$status" = "401" ]; then
  pass "RevenueCat webhook with no Authorization: 401"
elif [ "$status" = "503" ] && [ "$code" = "not_configured" ]; then
  warn "RevenueCat webhook is not configured yet (REVENUECAT_WEBHOOK_AUTH not set): 503 not_configured"
else
  fail "RevenueCat webhook with no Authorization answered $status ${code:-} (want 401)"
fi

# 6. Unknown address
request GET /v1/no-such-route
if [ "$status" = "404" ]; then pass "unknown address: 404"; else fail "unknown address answered $status (want 404)"; fi

# Optional CORS preflight for the web build
if [ -n "${SMOKE_WEB_ORIGIN:-}" ]; then
  request OPTIONS /v1/me "" "" "Origin: $SMOKE_WEB_ORIGIN|Access-Control-Request-Method: GET|Access-Control-Request-Headers: authorization"
  allowed="$(grep -i '^access-control-allow-origin:' "$tmp/headers" | head -1 | cut -d' ' -f2- | tr -d '\r')"
  if [ "$allowed" = "$SMOKE_WEB_ORIGIN" ]; then pass "CORS preflight allows $SMOKE_WEB_ORIGIN"; else fail "CORS preflight for $SMOKE_WEB_ORIGIN answered $status, allow-origin '${allowed}' (check CORS_ALLOWED_ORIGINS)"; fi
fi

# 7 and 8. With a real sign in
token="${SMOKE_ACCESS_TOKEN:-}"
if [ -z "$token" ] && [ -n "${SMOKE_EMAIL:-}" ] && [ -n "${SMOKE_PASSWORD:-}" ] && [ -n "${SUPABASE_URL:-}" ] && [ -n "${SUPABASE_PUBLISHABLE_KEY:-}" ]; then
  # Password grant against Supabase Auth. Email and password go through stdin, never the command line.
  token="$(SMOKE_EMAIL="$SMOKE_EMAIL" SMOKE_PASSWORD="$SMOKE_PASSWORD" python3 -I -c '
import json, os, sys, urllib.request
url = os.environ["SUPABASE_URL"].rstrip("/") + "/auth/v1/token?grant_type=password"
req = urllib.request.Request(url, method="POST", data=json.dumps({"email": os.environ["SMOKE_EMAIL"], "password": os.environ["SMOKE_PASSWORD"]}).encode(),
                             headers={"apikey": os.environ["SUPABASE_PUBLISHABLE_KEY"], "Content-Type": "application/json"})
try:
    print(json.load(urllib.request.urlopen(req, timeout=20))["access_token"])
except Exception as e:
    print("sign in failed: " + type(e).__name__ + " " + str(getattr(e, "code", "")), file=sys.stderr)
' 2>"$tmp/signin-err")"
  [ -z "$token" ] && fail "could not sign in as SMOKE_EMAIL: $(cat "$tmp/signin-err")"
fi
if [ -n "$token" ]; then
  want_sub="$(TOKEN="$token" python3 -I -c '
import base64, json, os
p = os.environ["TOKEN"].split(".")[1]
print(json.loads(base64.urlsafe_b64decode(p + "=" * (-len(p) % 4))).get("sub", ""))
' 2>/dev/null)"
  request GET /v1/me "Bearer $token"
  got_sub="$(json_field "$tmp/body" id)"
  aal="$(json_field "$tmp/body" aal)"
  if [ "$status" = "200" ] && [ -n "$got_sub" ] && [ "$got_sub" = "$want_sub" ]; then
    pass "GET /v1/me signed in: 200, same user id, aal ${aal:-aal1}"
  else
    fail "GET /v1/me signed in answered $status $(error_code) (want 200 with the token's user id)"
  fi
  request GET /v1/dev/costs "Bearer $token"
  code="$(error_code)"
  if [ "${aal:-aal1}" != "aal2" ]; then
    if [ "$status" = "403" ] && [ "$code" = "needs_two_factor" ]; then pass "developer route at aal1: 403 needs_two_factor"; else fail "developer route at aal1 answered $status ${code:-} (want 403 needs_two_factor)"; fi
  else
    case "$status:$code" in
      200:*|403:not_developer) pass "developer route at aal2: $status ${code:-}" ;;
      *) fail "developer route at aal2 answered $status ${code:-} (want 200 or 403 not_developer)" ;;
    esac
  fi
else
  echo "skip  signed in checks (set SMOKE_ACCESS_TOKEN, or SMOKE_EMAIL, SMOKE_PASSWORD, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)"
fi
unset token fake

echo "checks $checks, failed $fails, warnings $warns"
[ "$fails" -eq 0 ]
