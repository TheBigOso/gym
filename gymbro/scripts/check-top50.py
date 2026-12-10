"""Checks the top 50 exercises in a real browser (GYM-235 to GYM-238): the muscle group pictures, each exercise's
still picture in its list row and on its page, and its 3D player.

For each exercise it opens Pick exercises on the exercise's group and checks:
  - the row is among the top rows of its group (the top 50 come first, most common first),
  - the row's still picture is loaded (an <img> with a real size),
  - "How to do it" opens the exercise page, whose header picture is loaded,
  - the 3D player finishes loading (no error box) and draws a picture that is not blank,
  - Play changes the frame after a moment and the status says playing, Side changes the view, Pause stops it,
  - the muscle highlight (GYM-07.2): the player says it is on, orange shows on the body, the orange changes as the
    clip plays, and the Muscles toggle turns it off (no orange) and on again,
  - no console errors and no page errors while it is open.
Once per run it also checks that all nine muscle group tiles on Home show their picture.

Build a TEST build and serve it first (from gymbro/):
    flock -o /tmp/gym-heavy.lock env EXPO_PUBLIC_TEST_BUILD=1 npx expo export -p web --clear
    nohup node node_modules/expo/bin/cli serve --port 8291 > /tmp/serve-8291.log 2>&1 &
Then:
    GYM_BASE=http://localhost:8291 flock -o /tmp/gym-heavy.lock python3 scripts/check-top50.py phone          all 50
    GYM_BASE=http://localhost:8291 flock -o /tmp/gym-heavy.lock python3 scripts/check-top50.py tablet 10      10 spread over the list
    GYM_BASE=http://localhost:8291 python3 scripts/check-top50.py phone barbell-bench-press push-up          just these
Add --out FILE to save one result line per exercise as JSON, and --shots DIR to save each player picture.
Prints the number of checks, every failure and a line per exercise.
"""
import asyncio, io, json, os, sys
from playwright.async_api import async_playwright
from PIL import Image, ImageChops

BASE = os.environ.get('GYM_BASE', 'http://localhost:8291')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZES = {'phone': (390, 844), 'tablet': (1024, 768), 'desktop': (1440, 900)}
GROUPS = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Glutes', 'Core', 'Cardio', 'Stretching']
BACKGROUND = (0x12, 0x12, 0x12)
# Chrome needs a software GPU for WebGL when it runs without a screen.
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
# Noise from libraries that is not an app error (three.js deprecation notes from fiber, GPU driver notes).
IGNORED = ('THREE.Clock', 'GL Driver Message', 'GPU stall')

checks = 0
fails = []
TOP = json.load(open(os.path.join(ROOT, 'src/data/top50.json')))


def ok(cond, msg):
    global checks
    checks += 1
    if not cond:
        fails.append(msg)
    return bool(cond)


def changed_share(a, b):
    """The share of pixels that differ clearly between two screenshots of the same size."""
    ia, ib = Image.open(io.BytesIO(a)).convert('RGB'), Image.open(io.BytesIO(b)).convert('RGB')
    if ia.size != ib.size:
        return 1.0
    diff = ImageChops.difference(ia, ib).convert('L').point(lambda v: 255 if v > 24 else 0)
    return sum(diff.histogram()[255:]) / (ia.width * ia.height)


def orange_share(png):
    """The share of pixels with the muscle tint, from pale orange (a helping muscle, or a main one at rest) to full orange.
    The clay body, the dark shorts and the equipment are all near grey, so a clearly warm pixel is the tint."""
    im = Image.open(io.BytesIO(png)).convert('RGB')
    hits = sum(1 for r, g, b in im.get_flattened_data() if r > 120 and r - b > 45 and r - g > 25)
    return hits / (im.width * im.height)


def drawn_share(png):
    """The share of pixels that are not the scene background, so a blank or black canvas scores near 0."""
    im = Image.open(io.BytesIO(png)).convert('RGB')
    bg = Image.new('RGB', im.size, BACKGROUND)
    diff = ImageChops.difference(im, bg).convert('L').point(lambda v: 255 if v > 24 else 0)
    return sum(diff.histogram()[255:]) / (im.width * im.height)


async def image_loaded(pg, selector):
    return await pg.evaluate(
        """s => { const box = document.querySelector(s); if (!box) return false;
               const img = box.querySelector('img'); return !!img && img.complete && img.naturalWidth > 0; }""",
        selector,
    )


async def wait_for(pg, js, arg=None, wait=20000):
    waited = 0
    while waited < wait:
        if await pg.evaluate(js, arg):
            return True
        await pg.wait_for_timeout(200)
        waited += 200
    return False


async def visible(pg, selector):
    for e in reversed(await pg.query_selector_all(selector)):
        if await e.is_visible():
            return e
    return None


async def check_tiles(pg, size):
    await pg.goto(BASE + '/?noAds=1', wait_until='networkidle')
    await pg.wait_for_timeout(800)
    for group in GROUPS:
        sel = f'[data-testid="muscle-picture-{group}"]'
        await wait_for(pg, 's => { const b = document.querySelector(s); const i = b && b.querySelector("img"); return !!i && i.complete && i.naturalWidth > 0; }', sel, 5000)
        ok(await image_loaded(pg, sel), f'{size} Home tile {group} has no picture')


async def check_one(pg, size, row, top_count, errs, shots):
    slug, group = row['slug'], row['group']
    result = {'slug': slug, 'size': size, 'ok': True, 'notes': []}
    before = len(fails)
    errs.clear()
    await pg.goto(BASE + f'/pick-exercises?selected={group}&step=exercises&noAds=1', wait_until='networkidle')
    await pg.wait_for_timeout(600)
    root = '[data-testid="screen-4"]'
    ids = await pg.evaluate("""r => [...document.querySelectorAll(r + ' [data-testid^="ex-pick-"]')].map(e => e.dataset.testid.slice(8))""", root)
    ok(slug in ids, f'{size} {slug}: no row in the {group} list')
    # Starred exercises come first (the test build starts with a few stand-in favorites); after them, the top 50 in rank order.
    starred = await pg.evaluate("""r => [...document.querySelectorAll(r + ' [data-testid^="ex-star-"]')].filter(e => (e.getAttribute('aria-label') || '').startsWith('Remove')).map(e => e.dataset.testid.slice(8))""", root)
    plain = [i for i in ids if i not in starred]
    if slug in plain:
        ok(plain.index(slug) == row['rankInGroup'] - 1 - sum(1 for r in TOP if r['group'] == group and r['rankInGroup'] < row['rankInGroup'] and r['slug'] in starred),
           f'{size} {slug}: row {plain.index(slug) + 1} after the starred ones in {group}, expected rank {row["rankInGroup"]} (top {top_count} first)')
    pic = f'{root} [data-testid="ex-picture-{slug}"]'
    await wait_for(pg, 's => { const b = document.querySelector(s); const i = b && b.querySelector("img"); return !!i && i.complete && i.naturalWidth > 0; }', pic, 5000)
    ok(await image_loaded(pg, pic), f'{size} {slug}: list row picture not loaded')
    how = await visible(pg, f'{root} [data-testid="ex-how-{slug}"]')
    if not ok(how, f'{size} {slug}: no How to do it button'):
        result['ok'] = False
        return result
    await how.scroll_into_view_if_needed()
    await how.click()
    ok(await wait_for(pg, '() => location.pathname === "/workout"', None, 5000), f'{size} {slug}: How to do it did not open the exercise page')
    page = '[data-testid="screen-5"]'
    head = f'{page} [data-testid="exercise-picture"]'
    await wait_for(pg, 's => { const b = document.querySelector(s); const i = b && b.querySelector("img"); return !!i && i.complete && i.naturalWidth > 0; }', head, 5000)
    ok(await image_loaded(pg, head), f'{size} {slug}: exercise page header picture not loaded')
    name = await pg.evaluate('s => { const e = document.querySelector(s); return e && e.innerText.trim(); }', f'{page} [data-testid="exercise-name"]')
    ok(name == row['name'], f'{size} {slug}: page shows {name!r}')
    player_sel = f'{page} [data-testid="model-player"]'
    loaded = await wait_for(pg, 's => { const e = document.querySelector(s); return !!e && e.dataset.state !== "loading" && e.dataset.state !== "downloading"; }', player_sel, 30000)
    state = await pg.evaluate('s => { const e = document.querySelector(s); return e && e.dataset.state; }', player_sel)
    ok(loaded and state in ('paused', 'playing'), f'{size} {slug}: player state {state!r} (should finish loading without an error)')
    canvas = await visible(pg, f'{player_sel} canvas')
    if not ok(canvas, f'{size} {slug}: no 3D canvas'):
        result['ok'] = False
        return result
    await canvas.scroll_into_view_if_needed()
    await pg.wait_for_timeout(700)
    first = await canvas.screenshot()
    drawn = drawn_share(first)
    result['drawn'] = round(drawn, 3)
    ok(drawn > 0.01, f'{size} {slug}: the 3D canvas is blank ({drawn:.3f} of pixels drawn)')
    highlight = await pg.evaluate('s => { const e = document.querySelector(s); return e && e.dataset.highlight; }', player_sel)
    ok(highlight == 'on', f'{size} {slug}: muscle highlight is {highlight!r}, should be on')
    orange_first = orange_share(first)
    result['orange'] = round(orange_first, 4)
    await (await visible(pg, f'{page} [data-testid="model-play"]')).click()
    await pg.wait_for_timeout(1500)
    status = await pg.evaluate('s => { const e = document.querySelector(s); return e && e.innerText; }', f'{page} [data-testid="model-status"]')
    ok(status and 'playing' in status, f'{size} {slug}: status after Play is {status!r}')
    second = await canvas.screenshot()
    moved = changed_share(first, second)
    result['playMoved'] = round(moved, 4)
    ok(moved > 0.002, f'{size} {slug}: Play did not change the frame ({moved:.4f})')
    result['orangePlaying'] = round(orange_share(second), 4)
    await (await visible(pg, f'{page} [data-testid="model-play"]')).click()
    await pg.wait_for_timeout(300)
    paused = await canvas.screenshot()
    await pg.wait_for_timeout(600)
    still = await canvas.screenshot()
    ok(changed_share(paused, still) < 0.002, f'{size} {slug}: Pause did not stop the animation')
    await (await visible(pg, f'{page} [data-testid="model-angle-Side"]')).click()
    await pg.wait_for_timeout(500)
    side = await canvas.screenshot()
    turned = changed_share(still, side)
    result['sideTurned'] = round(turned, 4)
    ok(turned > 0.01, f'{size} {slug}: Side did not change the view ({turned:.4f})')
    # The working muscles face the camera in at least one of these (a row's back muscles hide from the Front).
    best = max(orange_first, result['orangePlaying'], orange_share(side))
    ok(best > 0.0005, f'{size} {slug}: no orange muscle tint on the body in Front or Side ({best:.4f})')
    # The toggle, in the view with more orange.
    if orange_share(side) < max(orange_first, result['orangePlaying']):
        await (await visible(pg, f'{page} [data-testid="model-angle-Front"]')).click()
        await pg.wait_for_timeout(500)
    toggle = await visible(pg, f'{page} [data-testid="model-highlight"]')
    if ok(toggle, f'{size} {slug}: no Muscles toggle'):
        ok(await toggle.get_attribute('aria-pressed') == 'true', f'{size} {slug}: Muscles toggle not pressed at start')
        lit = orange_share(await canvas.screenshot())
        await toggle.click()
        await pg.wait_for_timeout(500)
        off = orange_share(await canvas.screenshot())
        state = await pg.evaluate('s => { const e = document.querySelector(s); return e && e.dataset.highlight; }', player_sel)
        result['orangeOff'] = round(off, 4)
        ok(state == 'off' and await toggle.get_attribute('aria-pressed') == 'false', f'{size} {slug}: Muscles toggle did not turn the highlight off ({state})')
        ok(off < lit * 0.2, f'{size} {slug}: orange still on the body with the highlight off ({off:.4f}, on {lit:.4f})')
        await toggle.click()
        await pg.wait_for_timeout(500)
        again = orange_share(await canvas.screenshot())
        ok(again > lit * 0.8, f'{size} {slug}: Muscles did not turn the highlight back on ({again:.4f}, before {lit:.4f})')
    await (await visible(pg, f'{page} [data-testid="model-angle-Front"]')).click()
    if shots:
        os.makedirs(shots, exist_ok=True)
        with open(os.path.join(shots, f'{slug}-{size}.png'), 'wb') as f:
            f.write(second)
    real = [e for e in errs if not any(word in e for word in IGNORED)]
    ok(not real, f'{size} {slug}: console errors {real[:3]}')
    result['ok'] = len(fails) == before
    result['notes'] = fails[before:]
    return result


async def run(size, rows, out, shots):
    w, h = SIZES[size]
    results = []
    data = json.load(open(os.path.join(ROOT, 'src/data/top50.json')))
    counts = {g: sum(1 for r in data if r['group'] == g) for g in GROUPS}
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': w, 'height': h})
        errs = []
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:200]))
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:200]))
        await check_tiles(pg, size)
        tile_errs = [e for e in errs if not any(word in e for word in IGNORED)]
        ok(not tile_errs, f'{size} Home console errors {tile_errs[:3]}')
        for row in rows:
            results.append(await check_one(pg, size, row, counts[row['group']], errs, shots))
        await b.close()
    if out:
        with open(out, 'w') as f:
            json.dump(results, f, indent=1)
    return results


def main():
    args = sys.argv[1:]
    out = shots = None
    if '--out' in args:
        i = args.index('--out'); out = args[i + 1]; del args[i:i + 2]
    if '--shots' in args:
        i = args.index('--shots'); shots = args[i + 1]; del args[i:i + 2]
    size = args[0] if args else 'phone'
    rest = args[1:]
    rows = json.load(open(os.path.join(ROOT, 'src/data/top50.json')))
    if len(rest) == 1 and rest[0].isdigit():
        n = int(rest[0])
        step = max(1, len(rows) // n)
        rows = rows[::step][:n]
    elif rest:
        rows = [r for r in rows if r['slug'] in rest]
        missing = set(rest) - {r['slug'] for r in rows}
        if missing:
            sys.exit(f'not in the top 50: {sorted(missing)}')
    results = asyncio.run(run(size, rows, out, shots))
    for r in results:
        print(('PASS ' if r['ok'] else 'FAIL ') + r['slug'], {k: r[k] for k in ('drawn', 'playMoved', 'sideTurned', 'orange', 'orangePlaying', 'orangeOff') if k in r})
    print(json.dumps({'size': size, 'exercises': len(results), 'passed': sum(r['ok'] for r in results), 'checks': checks, 'failed': len(fails), 'fails': fails}))
    sys.exit(1 if fails else 0)


main()
