"""Checks the ad layer (GYM-42.5, GYM-42.6, GYM-82) without a phone, an ad network or the AdMob package.

1. Compiles src/plan/ads.test.ts (and ads-core.ts, admob-core.ts, ads-test-ids.ts) to plain JavaScript in a
   temporary folder, with no type check (`npx tsc --noEmit` does that), and runs it with `node --test`: requests are
   non-personalized, unit ids, the web never gets the ad module, banner sizes at phone, tablet and desktop, Pro and
   first day rules, and the AdMob video ad against a fake ads module (shown, failed, too slow, cancelled).
2. Checks the guard: only src/plan/ads-admob.tsx imports react-native-google-mobile-ads, the web file never loads
   it, the babel flag GYM_ADMOB_PACKAGE follows whether the package is installed, metro resolves the missing
   package to an empty module, and the three banner spots name their spot.

Run from gymbro/:
    python3 scripts/check-ads.py [times]
Prints JSON with the number of checks and every failure.
"""
import json, os, re, subprocess, sys, tempfile, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
PKG = 'react-native-google-mobile-ads'
checks = 0
fails = []


def ok(cond, msg):
    global checks
    checks += 1
    if not cond:
        fails.append(msg)


def read(*p):
    with open(os.path.join(ROOT, *p)) as f:
        return f.read()


def unit_tests(times):
    global checks
    out = tempfile.mkdtemp(prefix='gym-ads-')
    try:
        config = {
            'compilerOptions': {
                'target': 'es2022', 'module': 'nodenext', 'moduleResolution': 'nodenext', 'rootDir': SRC, 'outDir': out,
                'noCheck': True, 'isolatedModules': True, 'skipLibCheck': True, 'esModuleInterop': True,
            },
            'files': [os.path.join(SRC, 'plan', 'ads.test.ts')],
        }
        path = os.path.join(out, 'tsconfig.json')
        with open(path, 'w') as f:
            json.dump(config, f)
        tsc = os.path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc')
        r = subprocess.run(['node', tsc, '-p', path], capture_output=True, text=True, cwd=ROOT)
        ok(r.returncode == 0, 'compile failed: ' + r.stdout[-2000:] + r.stderr[-2000:])
        if r.returncode != 0:
            return
        test_file = os.path.join(out, 'plan', 'ads.test.js')
        for i in range(times):
            r = subprocess.run(['node', '--test', '--test-reporter=tap', test_file], capture_output=True, text=True, cwd=out)
            passed = int((re.search(r'^# pass (\d+)', r.stdout, re.M) or [0, 0])[1])
            failed = int((re.search(r'^# fail (\d+)', r.stdout, re.M) or [0, 0])[1])
            ok(r.returncode == 0 and failed == 0 and passed > 0, f'unit tests run {i + 1}: {failed} failed\n' + r.stdout[-4000:] + r.stderr[-2000:])
            checks += passed
    finally:
        shutil.rmtree(out, ignore_errors=True)


def guard():
    installed = os.path.isfile(os.path.join(ROOT, 'node_modules', PKG, 'package.json'))
    importers = []
    for dirpath, _, files in os.walk(SRC):
        for name in files:
            if name.endswith(('.ts', '.tsx')):
                text = read(os.path.relpath(os.path.join(dirpath, name), ROOT))
                if re.search(r"""(from|require\()\s*['"]%s['"]""" % re.escape(PKG), text):
                    importers.append(os.path.relpath(os.path.join(dirpath, name), SRC))
    ok(importers == [os.path.join('plan', 'ads-admob.tsx')], f'files importing {PKG}: {importers}')
    web = read('src', 'plan', 'ads-native.web.ts')
    ok('ads-admob' not in web.replace('ads-native.ts', ''), 'the web ads file mentions ads-admob')
    native = read('src', 'plan', 'ads-native.ts')
    ok("process.env.GYM_ADMOB_PACKAGE === '1'" in native and "require('./ads-admob')" in native, 'ads-native.ts lost its build flag guard')
    ok("Platform.OS === 'web' ? null" in read('src', 'plan', 'ads.ts'), 'ads.ts does not keep the web off the ad module')
    metro = read('metro.config.js')
    ok(f"moduleName === '{PKG}'" in metro and "type: 'empty'" in metro, 'metro does not stand in for the missing package')
    # The babel plugin: the flag is '1' only with the package installed.
    js = (
        "const babel=require('@babel/core');"
        "const r=babel.transformSync('x(process.env.GYM_ADMOB_PACKAGE)',{babelrc:false,configFile:false,plugins:['./build-tools/inline-test-flag']});"
        "process.stdout.write(r.code)"
    )
    r = subprocess.run(['node', '-e', js], capture_output=True, text=True, cwd=ROOT)
    want = '"1"' if installed else '""'
    ok(r.returncode == 0 and f'x({want})' in r.stdout, f'babel flag: got {r.stdout!r} {r.stderr[-500:]!r}, want x({want})')
    # The three banner spots.
    spots = {
        os.path.join('src', 'app', '(main)', '(home)', 'index.tsx'): 'home',
        os.path.join('src', 'pick', 'exercise-step.tsx'): 'exercise-list',
        os.path.join('src', 'workout', 'workout-screen.tsx'): 'exercise-page',
    }
    for f, spot in spots.items():
        ok(f'<BannerAd spot="{spot}" />' in read(f), f'{f} lacks the {spot} banner')
    count = 0
    for dirpath, _, files in os.walk(SRC):
        for name in files:
            if name.endswith('.tsx') and name != 'ads-admob.tsx':
                count += read(os.path.relpath(os.path.join(dirpath, name), ROOT)).count('<BannerAd ')
    ok(count == 3, f'{count} banner spots, want 3')
    # Never in the set logger.
    for f in os.listdir(os.path.join(SRC, 'workout')):
        if 'logger' in f or f.startswith('sets'):
            ok('BannerAd' not in read('src', 'workout', f), f'banner inside the set logger ({f})')


def main():
    times = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    unit_tests(times)
    guard()
    print(json.dumps({'checks': checks, 'failed': len(fails), 'fails': fails}, indent=1))
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
