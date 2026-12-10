"""Checks the workout finish path (GYM-253) in a real browser: Finish, the summary on Stats, Save with a name,
Share, Back, Done, and an empty workout. Pro and Free.

Build a TEST build and serve it first:
    EXPO_PUBLIC_TEST_BUILD=1 npx expo export -p web --clear && node node_modules/expo/bin/cli serve --port 9150
Then run, once per size, with how many times to repeat:
    GYM_BASE=http://localhost:9150 python3 scripts/check-finish.py phone 1
Optional third argument: a folder to write screenshots of the summary into.
Prints the number of checks and every failure.
"""
import os
import asyncio, sys, json
from playwright.async_api import async_playwright

BASE = os.environ.get('GYM_BASE', 'http://localhost:9150')
SIZES = {'phone': (390, 844), 'tablet': (820, 1180), 'desktop': (1440, 900)}
fails = []; checks = 0


def ok(c, msg):
    global checks; checks += 1
    if not c: fails.append(msg)


async def el(pg, tid, root='', wait=2500):
    waited = 0
    sel = f'{root} [data-testid="{tid}"]' if root else f'[data-testid="{tid}"]'
    while True:
        for e in reversed(await pg.query_selector_all(sel)):
            if await e.is_visible(): return e
        if waited >= wait: return None
        await pg.wait_for_timeout(120); waited += 120


async def shown(pg, tid, root='', wait=2500): return (await el(pg, tid, root, wait)) is not None
async def absent(pg, tid, root=''): return (await el(pg, tid, root, 400)) is None


async def tap(pg, tid, root=''):
    e = await el(pg, tid, root)
    if not e: return False
    await e.scroll_into_view_if_needed(); await e.click(); await pg.wait_for_timeout(300); return True


async def text(pg, tid, root=''):
    e = await el(pg, tid, root)
    return (await e.inner_text()).strip() if e else None


async def path(pg): return await pg.evaluate('location.pathname')


async def on(pg, p, wait=3000):
    waited = 0
    while await path(pg) != p:
        if waited >= wait: return False
        await pg.wait_for_timeout(120); waited += 120
    return True


W = '[data-testid="screen-5"]'
S = '[data-testid="screen-6"]'


async def start(pg, query, picks=2, log=True):
    """Picks exercises, starts from Home, and checks off set 1 of the first exercise (heavy, for a record)."""
    await pg.goto(BASE + '/pick-exercises' + query, wait_until='networkidle'); await pg.wait_for_timeout(700)
    ids = await pg.evaluate("""()=>[...document.querySelectorAll('[data-testid="screen-4"] [data-testid^="ex-pick-"]')].map(e=>e.dataset.testid.slice(8))""")
    for i in ids[:picks]:
        await tap(pg, f'ex-pick-{i}', '[data-testid="screen-4"]')
    await tap(pg, 'main-home'); await on(pg, '/')
    await tap(pg, 'start-workout')
    ok(await on(pg, '/workout'), f'start did not open Workout: {await path(pg)}')
    if log:
        await tap(pg, 'set-1', W)
        w = await el(pg, 'set-weight-1', W)
        if w:
            await w.fill('900'); await pg.wait_for_timeout(150)
        await tap(pg, 'set-done-1', W)
    return ids[:picks]


async def resume_bar(pg):
    return await shown(pg, 'resume-bar', wait=500)


async def run(size, reps, shots):
    w, h = SIZES[size]
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': w, 'height': h})
        await ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin=BASE)
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        for rep in range(reps):
            # 1 Pro: Finish from the strip lands on the summary, with the unchecked sets named on the Undo bar
            await start(pg, '?selected=Chest&step=exercises&noAds=1&plan=pro')
            await tap(pg, 'finish-workout', W)
            ok(await on(pg, '/stats'), f'{size} Finish went to {await path(pg)}')
            undo = await text(pg, 'stats-undo-text', S) or ''
            ok('not checked off' in undo, f'{size} Undo bar does not name the unchecked sets: {undo!r}')
            ok(await shown(pg, 'stats-tiles', S), f'{size} no summary tiles')
            ok(await shown(pg, 'stats-table', S), f'{size} no exercises table')
            ok(await shown(pg, 'stats-records', S), f'{size} no records card')
            ok(await shown(pg, 'stats-finish-up', S) and await shown(pg, 'stats-note', S), f'{size} no finish-up card or note')
            ok(await shown(pg, 'stats-done', S), f'{size} no floating Done')
            ok(not await resume_bar(pg), f'{size} Resume bar on the summary')
            if shots and rep == 0:
                await pg.screenshot(path=os.path.join(shots, f'{size}-1-summary-pro.png'))
            # Share: the share sheet or the clipboard, and a message either way on the web
            await tap(pg, 'stats-share-now', S)
            msg = await text(pg, 'stats-share-message', S) or ''
            ok(msg != '', f'{size} Share said nothing')
            # Save with a name, then it is in Saved workouts
            name = f'Finish check {size} {rep}'
            box = await el(pg, 'stats-save-name', S)
            ok(box is not None, f'{size} no name box for Save')
            if box: await box.fill(name)
            await tap(pg, 'stats-save', S)
            saved = await text(pg, 'stats-saved-message', S) or ''
            ok(saved == f'Saved as {name}', f'{size} saved message {saved!r}')
            ok(await shown(pg, 'stats-open-saved', S), f'{size} no Open Saved workouts link')
            if shots and rep == 0:
                fu = await el(pg, 'stats-finish-up', S)
                if fu: await fu.scroll_into_view_if_needed()
                await pg.wait_for_timeout(200)
                await pg.screenshot(path=os.path.join(shots, f'{size}-2-saved-pro.png'))
            # Back from the summary: labelled Home, goes Home, never the finished workout
            back = await el(pg, 'back-button')
            label = await back.get_attribute('aria-label') if back else None
            ok(label == 'Back to Home', f'{size} back button says {label!r}')
            await tap(pg, 'back-button')
            ok(await on(pg, '/'), f'{size} Back went to {await path(pg)}')
            ok(not await resume_bar(pg), f'{size} Resume bar after Back')
            ok(await absent(pg, 'resume-workout'), f'{size} Home still offers Resume')

            # 2 Pro: browser Back from the summary goes Home too
            await start(pg, '?selected=Chest&step=exercises&noAds=1&plan=pro')
            await tap(pg, 'finish-workout', W); await on(pg, '/stats')
            await pg.go_back(); await pg.wait_for_timeout(800)
            ok(await path(pg) == '/', f'{size} browser Back went to {await path(pg)}')
            ok(not await resume_bar(pg), f'{size} Resume bar after browser Back')

            # 3 Pro: Save lands in Saved workouts (no reload), then Done opens the Leaderboard with no Resume bar
            await start(pg, '?selected=Chest&step=exercises&noAds=1&plan=pro')
            await tap(pg, 'strip-finish', W); await on(pg, '/stats')
            box = await el(pg, 'stats-save-name', S)
            if box: await box.fill('Saved from finish')
            await tap(pg, 'stats-save', S)
            await tap(pg, 'stats-open-saved', S)
            ok(await on(pg, '/pick-exercises'), f'{size} Open Saved workouts went to {await path(pg)}')
            listed = await pg.evaluate("""()=>[...document.querySelectorAll('[data-testid="screen-4"] [data-testid^="saved-row-"]')].map(e=>e.innerText).join(' | ')""")
            ok('Saved from finish' in listed, f'{size} saved workout not listed: {listed[:200]}')
            await start(pg, '?selected=Chest&step=exercises&noAds=1&plan=pro')
            await tap(pg, 'finish-workout', W); await on(pg, '/stats')
            await tap(pg, 'stats-done', S)
            ok(await on(pg, '/leaderboard'), f'{size} Done went to {await path(pg)}')
            ok(not await resume_bar(pg), f'{size} Resume bar on the Leaderboard after Done')

            # 4 Empty workout: nothing checked off
            await start(pg, '?selected=Chest&step=exercises&noAds=1&plan=pro', log=False)
            await tap(pg, 'finish-workout', W); await on(pg, '/stats')
            ok(await shown(pg, 'stats-nothing-logged', S), f'{size} no Nothing logged card')
            ok(await absent(pg, 'stats-done', S) and await absent(pg, 'stats-finish-up', S), f'{size} Done or finish-up on an empty workout')
            if shots and rep == 0:
                await pg.screenshot(path=os.path.join(shots, f'{size}-3-empty.png'))
            await tap(pg, 'stats-close-empty', S)
            ok(await on(pg, '/'), f'{size} Close without saving went to {await path(pg)}')
            ok(not await resume_bar(pg), f'{size} Resume bar after closing an empty workout')
            # Back to the workout from an empty finish continues it
            await start(pg, '?selected=Chest&step=exercises&noAds=1&plan=pro', log=False)
            await tap(pg, 'finish-workout', W); await on(pg, '/stats')
            await tap(pg, 'stats-back-to-workout', S)
            ok(await on(pg, '/workout') and await shown(pg, 'finish-workout', W), f'{size} Back to the workout did not continue it')

            # 5 Free: the short summary with Save (named), Back to the workout and Done to the Leaderboard
            await start(pg, '?selected=Chest&step=exercises&noAds=1')
            await tap(pg, 'finish-workout', W); await on(pg, '/stats')
            ok(await shown(pg, 'stats-free-summary', S), f'{size} no Free summary')
            ok(await shown(pg, 'stats-save-name', S), f'{size} no name box on the Free summary')
            if shots and rep == 0:
                await pg.screenshot(path=os.path.join(shots, f'{size}-4-summary-free.png'))
            await tap(pg, 'stats-free-done', S)
            ok(await on(pg, '/leaderboard'), f'{size} Free Done went to {await path(pg)}')
            ok(not await resume_bar(pg), f'{size} Resume bar after Free Done')
        ok(not errs, f'{size} page errors: {errs[:3]}')
        await b.close()


async def main():
    size = sys.argv[1] if len(sys.argv) > 1 else 'phone'
    reps = int(sys.argv[2]) if len(sys.argv) > 2 else 1
    shots = sys.argv[3] if len(sys.argv) > 3 else ''
    if shots: os.makedirs(shots, exist_ok=True)
    await run(size, reps, shots)
    print(json.dumps({'size': size, 'checks': checks, 'failed': len(fails), 'fails': fails}, indent=1))
    sys.exit(1 if fails else 0)

asyncio.run(main())
