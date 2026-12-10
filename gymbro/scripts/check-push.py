"""Checks push notifications (GYM-244) without a phone, Expo or a server.

1. Compiles src/push/core.test.ts (and src/push/core.ts) to plain JavaScript in a temporary folder (TypeScript, no
   type check: `npx tsc --noEmit` does that) and runs it with `node --test`: sign in asks nothing, the right moments
   ask, the token is saved and removed, and taps open the right screen.
2. Checks the build flag: build-tools/inline-test-flag.js says '1' only when node_modules/expo-notifications exists.
3. With --bundle <export folder>: no push code is in that export while expo-notifications is not installed.
4. With --screen <phone|tablet|desktop> and GYM_BASE set to a served TEST build: what a tap on a reply notification
   opens (/workout?jump=comments) scrolls the Workout screen to Comments and drops the word from the address, with
   no sideways scroll and no page errors. Saves a screenshot in docs/changes/media/GYM-244-push/.

Run from gymbro/:
    python3 scripts/check-push.py [times] [--bundle dist] [--screen phone]
Prints the number of checks and every failure.
"""
import json, os, re, subprocess, sys, tempfile, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
checks = 0
fails = []
# Words only src/push/native.ts holds; none may be in a bundle built without expo-notifications.
NATIVE_MARKERS = ['getExpoPushTokenAsync', 'register_push_token', 'gymbro.push.token', 'addNotificationResponseReceivedListener']


def ok(cond, msg):
    global checks
    checks += 1
    if not cond:
        fails.append(msg)


def unit_tests(times):
    out = tempfile.mkdtemp(prefix='gym-push-test-')
    passed_total = 0
    try:
        config = {
            'compilerOptions': {
                'target': 'es2022', 'module': 'nodenext', 'moduleResolution': 'nodenext', 'rootDir': SRC, 'outDir': out,
                'noCheck': True, 'isolatedModules': True, 'skipLibCheck': True, 'esModuleInterop': True,
            },
            'files': [os.path.join(SRC, 'push', 'core.test.ts')],
        }
        with open(os.path.join(out, 'tsconfig.json'), 'w') as f:
            json.dump(config, f)
        tsc = os.path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc')
        r = subprocess.run(['node', tsc, '-p', os.path.join(out, 'tsconfig.json')], capture_output=True, text=True, cwd=ROOT)
        ok(r.returncode == 0, 'compile failed: ' + r.stdout[-2000:] + r.stderr[-2000:])
        test_file = os.path.join(out, 'push', 'core.test.js')
        if r.returncode == 0:
            for i in range(times):
                t = subprocess.run(['node', '--test', '--test-reporter=tap', test_file], capture_output=True, text=True, cwd=out)
                passed = int((re.search(r'^# pass (\d+)', t.stdout, re.M) or [0, 0])[1])
                failed = int((re.search(r'^# fail (\d+)', t.stdout, re.M) or [0, 0])[1])
                ok(t.returncode == 0 and failed == 0 and passed >= 10, f'run {i + 1}: {passed} passed, {failed} failed\n' + t.stdout[-3000:] + t.stderr[-1000:])
                passed_total += passed
    finally:
        shutil.rmtree(out, ignore_errors=True)
    return passed_total


def build_flag():
    installed = os.path.exists(os.path.join(ROOT, 'node_modules', 'expo-notifications', 'package.json'))
    script = "process.stdout.write(require('./build-tools/inline-test-flag').pushPackage())"
    for env_value, want in [(None, '1' if installed else ''), ('0', '')]:
        env = dict(os.environ)
        env.pop('EXPO_PUBLIC_PUSH_PACKAGE', None)
        if env_value is not None:
            env['EXPO_PUBLIC_PUSH_PACKAGE'] = env_value
        r = subprocess.run(['node', '-e', script], capture_output=True, text=True, cwd=ROOT, env=env)
        ok(r.returncode == 0 and r.stdout == want, f'push flag with EXPO_PUBLIC_PUSH_PACKAGE={env_value}: got {r.stdout!r}, want {want!r} {r.stderr[-500:]}')
    return installed


def bundle(folder):
    found = []
    for base, _, files in os.walk(folder):
        for name in files:
            if not name.endswith(('.js', '.hbc', '.html')):
                continue
            with open(os.path.join(base, name), 'rb') as f:
                text = f.read().decode('utf-8', 'ignore')
            found += [f'{name}: {m}' for m in NATIVE_MARKERS if m in text]
    ok(not found, 'push code in a bundle built without expo-notifications: ' + ', '.join(found[:10]))


SIZES = {'phone': (390, 844), 'tablet': (1024, 768), 'desktop': (1440, 900)}


async def screen(size):
    from playwright.async_api import async_playwright
    base = os.environ.get('GYM_BASE', 'http://localhost:8860')
    w, h = SIZES[size]
    media = os.path.join(os.path.dirname(ROOT), 'docs', 'changes', 'media', 'GYM-244-push')
    os.makedirs(media, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': w, 'height': h})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto(base + '/pick-exercises?selected=Chest&step=exercises&noAds=1', wait_until='networkidle')
        await pg.wait_for_timeout(800)
        ids = await pg.evaluate("""()=>[...document.querySelectorAll('[data-testid="screen-4"] [data-testid^="ex-pick-"]')].map(e=>e.dataset.testid.slice(8))""")
        for i in ids[:2]:
            el = await pg.query_selector(f'[data-testid="screen-4"] [data-testid="ex-pick-{i}"]')
            await el.scroll_into_view_if_needed(); await el.click(); await pg.wait_for_timeout(150)
        ok(len(ids) >= 2, f'{size}: could not pick exercises')
        for tid in ('step-workout', 'open-5'):
            for e in reversed(await pg.query_selector_all(f'[data-testid="{tid}"]')):
                if await e.is_visible():
                    await e.click(); break
            await pg.wait_for_timeout(500)
        ok(await pg.evaluate('location.pathname') == '/workout', f'{size}: not on Workout')
        comments_top = """()=>{const r=[...document.querySelectorAll('[data-testid="screen-5"] [data-testid="comments"]')].find(e=>e.offsetParent);return r?r.getBoundingClientRect().top:null}"""
        before = await pg.evaluate(comments_top)
        # What src/push/native.ts does on a tap: navigate to the path from pathFor() (here as a browser history step).
        await pg.evaluate("""()=>{history.pushState({}, '', '/workout?jump=comments'); dispatchEvent(new PopStateEvent('popstate', {state: history.state}));}""")
        await pg.wait_for_timeout(1800)
        after = await pg.evaluate(comments_top)
        ok(before is not None and before > h, f'{size}: Comments already in view before the jump ({before})')
        ok(after is not None and 0 <= after < h * 0.6, f'{size}: Comments not scrolled into view after the jump ({before} -> {after})')
        ok('jump' not in await pg.evaluate('location.search'), f'{size}: jump stayed in the address: {await pg.evaluate("location.href")}')
        ok(await pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'), f'{size}: sideways scroll')
        ok(not errs, f'{size}: page errors {errs[:3]}')
        await pg.screenshot(path=os.path.join(media, f'jump-comments-{size}.png'))
        await b.close()


def main():
    args = sys.argv[1:]
    folder = None
    if '--bundle' in args:
        at = args.index('--bundle')
        folder = args[at + 1]
        del args[at:at + 2]
    if '--screen' in args:
        at = args.index('--screen')
        size = args[at + 1]
        import asyncio
        asyncio.run(screen(size))
        print(json.dumps({'checks': checks, 'screen': size, 'failed': len(fails)}))
        for f in fails:
            print('FAIL:', f)
        sys.exit(1 if fails else 0)
    times = int(args[0]) if args else 1
    passed = unit_tests(times)
    installed = build_flag()
    if folder:
        if installed:
            ok(False, '--bundle checks a build without expo-notifications, but it is installed')
        else:
            bundle(folder)
    print(json.dumps({'checks': checks, 'unit_tests_passed': passed, 'runs': times, 'package_installed': installed, 'failed': len(fails)}))
    for f in fails:
        print('FAIL:', f)
    sys.exit(1 if fails else 0)


main()
