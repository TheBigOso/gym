"""Checks that a build without bundled models downloads them from Supabase Storage (GYM-241), in a real browser,
against a local stand-in for Storage (scripts/storage-stand-in.py).

What it checks, at one screen size:
  1. The bundle has no .glb files (the models are not carried by the app).
  2. Opening an exercise asks the storage address for exactly the manifest path, shows the download progress, and
     the player then draws and plays the model.
  3. With the storage address cut off (as in airplane mode), the same exercise opens again from the saved copy, with
     no request.
  4. An exercise not saved yet, opened offline, shows "Not saved for offline yet" with Try again; back online, Try
     again plays it.
  5. A damaged download (one byte changed) is caught by the sha256 check and fetched once more.
  6. Save for offline on the Workout screen saves today's picked exercises; then they open offline.
  7. Profile shows the Downloaded exercises line with the count and size; Clear empties it, and the next open
     downloads again.
  8. Wi-Fi only (GYM-241 finish): on mobile data an unsaved exercise shows Waiting for Wi-Fi and asks nothing; back on
     Wi-Fi it downloads and plays by itself, with no Try again press.
  9. The Wi-Fi only downloads switch on Profile is on by default, stays off after a reload once turned off, and then
     mobile data downloads; it is turned back on.
 10. Download all on a saved workout (Saved workouts on Pick exercises) saves its exercises; leaving Wi-Fi in the
     middle stops it with a Waiting for Wi-Fi note and it goes on by itself on Wi-Fi; losing the connection in the
     middle of another workout's Download all pauses it and it goes on by itself when the connection is back.
     Every saved file is whole (Profile's count and size match the manifest), and they then play offline.
 11. No console errors (other than the expected failed requests while offline).

The network kind is faked in the page (navigator.connection, which netinfo reads on the web): window.__setNet('wifi'
| 'cellular' | 'none') changes it, fires the change event netinfo listens to, and keeps it for the next page load.

Build and serve (from gymbro/; the servers are started outside flock). `expo serve` serves gymbro/dist, so the
storage-mode build goes there (a later test build replaces it):
    flock -o /tmp/gym-heavy.lock env -u EXPO_PUBLIC_USE_SERVER EXPO_PUBLIC_TEST_BUILD=1 EXPO_PUBLIC_MODEL_SOURCE=storage \
        EXPO_PUBLIC_SUPABASE_URL=http://localhost:8721 npx expo export -p web --clear --output-dir dist
    nohup python3 scripts/storage-stand-in.py --port 8721 --chunk-ms 15 > /tmp/storage-8721.log 2>&1 &
    nohup node node_modules/expo/bin/cli serve --port 8722 > /tmp/serve-8722.log 2>&1 &
Then:
    GYM_BASE=http://localhost:8722 GYM_STORAGE=http://localhost:8721 flock -o /tmp/gym-heavy.lock python3 scripts/check-model-storage.py phone [--dist dist]
GYM_SHOTS=<folder> also saves the downloading, offline, Save for offline and Profile screenshots.
Prints JSON with the number of checks and every failure.
"""
import asyncio, io, json, os, sys, urllib.request
from playwright.async_api import async_playwright
from PIL import Image

BASE = os.environ.get('GYM_BASE', 'http://localhost:8722')
STORAGE = os.environ.get('GYM_STORAGE', 'http://localhost:8721')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZES = {'phone': (390, 844), 'tablet': (1024, 768), 'desktop': (1440, 900)}
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
IGNORED = ('THREE.Clock', 'GL Driver Message', 'GPU stall', 'ERR_INTERNET_DISCONNECTED', 'Failed to load resource', 'Failed to fetch')
MANIFEST = json.load(open(os.path.join(ROOT, 'src/data/model-manifest.json')))
PATHS = {m['slug']: m['path'] for m in MANIFEST['models']}
TOP = {r['slug']: r for r in json.load(open(os.path.join(ROOT, 'src/data/top50.json')))}
PLAYER = '[data-testid="screen-5"] [data-testid="model-player"]'
BYTES = {m['slug']: m['bytes'] for m in MANIFEST['models']}
# A navigator.connection netinfo can read and hear, so the check can move the page between Wi-Fi, mobile data and none.
FAKE_NET = '''(() => {
  const net = new EventTarget();
  let type = localStorage.getItem('__net') || 'wifi';
  Object.defineProperty(net, 'type', { get: () => type });
  Object.defineProperty(net, 'effectiveType', { get: () => '4g' });
  Object.defineProperty(net, 'saveData', { get: () => false });
  Object.defineProperty(Navigator.prototype, 'connection', { get: () => net, configurable: true });
  window.__setNet = (next) => { type = next; localStorage.setItem('__net', next); net.dispatchEvent(new Event('change')); };
})();'''

checks = 0
fails = []


def ok(cond, msg):
    global checks
    checks += 1
    if not cond:
        fails.append(msg)
    return bool(cond)


def stand_in(path):
    with urllib.request.urlopen(STORAGE + path, timeout=10) as r:
        return json.loads(r.read())


async def rect_of(pg, sel):
    e = await pg.query_selector(sel)
    return await e.bounding_box() if e else None


def drawn_share(png):
    img = Image.open(io.BytesIO(png)).convert('RGB')
    px = list(img.get_flattened_data()) if hasattr(img, 'get_flattened_data') else list(img.getdata())
    return sum(1 for p in px if max(abs(p[0] - 0x12), abs(p[1] - 0x12), abs(p[2] - 0x12)) > 12) / len(px)


async def state(pg):
    return await pg.evaluate('s => { const e = document.querySelector(s); return e ? e.dataset.state : null; }', PLAYER)


async def wait_state(pg, wanted, ms=30000):
    waited = 0
    while waited < ms:
        s = await state(pg)
        if s in wanted:
            return s
        await pg.wait_for_timeout(100)
        waited += 100
    return await state(pg)


async def open_exercise(pg, slug):
    """Opens the exercise page the way a person does: its group on Pick exercises, then How to do it."""
    group = TOP[slug]['group']
    await pg.goto(BASE + f'/pick-exercises?selected={group}&step=exercises&noAds=1', wait_until='networkidle')
    await pg.wait_for_timeout(500)
    how = await pg.query_selector(f'[data-testid="screen-4"] [data-testid="ex-how-{slug}"]')
    if not ok(how, f'no How to do it for {slug}'):
        return False
    await how.scroll_into_view_if_needed()
    await how.click()
    for _ in range(50):
        if await pg.evaluate('location.pathname') == '/workout':
            return True
        await pg.wait_for_timeout(100)
    return ok(False, f'{slug}: How to do it did not open the exercise page')


async def plays(pg, size, slug, label):
    s = await wait_state(pg, ('paused', 'playing', 'error', 'offline'))
    if not ok(s in ('paused', 'playing'), f'{size} {label}: {slug} player state {s!r}'):
        return False
    canvas = await pg.query_selector(f'{PLAYER} canvas')
    if not ok(canvas, f'{size} {label}: {slug} no canvas'):
        return False
    await canvas.scroll_into_view_if_needed()
    await pg.wait_for_timeout(600)
    drawn = drawn_share(await canvas.screenshot())
    return ok(drawn > 0.01, f'{size} {label}: {slug} canvas blank ({drawn:.3f})')


async def run(size, dist):
    if dist:
        glbs = [f for _, _, names in os.walk(dist) for f in names if f.endswith('.glb')]
        ok(not glbs, f'the bundle carries {len(glbs)} .glb files')
    stand_in('/__reset')
    w, h = SIZES[size]
    shots = os.environ.get('GYM_SHOTS')
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=ARGS)
        ctx = await b.new_context(viewport={'width': w, 'height': h})
        await ctx.add_init_script(FAKE_NET)
        pg = await ctx.new_page()
        errs, requests = [], []
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:200]))
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:200]))
        pg.on('request', lambda r: requests.append(r.url) if r.url.startswith(STORAGE) else None)

        async def offline(on):
            if on:
                await ctx.route(STORAGE + '/**', lambda route: route.abort('internetdisconnected'))
            else:
                await ctx.unroute(STORAGE + '/**')

        # 2. First open downloads from the storage address, with progress, then plays.
        first = 'barbell-bench-press'
        await open_exercise(pg, first)
        seen = False
        for _ in range(100):
            if await pg.query_selector('[data-testid="screen-5"] [data-testid="model-download-progress"]'):
                seen = True
                text = await pg.inner_text('[data-testid="screen-5"] [data-testid="model-download-progress"]')
                ok(text.startswith('Downloading the 3D animation, ') and 'MB' in text, f'{size} progress text {text!r}')
                if shots:
                    await pg.screenshot(path=os.path.join(shots, f'downloading-{size}.png'))
                break
            if await state(pg) in ('paused', 'playing'):
                break
            await pg.wait_for_timeout(50)
        ok(seen, f'{size} no download progress shown')
        await plays(pg, size, first, 'first open')
        want = f'{STORAGE}/storage/v1/object/public/exercise-models/{PATHS[first]}'
        ok(want in requests, f'{size} did not fetch {want}; storage requests: {requests[:5]}')
        ok(stand_in('/__stats')['counts'].get(PATHS[first]) == 1, f'{size} expected one download of {first}: {stand_in("/__stats")}')

        # 3. Offline: the saved copy opens with no request.
        await offline(True)
        before = len(requests)
        await open_exercise(pg, first)
        await plays(pg, size, first, 'offline reopen')
        ok(len(requests) == before, f'{size} offline reopen made {len(requests) - before} storage requests')

        # 4. Not saved and offline: the clear message and Try again; online again, Try again plays it.
        second = 'pull-up'
        await open_exercise(pg, second)
        s = await wait_state(pg, ('offline', 'error', 'paused', 'playing'))
        ok(s == 'offline', f'{size} unsaved offline state {s!r}')
        title = await pg.query_selector('[data-testid="screen-5"] [data-testid="model-offline"]')
        ok(title and (await title.inner_text()) == 'Not saved for offline yet', f'{size} no offline title')
        text = await pg.inner_text('[data-testid="screen-5"] [data-testid="model-error-text"]') if title else ''
        ok('No connection' in text and 'Try again' in text, f'{size} offline text {text!r}')
        if shots:
            await pg.screenshot(path=os.path.join(shots, f'offline-{size}.png'))
        await offline(False)
        retry = await pg.query_selector('[data-testid="screen-5"] [data-testid="model-retry"]')
        if ok(retry, f'{size} no Try again'):
            await retry.click()
            await plays(pg, size, second, 'Try again')

        # 5. A damaged download is fetched once more.
        third = 'push-up'
        stand_in(f'/__break?path={PATHS[third]}')
        await open_exercise(pg, third)
        await plays(pg, size, third, 'after a damaged download')
        ok(stand_in('/__stats')['counts'].get(PATHS[third]) == 2, f'{size} damaged download not fetched again: {stand_in("/__stats")}')

        # 6. Save for offline for today's picks.
        picks = ['dumbbell-fly', 'cable-standing-crossover', 'lever-chest-press']
        await pg.goto(BASE + '/pick-exercises?selected=Chest&step=exercises&noAds=1', wait_until='networkidle')
        await pg.wait_for_timeout(500)
        for slug in picks:
            el = await pg.query_selector(f'[data-testid="screen-4"] [data-testid="ex-pick-{slug}"]')
            if ok(el, f'{size} no pick row {slug}'):
                await el.scroll_into_view_if_needed()
                await el.click()
                await pg.wait_for_timeout(150)
        # Picks live in memory, so the Workout screen is opened inside the app (as check-workout.py does).
        for tid in ('step-workout', 'open-5'):
            for el in await pg.query_selector_all(f'[data-testid="{tid}"]'):
                if await el.is_visible():
                    await el.click()
                    break
            await pg.wait_for_timeout(400)
        ok(await pg.evaluate('location.pathname') == '/workout', f'{size} did not reach the Workout screen')
        await pg.wait_for_timeout(800)
        button = await pg.query_selector('[data-testid="screen-5"] [data-testid="save-offline-button"]')
        if ok(button, f'{size} no Save for offline button'):
            line = await pg.inner_text('[data-testid="screen-5"] [data-testid="save-offline-line"]')
            ok('of' in line and 'saved' in line, f'{size} save line before {line!r}')
            await button.scroll_into_view_if_needed()
            if shots:
                await pg.screenshot(path=os.path.join(shots, f'save-offline-{size}.png'))
            await button.click()
            note = None
            for _ in range(300):
                note = await pg.query_selector('[data-testid="screen-5"] [data-testid="save-offline-note"]')
                if note:
                    break
                await pg.wait_for_timeout(100)
            note_text = await note.inner_text() if note else ''
            ok(note_text.startswith('Saved') and 'offline' in note_text, f'{size} save note {note_text!r}')
            # The line counts what is saved again once the note shows, so give it a moment.
            for _ in range(50):
                line = await pg.inner_text('[data-testid="screen-5"] [data-testid="save-offline-line"]')
                if line.startswith('All '):
                    break
                await pg.wait_for_timeout(100)
            ok(line.startswith('All '), f'{size} save line after {line!r}')
            counts = stand_in('/__stats')['counts']
            ok(all(counts.get(PATHS[s]) == 1 for s in picks), f'{size} Save for offline counts {counts}')
            await offline(True)
            for slug in picks[:2]:
                await open_exercise(pg, slug)
                await plays(pg, size, slug, 'saved for offline')
            await offline(False)

        # 7. Profile: Downloaded exercises line, Clear, then the next open downloads again.
        await pg.goto(BASE + '/profile', wait_until='networkidle')
        await pg.wait_for_timeout(800)
        line_el = await pg.query_selector('[data-testid="downloads-line"]')
        if ok(line_el, f'{size} no Downloaded exercises line'):
            text = await line_el.inner_text()
            ok(text.startswith('Downloaded exercises: 6 exercises,') and text.endswith('MB'), f'{size} downloads line {text!r}')
            await line_el.scroll_into_view_if_needed()
            if shots:
                await pg.screenshot(path=os.path.join(shots, f'profile-downloads-{size}.png'))
            await pg.click('[data-testid="downloads-clear"]')
            await pg.wait_for_timeout(800)
            text = await line_el.inner_text()
            ok(text == 'Downloaded exercises: none, 0 MB', f'{size} after Clear {text!r}')
            note = await pg.query_selector('[data-testid="downloads-note"]')
            ok(note and 'cleared' in (await note.inner_text()), f'{size} no Clear note')
            before = stand_in('/__stats')['counts'].get(PATHS[first], 0)
            await open_exercise(pg, first)
            await plays(pg, size, first, 'after Clear')
            ok(stand_in('/__stats')['counts'].get(PATHS[first], 0) == before + 1, f'{size} no new download after Clear')

        async def set_net(kind):
            await pg.evaluate('k => window.__setNet(k)', kind)
            await pg.wait_for_timeout(300)

        async def wifi_switch():
            await pg.goto(BASE + '/profile', wait_until='networkidle')
            await pg.wait_for_timeout(800)
            return await pg.query_selector('[data-testid="downloads-wifi-only"]')

        # 8. Wi-Fi only: mobile data waits with no request; Wi-Fi back downloads and plays by itself.
        wait_slug = 'barbell-deadlift'
        await set_net('cellular')
        before = len(requests)
        await open_exercise(pg, wait_slug)
        s = await wait_state(pg, ('wifi-only', 'offline', 'error', 'paused', 'playing'))
        ok(s == 'wifi-only', f'{size} mobile data state {s!r}')
        title = await pg.query_selector('[data-testid="screen-5"] [data-testid="model-wifi-only"]')
        ok(title and (await title.inner_text()) == 'Waiting for Wi-Fi', f'{size} no Waiting for Wi-Fi title')
        text = await pg.inner_text('[data-testid="screen-5"] [data-testid="model-error-text"]') if title else ''
        ok('mobile data' in text and 'Wi-Fi only' in text, f'{size} Wi-Fi only text {text!r}')
        ok(len(requests) == before, f'{size} mobile data made {len(requests) - before} storage requests')
        if shots:
            await pg.screenshot(path=os.path.join(shots, f'wifi-only-{size}.png'))
        await set_net('wifi')
        await plays(pg, size, wait_slug, 'by itself on Wi-Fi')
        ok(stand_in('/__stats')['counts'].get(PATHS[wait_slug]) == 1, f'{size} Wi-Fi back: {wait_slug} not downloaded once')

        # 9. The switch: on by default, off is remembered after a reload, then mobile data downloads.
        sw = await wifi_switch()
        if ok(sw, f'{size} no Wi-Fi only downloads switch'):
            ok(await sw.get_attribute('aria-checked') == 'true', f'{size} Wi-Fi only not on by default')
            ok(await sw.get_attribute('role') == 'switch', f'{size} Wi-Fi only is not a switch')
            box = await sw.bounding_box()
            ok(box and box['height'] >= 44, f'{size} Wi-Fi only switch under 44 px: {box}')
            await sw.scroll_into_view_if_needed()
            await sw.click()
            await pg.wait_for_timeout(300)
            ok(await sw.get_attribute('aria-checked') == 'false', f'{size} Wi-Fi only did not turn off')
            if shots:
                await pg.screenshot(path=os.path.join(shots, f'wifi-switch-{size}.png'))
            sw = await wifi_switch()
            ok(sw and await sw.get_attribute('aria-checked') == 'false', f'{size} Wi-Fi only off not kept after a reload')
            mobile_slug = 'barbell-full-squat'
            await set_net('cellular')
            await open_exercise(pg, mobile_slug)
            await plays(pg, size, mobile_slug, 'on mobile data with Wi-Fi only off')
            ok(stand_in('/__stats')['counts'].get(PATHS[mobile_slug]) == 1, f'{size} mobile data download of {mobile_slug}')
            await set_net('wifi')
            sw = await wifi_switch()
            await sw.scroll_into_view_if_needed()
            await sw.click()
            await pg.wait_for_timeout(300)
            ok(await sw.get_attribute('aria-checked') == 'true', f'{size} Wi-Fi only did not turn back on')

        # 10. Download all on Saved workouts, stopped by leaving Wi-Fi and by losing the connection, going on by itself.
        async def saved_list():
            await pg.goto(BASE + '/pick-exercises?noAds=1', wait_until='networkidle')
            await pg.wait_for_timeout(800)

        async def interrupted(wid, cut, mend, word, shot=None):
            line_sel = f'[data-testid="screen-4"] [data-testid="saved-download-line-{wid}"]'
            note_sel = f'[data-testid="screen-4"] [data-testid="saved-download-note-{wid}"]'
            btn = await pg.query_selector(f'[data-testid="screen-4"] [data-testid="saved-download-button-{wid}"]')
            if not ok(btn, f'{size} no Download all for {wid}'):
                return
            await btn.scroll_into_view_if_needed()
            await btn.click()
            cut_done = False
            for _ in range(400):
                line = (await pg.inner_text(line_sel)) if await pg.query_selector(line_sel) else ''
                if line.startswith('Saving ') and '% of' in line and not line.split(', ')[1].startswith(('0%', '100%')):
                    await cut()
                    cut_done = True
                    break
                await pg.wait_for_timeout(20)
            if not ok(cut_done, f'{size} {wid}: never saw a download in the middle to stop'):
                return
            note = ''
            for _ in range(100):
                if await pg.query_selector(note_sel):
                    note = await pg.inner_text(note_sel)
                    if note:
                        break
                await pg.wait_for_timeout(100)
            ok(word in note, f'{size} {wid}: stopped note {note!r}')
            if shot:
                await pg.screenshot(path=shot)
            await mend()
            done = ''
            for _ in range(300):
                line = await pg.inner_text(line_sel)
                if line.startswith('All '):
                    done = line
                    break
                await pg.wait_for_timeout(100)
            ok(done.startswith('All ') and 'saved' in done, f'{size} {wid}: did not go on by itself, line {await pg.inner_text(line_sel)!r}')
            note = (await pg.inner_text(note_sel)) if await pg.query_selector(note_sel) else ''
            ok(note.startswith('Saved') and 'offline' in note, f'{size} {wid}: finished note {note!r}')

        await saved_list()
        push = ['barbell-bench-press', 'dumbbell-bench-press', 'dumbbell-lateral-raise', 'dumbbell-hammer-curl']
        line = await pg.inner_text('[data-testid="screen-4"] [data-testid="saved-download-line-saved-push-day"]') if await pg.query_selector('[data-testid="screen-4"] [data-testid="saved-download-line-saved-push-day"]') else ''
        ok(line == '1 of 4 3D animations saved on this device', f'{size} Push day line before {line!r}')
        box = await rect_of(pg, '[data-testid="screen-4"] [data-testid="saved-download-button-saved-push-day"]')
        ok(box and box['height'] >= 44, f'{size} Download all under 44 px: {box}')
        sw_ = await pg.evaluate('document.documentElement.scrollWidth')
        ok(sw_ <= w, f'{size} sideways scroll on Saved workouts: {sw_} > {w}')
        await interrupted('saved-push-day', lambda: set_net('cellular'), lambda: set_net('wifi'), 'Waiting for Wi-Fi',
                          os.path.join(shots, f'saved-download-waiting-{size}.png') if shots else None)
        if shots:
            await (await pg.query_selector('[data-testid="screen-4"] [data-testid="saved-download-saved-push-day"]')).scroll_into_view_if_needed()
            await pg.screenshot(path=os.path.join(shots, f'saved-download-done-{size}.png'))

        async def cut_off():
            await offline(True)
            await set_net('none')

        async def mend_off():
            await offline(False)
            await set_net('wifi')

        back = ['pull-up', 'barbell-full-squat', 'barbell-deadlift']
        # pull-up was removed by Clear; make the whole Back and legs batch fetch again by clearing once more.
        await pg.goto(BASE + '/profile', wait_until='networkidle')
        await pg.wait_for_timeout(800)
        await pg.click('[data-testid="downloads-clear"]')
        await pg.wait_for_timeout(800)
        await saved_list()
        await interrupted('saved-back-legs', cut_off, mend_off, 'Paused: no connection')

        # Every file whole: Profile counts exactly these 3 with their manifest sizes; then they play offline.
        await pg.goto(BASE + '/profile', wait_until='networkidle')
        await pg.wait_for_timeout(800)
        text = await pg.inner_text('[data-testid="downloads-line"]')
        mb = sum(BYTES[x] for x in back) / (1024 * 1024)
        want_line = f'Downloaded exercises: 3 exercises, {mb:.1f} MB' if mb < 10 else f'Downloaded exercises: 3 exercises, {round(mb)} MB'
        ok(text == want_line, f'{size} after Download all {text!r}, expected {want_line!r}')
        await offline(True)
        for slug in back[:2]:
            await open_exercise(pg, slug)
            await plays(pg, size, slug, 'downloaded with Download all')
        await offline(False)

        real = [e for e in errs if not any(word in e for word in IGNORED)]
        ok(not real, f'{size} console errors {real[:3]}')
        await b.close()


def main():
    args = sys.argv[1:]
    dist = None
    if '--dist' in args:
        i = args.index('--dist'); dist = args[i + 1]; del args[i:i + 2]
    size = args[0] if args else 'phone'
    asyncio.run(run(size, dist))
    print(json.dumps({'size': size, 'checks': checks, 'failed': len(fails)}))
    for f in fails:
        print('FAIL:', f)
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
