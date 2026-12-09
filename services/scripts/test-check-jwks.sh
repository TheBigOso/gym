#!/usr/bin/env bash
# Self-test for check-jwks.sh with key sets written to a scratch folder (file:// addresses).
# Makes fresh public keys with openssl; no real key is used.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
fails=0

# jwk_from_pem <pem file> <kid>: prints the public JWK of an EC P-256 or RSA key.
jwk_from_pem() {
  openssl pkey -in "$1" -pubout -outform DER 2>/dev/null > "$tmp/pub.der"
  python3 -I - "$tmp/pub.der" "$2" <<'PY'
import base64, json, subprocess, sys
der, kid = sys.argv[1], sys.argv[2]
text = subprocess.run(["openssl", "pkey", "-pubin", "-inform", "DER", "-in", der, "-text", "-noout"],
                      capture_output=True, text=True, check=True).stdout
def b64(b): return base64.urlsafe_b64encode(b).rstrip(b"=").decode()
def hexblock(start):
    lines, on = [], False
    for line in text.splitlines():
        if line.strip().startswith(start): on = True; continue
        if on:
            if ":" in line and line.startswith("    "): lines.append(line.strip())
            else: break
    return bytes.fromhex("".join(lines).replace(":", ""))
if "ASN1 OID: prime256v1" in text:
    pub = hexblock("pub:")
    assert pub[0] == 4
    print(json.dumps({"kty": "EC", "crv": "P-256", "kid": kid, "use": "sig", "alg": "ES256",
                      "x": b64(pub[1:33]), "y": b64(pub[33:65])}))
else:
    n = hexblock("Modulus:").lstrip(b"\0")
    e = int(text.split("Exponent:")[1].split()[0])
    print(json.dumps({"kty": "RSA", "kid": kid, "use": "sig", "alg": "RS256",
                      "n": b64(n), "e": b64(e.to_bytes((e.bit_length() + 7) // 8, "big"))}))
PY
}

openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -out "$tmp/ec.pem" 2>/dev/null
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$tmp/rsa.pem" 2>/dev/null
EC="$(jwk_from_pem "$tmp/ec.pem" ec-1)"
RSA="$(jwk_from_pem "$tmp/rsa.pem" rsa-1)"
OCT='{"kty":"oct","kid":"legacy","k":"c2VjcmV0","alg":"HS256"}'
P384='{"kty":"EC","crv":"P-384","kid":"p384","x":"a","y":"b"}'

# case <name> <expected exit> <expected text> <jwks body>
case_() {
  local name="$1" want="$2" text="$3" body="$4" dir="$tmp/$1"
  mkdir -p "$dir/auth/v1/.well-known"
  printf '%s' "$body" > "$dir/auth/v1/.well-known/jwks.json"
  local out code=0
  out="$("$here/check-jwks.sh" "file://$dir" 2>&1)" || code=$?
  if [[ "$code" == "$want" && "$out" == *"$text"* ]]; then
    echo "ok   $name (exit $code)"
  else
    echo "FAIL $name: exit $code (want $want), output: $out"
    fails=$((fails + 1))
  fi
}

case_ es256-only      0 "PASS 1 usable"                 "{\"keys\":[$EC]}"
case_ rs256-only      0 "ok key rsa-1 (RS256)"          "{\"keys\":[$RSA]}"
case_ mixed           0 "PASS 2 usable"                 "{\"keys\":[$OCT,$EC,$RSA]}"
case_ oct-only        1 "asymmetric JWT signing keys"   "{\"keys\":[$OCT]}"
case_ oct-named       1 "symmetric shared secret"       "{\"keys\":[$OCT]}"
case_ p384-only       1 "no ES256 or RS256 public key"  "{\"keys\":[$P384]}"
case_ empty           1 "no ES256 or RS256 public key"  '{"keys":[]}'
case_ not-json        1 "is not JSON"                   'hello'
case_ no-keys-list    1 "no \"keys\" list"              '{"x":1}'

code=0; "$here/check-jwks.sh" "file://$tmp/missing" >/dev/null 2>&1 || code=$?
if [[ $code == 2 ]]; then echo "ok   unreachable (exit 2)"; else echo "FAIL unreachable: exit $code"; fails=$((fails + 1)); fi
code=0; "$here/check-jwks.sh" "http://example.com" >/dev/null 2>&1 || code=$?
if [[ $code == 2 ]]; then echo "ok   plain http refused (exit 2)"; else echo "FAIL plain http: exit $code"; fails=$((fails + 1)); fi

if [[ $fails -gt 0 ]]; then echo "test-check-jwks: $fails failed"; exit 1; fi
echo "test-check-jwks: all passed"
