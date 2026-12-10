"""Store screenshots at the exact App Store and Google Play pixel sizes (GYM-247), in the style of the check scripts.

Each target is a CSS viewport times a device scale, so the picture comes out at the store's pixel size and the
app lays itself out the way it does on that device (phone under 600 wide, tablet 600 to 1023, computer from 1024).
Pictures are saved as PNG with no transparency (App Store Connect refuses an alpha channel).

Build and serve first (from gymbro/). For DRAFT pictures a TEST build is fine (the test-only buttons are hidden by
this script); the final store pictures should come from a release build with the server on and a real account:
    flock -o /tmp/gym-heavy.lock env EXPO_PUBLIC_TEST_BUILD=1 npx expo export -p web --clear
    nohup node node_modules/expo/bin/cli serve --port 8890 > /tmp/serve-8890.log 2>&1 &
Then:
    GYM_BASE=http://localhost:8890 flock -o /tmp/gym-heavy.lock python3 scripts/store-shots.py --out DIR
    ... --targets ios-6.9,play-phone --shots home,player
Prints JSON with the number of checks and every failure, like the check scripts. The plan is docs/store/screenshots.md.
"""
import argparse, asyncio, io, json, os, sys
from playwright.async_api import async_playwright
from PIL import Image

BASE = os.environ.get('GYM_BASE', 'http://localhost:8890')

# name: (css width, css height, scale, store label). Sizes checked against App Store Connect and Play Console help
# on 2026-12-09; re-check both before upload, the stores change them.
TARGETS = {
    'ios-6.9': (440, 956, 3, 'iPhone 6.9 inch, 1320 x 2868'),
    'ios-6.5': (414, 896, 3, 'iPhone 6.5 inch, 1242 x 2688'),
    'ipad-13': (1032, 1376, 2, 'iPad 13 inch, 2064 x 2752'),
    'play-phone': (360, 640, 3, 'Google Play phone, 1080 x 1920'),
    'play-tablet-7': (600, 960, 2, 'Google Play 7 inch tablet, 1200 x 1920'),
    'play-tablet-10': (800, 1280, 2, 'Google Play 10 inch tablet, 1600 x 2560'),
}

# id: (address, screen root test id, what the picture sells). Order is the store order.
SHOTS = [
    ('home', '/?noAds=1', 'screen-3', 'Every muscle group, every exercise, animated in 3D'),
    ('player', None, 'screen-5', 'See the working muscles on a 3D body'),
    ('pick', '/pick-exercises?selected=Chest&step=exercises&noAds=1', 'screen-4', 'Pick today\'s exercises in a few taps'),
    ('workout', '/workout?workout=1&noAds=1', 'screen-5', 'Log sets, reps and weight, prefilled from last time'),
    ('stats', '/stats?plan=pro', 'screen-6', 'Watch your numbers move (Pro)'),
    ('leaderboard', '/leaderboard?plan=pro', 'screen-7', 'Compete with friends, opt in only (Pro)'),
    ('coach', '/ai-coach?plan=pro', 'screen-10', 'An AI coach that knows your logs (Pro)'),
    ('profile', '/profile?plan=pro', 'screen-9', 'Private progress photos and body weight'),
]

# Test builds draw dashed test-only buttons; a store picture must not show them.
HIDE_TEST = '[data-testid^="open-"], [data-testid="test-box"], [data-testid="quick-sign-in"] { display: none !important; }'

checks = 0
fails = []


def ok(cond, msg):
    global checks
    checks += 1
    if not cond:
        fails.append(msg)


async def visible(pg, sel, wait=6000):
    waited = 0
    while waited <= wait:
        for e in reversed(await pg.query_selector_all(sel)):
            if await e.is_visible():
                return e
        await pg.wait_for_timeout(150)
        waited += 150
    return None


async def open_player(pg):
    await pg.goto(BASE + '/pick-exercises?selected=Chest&step=exercises&noAds=1', wait_until='networkidle')
    how = await visible(pg, '[data-testid="screen-4"] [data-testid^="ex-how-"]')
    if not how:
        return False
    await how.scroll_into_view_if_needed()
    await how.click()
    player = await visible(pg, '[data-testid="screen-5"] [data-testid="model-player"]', 8000)
    await pg.wait_for_timeout(3500)  # let the model load and draw
    return player is not None


async def run(out, targets, shots):
    os.makedirs(out, exist_ok=True)
    made = []
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=['--no-sandbox'])
        for tname in targets:
            w, h, scale, label = TARGETS[tname]
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=scale)
            pg = await ctx.new_page()
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            for n, (sid, addr, root, _caption) in enumerate([s for s in SHOTS if s[0] in shots], start=1):
                if sid == 'player':
                    ok(await open_player(pg), f'{tname} {sid}: the 3D player did not open')
                else:
                    await pg.goto(BASE + addr, wait_until='networkidle')
                    await pg.wait_for_timeout(900)
                await pg.add_style_tag(content=HIDE_TEST)
                await pg.wait_for_timeout(200)
                ok(await visible(pg, f'[data-testid="{root}"]', 3000) is not None, f'{tname} {sid}: {root} not shown')
                ok(not await pg.evaluate('document.documentElement.scrollWidth>innerWidth+1'), f'{tname} {sid}: sideways scroll')
                raw = await pg.screenshot(type='png')
                img = Image.open(io.BytesIO(raw)).convert('RGB')  # no alpha channel
                path = os.path.join(out, f'{tname}-{n:02d}-{sid}.png')
                img.save(path, optimize=True)
                saved = Image.open(path)
                ok(saved.size == (w * scale, h * scale), f'{tname} {sid}: size {saved.size}, wanted {(w * scale, h * scale)}')
                ok(saved.mode == 'RGB', f'{tname} {sid}: mode {saved.mode} has transparency')
                made.append(path)
            ok(not errs, f'{tname}: page errors {errs[:3]}')
            await ctx.close()
        await b.close()
    print(json.dumps({'targets': targets, 'shots': shots, 'pictures': len(made), 'checks': checks, 'fails': fails}, indent=1))
    return 0 if not fails else 1


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default='/tmp/store-shots')
    ap.add_argument('--targets', default=','.join(TARGETS))
    ap.add_argument('--shots', default=','.join(s[0] for s in SHOTS))
    a = ap.parse_args()
    ts = [t for t in a.targets.split(',') if t]
    bad = [t for t in ts if t not in TARGETS]
    if bad:
        sys.exit(f'unknown targets {bad}; known: {list(TARGETS)}')
    sys.exit(asyncio.run(run(a.out, ts, [s for s in a.shots.split(',') if s])))
