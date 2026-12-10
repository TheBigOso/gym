"""Checks the banner ad spots and the ad screen on the web (GYM-42.5, GYM-42.6, GYM-82) in a real browser.

The web never gets the ad module, so every banner is the placeholder box in a frame of the real AdMob size:
320 by 50 on phones, 468 by 60 or 728 by 90 on tablets and desktops (the widest that fits the spot). Checks the
three spots (Home, the exercise list, the Exercise page), Pro and the first day hide them, Remove ads opens Go Pro,
the frame fits with no sideways scroll, and screen 2 keeps the 12 second stand-in (no "Loading a short ad").

Build a TEST build and serve it first:
    EXPO_PUBLIC_TEST_BUILD=1 npx expo export -p web --clear && node node_modules/expo/bin/cli serve --port 8840
Then:
    GYM_BASE=http://localhost:8840 python3 scripts/check-ads-screens.py phone 1   (phone, narrow, tablet, desktop)
Set SHOTS=<folder> to save screenshots of each spot.
"""
import os, asyncio, sys, json
from playwright.async_api import async_playwright

BASE = os.environ.get('GYM_BASE', 'http://localhost:8840')
SHOTS = os.environ.get('SHOTS')
SIZES = {'phone': (390, 844), 'narrow': (320, 700), 'tablet': (768, 1024), 'desktop': (1440, 900)}
CLASS = {'phone': 'phone', 'narrow': 'phone', 'tablet': 'tablet', 'desktop': 'desktop'}
DIMS = {'BANNER': (320, 50), 'FULL_BANNER': (468, 60), 'LEADERBOARD': (728, 90)}
fails = []; checks = 0

def ok(c, msg):
    global checks; checks += 1
    if not c: fails.append(msg)

def want_key(cls, room):
    if cls == 'phone': return 'BANNER'
    if room >= 728: return 'LEADERBOARD'
    if room >= 468: return 'FULL_BANNER'
    return 'BANNER'

async def go(pg, p, q=''):
    await pg.goto(BASE + p + q, wait_until='networkidle'); await pg.wait_for_timeout(800)

async def path(pg): return await pg.evaluate('location.pathname')

async def visible(pg, sel, wait=2500):
    waited = 0
    while True:
        for e in await pg.query_selector_all(sel):
            if await e.is_visible(): return e
        if waited >= wait: return None
        await pg.wait_for_timeout(120); waited += 120

async def banner(pg, size, spot, root):
    """Checks one visible banner spot and returns True if it was there."""
    box = await visible(pg, f'[data-testid="{root}"] [data-testid="banner-ad"]')
    ok(box is not None, f'{size} {spot}: no banner on Free')
    if not box: return False
    await box.scroll_into_view_if_needed(); await pg.wait_for_timeout(300)
    info = await box.evaluate("""(b)=>{const f=b.querySelector('[data-testid="banner-ad-frame"]');const r=b.getBoundingClientRect();const fr=f.getBoundingClientRect();const cs=getComputedStyle(b);
      const room=r.width-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-parseFloat(cs.borderLeftWidth)-parseFloat(cs.borderRightWidth);
      const link=b.querySelector('[data-testid="remove-ads"]').getBoundingClientRect();
      return {spot:f.dataset.spot,key:f.dataset.size,w:fr.width,h:fr.height,room,left:fr.left,right:fr.right,text:b.innerText,
              link:[link.width,link.height],iframes:b.querySelectorAll('iframe,ins,script').length,vw:innerWidth}}""")
    ok(info['spot'] == spot, f'{size} {spot}: frame says spot {info["spot"]}')
    want = want_key(CLASS[size], info['room'])
    ok(info['key'] == want, f'{size} {spot}: size {info["key"]} in {info["room"]:.0f} px, want {want}')
    w, h = DIMS.get(info['key'], (0, 0))
    ok(abs(info['h'] - h) < 1.5, f'{size} {spot}: frame height {info["h"]} want {h}')
    ok(abs(info['w'] - min(w, info['room'])) < 1.5, f'{size} {spot}: frame width {info["w"]} want {min(w, info["room"])}')
    ok(info['left'] >= -0.5 and info['right'] <= info['vw'] + 0.5, f'{size} {spot}: frame off screen {info["left"]}..{info["right"]}')
    ok('Ad' in info['text'] and 'Remove ads' in info['text'], f'{size} {spot}: missing Ad label or Remove ads')
    ok('An ad shows here.' in info['text'], f'{size} {spot}: the web is not a placeholder')
    ok(info['iframes'] == 0, f'{size} {spot}: real ad markup on the web')
    ok(info['link'][1] >= 43.5, f'{size} {spot}: Remove ads under 44 px tall {info["link"]}')
    ok(await pg.evaluate('document.documentElement.scrollWidth<=innerWidth'), f'{size} {spot}: sideways scroll')
    for bad in ('\u00a7', '\u2014', '\u2013'):
        ok(bad not in info['text'], f'{size} {spot}: forbidden character')
    if SHOTS:
        os.makedirs(SHOTS, exist_ok=True)
        await pg.screenshot(path=os.path.join(SHOTS, f'{spot}-{size}.png'))
    return True

async def open_exercise(pg, q):
    await go(pg, '/pick-exercises', '?selected=Chest&step=exercises' + q)
    hid = await pg.evaluate("""()=>{const e=document.querySelector('[data-testid="screen-4"] [data-testid^="ex-how-"]');return e&&e.dataset.testid.slice(7)}""")
    el = await pg.query_selector(f'[data-testid="screen-4"] [data-testid="ex-how-{hid}"]')
    if el: await el.click()
    await pg.wait_for_timeout(1200)
    return await path(pg) == '/workout'

async def run(size, reps):
    w, h = SIZES[size]
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': w, 'height': h})
        for _ in range(reps):
            # Home, after the muscle groups
            await go(pg, '/')
            await banner(pg, size, 'home', 'screen-3')
            link = await visible(pg, '[data-testid="screen-3"] [data-testid="remove-ads"]')
            if link: await link.click(); await pg.wait_for_timeout(800)
            ok(await path(pg) == '/go-pro', f'{size} Remove ads went to {await path(pg)}')
            for q, why in (('?plan=pro', 'Pro'), ('?noAds=1', 'first day')):
                await go(pg, '/', q)
                ok(await visible(pg, '[data-testid="banner-ad"]', 300) is None, f'{size} home banner shown for {why}')
            # The exercise list
            await go(pg, '/pick-exercises', '?selected=Arms&step=exercises')
            await banner(pg, size, 'exercise-list', 'screen-4')
            await go(pg, '/pick-exercises', '?selected=Arms&step=exercises&plan=pro')
            ok(await visible(pg, '[data-testid="screen-4"] [data-testid="banner-ad"]', 300) is None, f'{size} exercise list banner for Pro')
            # The Exercise page, low (below Why it works)
            ok(await open_exercise(pg, '&noAds=0'), f'{size} could not open an exercise')
            if await path(pg) == '/workout':
                # Home stays mounted under other screens: take the banner whose screen is not Home.
                root = await pg.evaluate("""()=>{for(const b of document.querySelectorAll('[data-testid="banner-ad"]')){let n=b;while(n&&!(n.dataset&&/^screen-/.test(n.dataset.testid||'')))n=n.parentElement;if(n&&n.dataset.testid!=='screen-3')return n.dataset.testid}return null}""")
                if root:
                    await banner(pg, size, 'exercise-page', root)
                    order = await pg.evaluate("""(root)=>{const r=document.querySelector('[data-testid="'+root+'"]');const b=r.querySelector('[data-testid="banner-ad"]').getBoundingClientRect().top;const w=r.querySelector('[data-testid="why-it-works"]');return w?w.getBoundingClientRect().top<b:null}""", root)
                    ok(order is True, f'{size} exercise page banner is not below Why it works ({order})')
                else:
                    ok(False, f'{size} no banner on the Exercise page')
            ok(await open_exercise(pg, '&plan=pro&noAds=1'), f'{size} could not open an exercise as Pro')
            ok(await visible(pg, '[data-testid="banner-ad"]', 300) is None, f'{size} exercise page banner for Pro')
            # Screen 2 on the web: the stand-in countdown, never the real-ad loading card
            await go(pg, '/ad')
            ok(await visible(pg, '[data-testid="ad-box"]') is not None, f'{size} ad screen lost its stand-in box')
            ok(await visible(pg, '[data-testid="ad-loading"]', 200) is None, f'{size} ad screen tried a real ad on the web')
            ok(await visible(pg, '[data-testid="ad-go-pro"]') is not None, f'{size} ad screen lost Go Pro')
            if SHOTS: await pg.screenshot(path=os.path.join(SHOTS, f'ad-screen-{size}.png'))
        await b.close()

if __name__ == '__main__':
    size = sys.argv[1] if len(sys.argv) > 1 else 'phone'
    reps = int(sys.argv[2]) if len(sys.argv) > 2 else 1
    asyncio.run(run(size, reps))
    print(json.dumps({'size': size, 'checks': checks, 'failed': len(fails), 'fails': fails[:30]}, indent=1))
    sys.exit(1 if fails else 0)
