#!/usr/bin/env bash
# Checks that a Supabase project publishes a public signing key the gymbro api can use, before
# the api is deployed against it.
#
#   services/scripts/check-jwks.sh https://<ref>.supabase.co
#
# Fetches <url>/auth/v1/.well-known/jwks.json and passes (exit 0) only when it holds at least one
# signing key the api accepts: EC P-256 for ES256, or RSA for RS256, with a kid (the same rules as
# crates/auth/src/jwks.rs). A project still on the old shared HS256 secret publishes no such key
# (or only an "oct" key): then every signed-in request to the api answers 503, so this fails
# (exit 1) and says what to change. Exit 2: wrong usage or the address could not be fetched.
# Needs curl and python3. Reads only public keys; sends no secret.
# file:// addresses are accepted for scripts/test-check-jwks.sh.
set -euo pipefail

if [[ $# -ne 1 || "$1" == -h || "$1" == --help ]]; then
  echo "usage: $0 SUPABASE_URL   (for example https://abcd.supabase.co)" >&2
  exit 2
fi
base="${1%/}"
case "$base" in
  https://*|http://localhost*|http://127.0.0.1*|file://*) ;;
  *) echo "check-jwks: SUPABASE_URL must start with https:// (http only for localhost)" >&2; exit 2 ;;
esac
url="$base/auth/v1/.well-known/jwks.json"

if ! doc="$(curl --silent --show-error --fail --location --max-time 15 "$url")"; then
  echo "check-jwks: FAIL could not fetch $url" >&2
  exit 2
fi

JWKS_DOC="$doc" JWKS_URL="$url" python3 -I - <<'PY'
import json, os, sys

url = os.environ["JWKS_URL"]
try:
    doc = json.loads(os.environ["JWKS_DOC"])
except ValueError:
    print(f"check-jwks: FAIL {url} is not JSON", file=sys.stderr)
    sys.exit(1)
keys = doc.get("keys") if isinstance(doc, dict) else None
if not isinstance(keys, list):
    print(f"check-jwks: FAIL {url} has no \"keys\" list", file=sys.stderr)
    sys.exit(1)

usable, skipped = [], []
for k in keys:
    if not isinstance(k, dict):
        skipped.append(("?", "not an object"))
        continue
    kid, kty, alg = k.get("kid"), k.get("kty"), k.get("alg")
    label = kid or "(no kid)"
    if not kid:
        skipped.append((label, "no kid"))
    elif k.get("use") == "enc":
        skipped.append((label, "meant for encryption"))
    elif kty == "EC" and k.get("crv") == "P-256" and alg in (None, "ES256") and k.get("x") and k.get("y"):
        usable.append((label, "ES256"))
    elif kty == "RSA" and alg in (None, "RS256") and k.get("n") and k.get("e"):
        usable.append((label, "RS256"))
    elif kty == "oct":
        skipped.append((label, "symmetric shared secret (oct, HS256): never accepted"))
    else:
        skipped.append((label, f"kty {kty} crv {k.get('crv')} alg {alg} is not ES256 or RS256"))

for label, why in skipped:
    print(f"check-jwks: skipped key {label}: {why}")
if not usable:
    print(
        f"check-jwks: FAIL {url} has no ES256 or RS256 public key. The gymbro api would answer "
        "503 to every signed-in request. Turn on asymmetric JWT signing keys in the Supabase "
        "dashboard (Project Settings, JWT Keys), then run this again.",
        file=sys.stderr,
    )
    sys.exit(1)
for label, alg in usable:
    print(f"check-jwks: ok key {label} ({alg})")
print(f"check-jwks: PASS {len(usable)} usable signing key(s) at {url}")
PY
