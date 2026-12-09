#!/usr/bin/env python3
"""Scan exported app bundles for test-only code and secrets (GYM-93.3, GYM-43, GYM-80.1).

Usage: python3 -I scripts/release/scan_bundles.py <folder> [<folder> ...]

Walks every text file under each folder (web client, web server, native bundles) and prints one line per hit.
Exit code 0 when clean, 1 when anything is found, 2 on bad usage. Standard library only.
"""
import base64
import json
import os
import re
import sys

# Test-only strings and ids that must never reach a release bundle. Matched exactly (case sensitive) except
# where noted, so normal words like "test" in library code do not trip the check.
TEST_PATTERNS = [
    ("test string", re.compile(r"Skip \(test only\)")),
    ("test string", re.compile(r"[Tt]est only")),
    ("test string", re.compile(r"[Tt]est build")),
    ("test component", re.compile(r"StandInSwitches")),
    ("test component", re.compile(r"standInPurchase")),
    ("test string", re.compile(r"Try a failed purchase")),
    ("test flag", re.compile(r"EXPO_PUBLIC_TEST_BUILD")),
    ("test flag", re.compile(r"QUICK_LOGIN")),
]

# Secret shapes. The JWT check decodes the payload and only fails on a service_role (or supabase_admin) token,
# because the publishable anon key is allowed in the app.
SECRET_PATTERNS = [
    ("OpenAI or Anthropic style key", re.compile(r"\bsk-(?:ant-)?[A-Za-z0-9_-]{20,}")),
    ("GitHub token", re.compile(r"\bgh[pousr]_[A-Za-z0-9]{36,}")),
    ("GitHub fine grained token", re.compile(r"\bgithub_pat_[A-Za-z0-9_]{22,}")),
    ("private key block", re.compile(r"-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----")),
    ("Supabase secret key", re.compile(r"\bsb_secret_[A-Za-z0-9_-]{10,}")),
    ("Stripe secret key", re.compile(r"\b[rs]k_live_[A-Za-z0-9]{16,}")),
    ("AWS access key", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
]
JWT = re.compile(r"\beyJ[A-Za-z0-9_-]{8,}\.(eyJ[A-Za-z0-9_-]{8,})\.[A-Za-z0-9_-]{8,}")
SERVICE_ROLE_TEXT = re.compile(r"""["']role["']\s*:\s*["']service_role["']""")

TEXT_EXT = {".js", ".mjs", ".cjs", ".json", ".html", ".htm", ".css", ".map", ".txt", ".hbc", ".bundle", ".xml", ".plist", ".svg"}
MAX_BYTES = 64 * 1024 * 1024


def jwt_role(payload_b64):
    try:
        pad = "=" * (-len(payload_b64) % 4)
        data = json.loads(base64.urlsafe_b64decode(payload_b64 + pad))
        return data.get("role") if isinstance(data, dict) else None
    except Exception:
        return None


def snippet(text, start, end):
    s = text[max(0, start - 40):min(len(text), end + 40)].replace("\n", " ")
    return s if len(s) <= 160 else s[:160]


def redact(value):
    return value[:8] + "..." + "(" + str(len(value)) + " chars)"


def scan_text(text):
    hits = []
    for kind, rx in TEST_PATTERNS:
        for m in rx.finditer(text):
            hits.append((kind, m.group(0), snippet(text, m.start(), m.end())))
    for kind, rx in SECRET_PATTERNS:
        for m in rx.finditer(text):
            hits.append(("secret: " + kind, redact(m.group(0)), "(value hidden)"))
    for m in JWT.finditer(text):
        role = jwt_role(m.group(1))
        if role in ("service_role", "supabase_admin"):
            hits.append(("secret: Supabase " + role + " key", redact(m.group(0)), "(value hidden)"))
    for m in SERVICE_ROLE_TEXT.finditer(text):
        hits.append(("secret: service_role claim in plain text", m.group(0), snippet(text, m.start(), m.end())))
    return hits


def is_text_candidate(path):
    ext = os.path.splitext(path)[1].lower()
    return ext in TEXT_EXT or ext == ""


def scan_folder(root):
    findings = []
    files = 0
    for dirpath, _dirs, names in os.walk(root):
        for name in sorted(names):
            path = os.path.join(dirpath, name)
            if not os.path.isfile(path) or not is_text_candidate(path):
                continue
            if os.path.getsize(path) > MAX_BYTES:
                findings.append((path, "too large to scan", "", ""))
                continue
            with open(path, "rb") as fh:
                raw = fh.read()
            files += 1
            text = raw.decode("utf-8", errors="replace")
            for kind, match, ctx in scan_text(text):
                findings.append((path, kind, match, ctx))
    return files, findings


def main(argv):
    if len(argv) < 2:
        print(__doc__.strip(), file=sys.stderr)
        return 2
    total_files = 0
    all_findings = []
    for root in argv[1:]:
        if not os.path.isdir(root):
            print("not a folder: " + root, file=sys.stderr)
            return 2
        files, findings = scan_folder(root)
        total_files += files
        all_findings.extend(findings)
    for path, kind, match, ctx in all_findings:
        print("FOUND " + kind + " [" + match + "] in " + path + (("\n      " + ctx) if ctx else ""))
    by_file = sorted({f[0] for f in all_findings})
    print("scanned " + str(total_files) + " files, " + str(len(all_findings)) + " hits in " + str(len(by_file)) + " files")
    return 1 if all_findings else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
