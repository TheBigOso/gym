"""Unit tests for the back trail (GYM-248): Back goes where you came from, everywhere, and names it.

Compiles src/shell/back-trail.test.ts (and what it imports: back-trail.ts and routes.ts) to plain JavaScript in a
temporary folder, the same way scripts/check-social-server.py does, and runs it with `node --test`, `times` times
(default 10, per GYM-100). No browser needed; scripts/check-back.py checks the same in a browser.

Usage: python3 scripts/check-back-trail.py [times]
Prints JSON with the number of checks and every failure.
"""

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
TESTS = [os.path.join('shell', 'back-trail.test.ts')]

checks = 0
fails = []


def ok(cond, msg):
    global checks
    checks += 1
    if not cond:
        fails.append(msg)


def compile_to(out):
    config = {
        'compilerOptions': {
            'target': 'es2022', 'module': 'nodenext', 'moduleResolution': 'nodenext', 'rootDir': SRC, 'outDir': out,
            'noCheck': True, 'isolatedModules': True, 'skipLibCheck': True, 'esModuleInterop': True,
        },
        'files': [os.path.join(SRC, t) for t in TESTS],
    }
    path = os.path.join(out, 'tsconfig.json')
    with open(path, 'w') as f:
        json.dump(config, f)
    tsc = os.path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc')
    r = subprocess.run(['node', tsc, '-p', path], capture_output=True, text=True, cwd=ROOT)
    ok(r.returncode == 0, 'compile failed: ' + r.stdout[-2000:] + r.stderr[-2000:])
    return r.returncode == 0


def run_tests(out, times):
    global checks
    passed_total = 0
    files = [os.path.join(out, t[:-3] + '.js') for t in TESTS]
    for i in range(times):
        r = subprocess.run(['node', '--test', '--test-reporter=tap', *files], capture_output=True, text=True, cwd=out)
        passed = int((re.search(r'^# pass (\d+)', r.stdout, re.M) or [0, 0])[1])
        failed = int((re.search(r'^# fail (\d+)', r.stdout, re.M) or [0, 0])[1])
        passed_total += passed
        ok(r.returncode == 0 and failed == 0 and passed > 0, f'unit tests run {i + 1}: {failed} failed\n' + r.stdout[-4000:] + r.stderr[-2000:])
        checks += passed
    return passed_total


def main():
    times = int(sys.argv[1]) if len(sys.argv) > 1 else 10
    out = tempfile.mkdtemp(prefix='gym-back-trail-test-')
    passed = 0
    try:
        if compile_to(out):
            passed = run_tests(out, times)
    finally:
        shutil.rmtree(out, ignore_errors=True)
    print(json.dumps({'checks': checks, 'unit_tests_passed': passed, 'runs': times, 'failed': len(fails)}))
    for f in fails:
        print(f)
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
