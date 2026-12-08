"""Checks the app data layer and sync (GYM-18.6, 08.3, 44.2, 89.5, 92.3, 63.3) without a phone or a server.

1. Compiles src/sync and src/server to plain JavaScript in a temporary folder (TypeScript, no type check: the
   project's own `npx tsc --noEmit` does that) and runs src/sync/sync.test.ts with `node --test` against a fake
   Supabase that drops the signal, answers busy, and loses answers after saving.
2. Proves the switch keeps the app unchanged: no screen, route or shared file imports src/sync or src/server,
   so while the switch is off nothing of it is even in the app bundle. (The integrator's wiring will add imports;
   from then on getSync() returning null is the guard, covered by the unit test.)
3. Proves no secret is in the app: .env.example has empty values and no service key name is read anywhere in src.

Run from gymbro/:
    python3 scripts/check-sync.py [times]
`times` repeats the unit test run (default 1). Prints the number of checks and every failure.
"""
import json, os, re, subprocess, sys, tempfile, shutil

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
        'files': [os.path.join(SRC, 'sync', 'sync.test.ts')],
    }
    path = os.path.join(out, 'tsconfig.json')
    with open(path, 'w') as f:
        json.dump(config, f)
    tsc = os.path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc')
    r = subprocess.run(['node', tsc, '-p', path], capture_output=True, text=True, cwd=ROOT)
    ok(r.returncode == 0, 'compile failed: ' + r.stdout[-2000:] + r.stderr[-2000:])
    return r.returncode == 0


def unit_tests(out, times):
    test_file = os.path.join(out, 'sync', 'sync.test.js')
    passed_total = 0
    for i in range(times):
        r = subprocess.run(['node', '--test', '--test-reporter=tap', test_file], capture_output=True, text=True, cwd=out)
        passed = int((re.search(r'^# pass (\d+)', r.stdout, re.M) or [0, 0])[1])
        failed = int((re.search(r'^# fail (\d+)', r.stdout, re.M) or [0, 0])[1])
        passed_total += passed
        ok(r.returncode == 0 and failed == 0 and passed > 0, f'unit tests run {i + 1}: {failed} failed\n' + r.stdout[-4000:] + r.stderr[-2000:])
        global checks
        checks += passed
    return passed_total


def no_imports_outside():
    owned = (os.path.join(SRC, 'sync'), os.path.join(SRC, 'server'))
    pattern = re.compile(r"""from\s+['"](@/(sync|server)(/[^'"]*)?|(\.\./)+(sync|server)(/[^'"]*)?)['"]""")
    for base in (SRC, os.path.join(ROOT, 'app')):
        if not os.path.isdir(base):
            continue
        for dirpath, _, files in os.walk(base):
            if dirpath.startswith(owned):
                continue
            for name in files:
                if not name.endswith(('.ts', '.tsx', '.js')):
                    continue
                p = os.path.join(dirpath, name)
                text = open(p, encoding='utf-8').read()
                ok(not pattern.search(text), f'{os.path.relpath(p, ROOT)} imports the sync layer while the switch is meant to be off')


def no_secrets():
    env = open(os.path.join(ROOT, '.env.example'), encoding='utf-8').read()
    for line in env.splitlines():
        line = line.strip()
        if not line or line.startswith('#'):
            continue
        key, _, value = line.partition('=')
        ok(value.strip() == '', f'.env.example gives a value for {key}')
        ok(key.startswith('EXPO_PUBLIC_'), f'.env.example has a non-public name {key}')
    ok('EXPO_PUBLIC_USE_SERVER=' in env, '.env.example is missing the switch')
    for dirpath, _, files in os.walk(SRC):
        for name in files:
            if name.endswith(('.ts', '.tsx')):
                text = open(os.path.join(dirpath, name), encoding='utf-8').read()
                ok(not re.search(r'service_role|SERVICE_ROLE|SUPABASE_SERVICE', text), f'{name} mentions a service key')
                ok(not re.search(r'eyJhbGciOi', text), f'{name} has what looks like a key')


def main():
    times = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    out = tempfile.mkdtemp(prefix='gym-sync-test-')
    unit = 0
    try:
        if compile_to(out):
            unit = unit_tests(out, times)
    finally:
        shutil.rmtree(out, ignore_errors=True)
    no_imports_outside()
    no_secrets()
    print(json.dumps({'checks': checks, 'unit_tests_passed': unit, 'runs': times, 'failed': len(fails)}))
    for f in fails:
        print('FAIL:', f)
    sys.exit(1 if fails else 0)


main()
