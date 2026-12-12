"""Checks the sign in, session and two-factor adapter (server wave 2, stream s6) without a phone or a server.

Compiles src/auth/auth.test.ts (and src/auth/server.ts, which it tests) to plain JavaScript in a temporary folder
(TypeScript, no type check: the project's own `npx tsc --noEmit` does that) and runs it with `node --test`
against a fake Supabase auth: sign in ok, one message for a wrong email or password, the profile name refusals
(bad_name, name_full, tag_taken) in plain words, a developer at aal1 sent to two-factor, enrolling and verifying,
email link, forgot password, OAuth on the web and on phones, and sign out clearing the local store.

Run from gymbro/:
    python3 scripts/check-auth-server.py [times]
`times` repeats the run (default 1). Prints the number of checks and every failure.
"""
import json, os, re, shutil, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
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
        # Every unit test in src/auth (auth.test.ts, and the small ones for the screen's own rules).
        'files': sorted(os.path.join(SRC, 'auth', f) for f in os.listdir(os.path.join(SRC, 'auth')) if f.endswith('.test.ts')),
    }
    path = os.path.join(out, 'tsconfig.json')
    with open(path, 'w') as f:
        json.dump(config, f)
    tsc = os.path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc')
    r = subprocess.run(['node', tsc, '-p', path], capture_output=True, text=True, cwd=ROOT)
    ok(r.returncode == 0, 'compile failed: ' + r.stdout[-2000:] + r.stderr[-2000:])
    return r.returncode == 0


def unit_tests(out, times):
    folder = os.path.join(out, 'auth')
    test_files = sorted(os.path.join(folder, f) for f in os.listdir(folder) if f.endswith('.test.js'))
    passed_total = 0
    global checks
    for i in range(times):
        r = subprocess.run(['node', '--test', '--test-reporter=tap', *test_files], capture_output=True, text=True, cwd=out)
        passed = int((re.search(r'^# pass (\d+)', r.stdout, re.M) or [0, 0])[1])
        failed = int((re.search(r'^# fail (\d+)', r.stdout, re.M) or [0, 0])[1])
        passed_total += passed
        ok(r.returncode == 0 and failed == 0 and passed > 0, f'unit tests run {i + 1}: {failed} failed\n' + r.stdout[-4000:] + r.stderr[-2000:])
        checks += passed
    return passed_total


def no_server_code_in_screens():
    """The Sign in screen, session.ts and server/auth.ts load the adapter only behind the literal switch test."""
    for rel in ('app/sign-in.tsx', 'state/session.ts', 'server/auth.ts'):
        text = open(os.path.join(SRC, rel), encoding='utf-8').read()
        for m in re.finditer(r"""require\(\s*['"]([^'"]*auth/(?:server|mfa|new-password))['"]\s*\)""", text):
            before = text[max(0, m.start() - 160):m.start()]
            # The literal flag right before the require: the build folds it before it collects requires, so the
            # switch-off bundle drops the adapter (an imported or local serverBuild would not be folded).
            ok("process.env.EXPO_PUBLIC_USE_SERVER === '1'" in before[-120:], f'{rel} requires {m.group(1)} without the literal switch test in front of it')
        for m in re.finditer(r"""^import\s+(type\s+)?[^;]*?from\s+['"]([^'"]*auth/(?:server|mfa|new-password))['"]""", text, re.M):
            ok(bool(m.group(1)), f'{rel} statically imports {m.group(2)}')


def main():
    times = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    out = tempfile.mkdtemp(prefix='gym-auth-test-')
    unit = 0
    try:
        if compile_to(out):
            unit = unit_tests(out, times)
    finally:
        shutil.rmtree(out, ignore_errors=True)
    no_server_code_in_screens()
    print(json.dumps({'checks': checks, 'unit_tests_passed': unit, 'runs': times, 'failed': len(fails)}))
    for f in fails:
        print('FAIL:', f)
    sys.exit(1 if fails else 0)


main()
