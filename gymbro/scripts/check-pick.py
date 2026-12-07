"""Checks Pick exercises (GYM-06, slice 1: the frame, the step switch and the muscle groups step) in a real browser.

Build a TEST build and serve it first:
    EXPO_PUBLIC_TEST_BUILD=1 npx expo export -p web --clear && node node_modules/expo/bin/cli serve --port 8082
Then run, once per size, with how many times to repeat:
    python3 scripts/check-pick.py phone 3
Prints the number of checks and every failure.
"""
import asyncio, sys, json
from playwright.async_api import async_playwright

BASE = 'http://localhost:8082'
SIZES = {'phone': (390, 844), 'narrow': (360, 740), 'tablet': (1024, 768), 'desktop': (1440, 900)}
GROUPS = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Glutes', 'Core', 'Cardio', 'Stretching']
fails = []; checks = 0

def ok(c, msg):
    global checks; checks += 1
    if not c: fails.append(msg)

async def shown(pg, tid, wait=2500):
    waited = 0
    while True:
        for e in await pg.query_selector_all(f'[data-testid="{tid}"]'):
            if await e.is_visible(): return True
        if waited >= wait: return False
        await pg.wait_for_timeout(120); waited += 120

async def click(pg, tid):
    if not await shown(pg, tid): return False
    # Home stays mounted underneath other screens, so the screen on top is the last one in the page.
    for e in reversed(await pg.query_selector_all(f'[data-testid="{tid}"]')):
        if await e.is_visible():
            await e.scroll_into_view_if_needed(); await e.click(); await pg.wait_for_timeout(300); return True
    return False

async def text(pg, tid):
    for e in reversed(await pg.query_selector_all(f'[data-testid="{tid}"]')):
        if await e.is_visible(): return (await e.inner_text()).strip()
    return None

async def path(pg): return await pg.evaluate('location.pathname')
async def on(pg, p, wait=2500):
    waited = 0
    while await path(pg) != p:
        if waited >= wait: return False
        await pg.wait_for_timeout(120); waited += 120
    return True

async def go(pg, p, q=''):
    await pg.goto(BASE + p + q, wait_until='networkidle'); await pg.wait_for_timeout(700)
async def selected(pg, tab): return await pg.get_attribute(f'[data-testid="step-{tab}"]', 'aria-selected')
async def checked(pg, g): return await pg.get_attribute(f'[data-testid="group-{g}"]', 'aria-checked')
async def boxes(pg): return len([1 for e in await pg.query_selector_all('[data-testid="screen-4"] [data-testid="home-search"], [data-testid="top-bar"] [data-testid="home-search"]') if await e.is_visible()])

async def run(size, reps):
    w, h = SIZES[size]
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': w, 'height': h})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:200]))
        for rep in range(reps):
            # 1 the screen
            await go(pg, '/pick-exercises')
            ok(await shown(pg, 'screen-4'), f'{size} no screen 4')
            ok(await shown(pg, 'step-switch'), f'{size} no step switch')
            labels = await pg.evaluate("()=>[...document.querySelectorAll('[data-testid^=\"step-\"][role=tab]')].map(e=>e.getAttribute('aria-label'))")
            ok(labels == ['Step 1: Muscle groups', 'Step 2: Exercises', 'Step 3: Your workout'], f'{size} step labels {labels}')
            ok(await selected(pg, 'groups') == 'true' and await selected(pg, 'exercises') == 'false', f'{size} first step not selected')
            order = await pg.evaluate("()=>[...document.querySelectorAll('[data-testid=\"screen-4\"] [data-testid^=\"group-\"]')].map(e=>e.dataset.testid.slice(6))")
            ok(order == GROUPS, f'{size} tile order {order}')
            ok(await boxes(pg) == 1, f'{size} search boxes shown: {await boxes(pg)}')
            ok(await text(pg, 'groups-count') == '0 muscle groups picked', f'{size} count {await text(pg,"groups-count")!r}')
            # 2 Next with nothing picked
            await click(pg, 'next-pick')
            ok(await text(pg, 'pick-message') == 'Pick a muscle group first.' and await selected(pg, 'groups') == 'true', f'{size} Next with none: {await text(pg,"pick-message")!r}')
            # 3 select, star, clear
            await click(pg, 'group-Legs'); await click(pg, 'group-Core')
            ok(await checked(pg, 'Legs') == 'true' and await checked(pg, 'Core') == 'true', f'{size} select')
            ok(await text(pg, 'groups-count') == '2 muscle groups picked', f'{size} count after select {await text(pg,"groups-count")!r}')
            await click(pg, 'star-Core')
            order = await pg.evaluate("()=>[...document.querySelectorAll('[data-testid=\"screen-4\"] [data-testid^=\"group-\"]')].map(e=>e.dataset.testid.slice(6))")
            ok(order[:3] == ['Chest', 'Back', 'Core'], f'{size} star order {order[:4]}')
            ok(await checked(pg, 'Core') == 'true', f'{size} star changed selection')
            await click(pg, 'clear-groups')
            ok(await text(pg, 'groups-count') == '0 muscle groups picked', f'{size} Clear')
            # 4 Next with groups opens the exercise step, nothing lost
            await click(pg, 'group-Chest'); await click(pg, 'group-Back')
            await click(pg, 'next-pick')
            ok(await shown(pg, 'pick-exercises-step') and await selected(pg, 'exercises') == 'true', f'{size} Next did not open the exercise step')
            ok('Chest' in (await text(pg, 'pick-exercises-step') or '') and 'Back' in (await text(pg, 'pick-exercises-step') or ''), f'{size} step does not name groups')
            ok(not await pg.query_selector('[data-testid="screen-4"] [data-testid="next-pick"]'), f'{size} group bar still on exercise step')
            await click(pg, 'back-to-groups')
            ok(await selected(pg, 'groups') == 'true' and await checked(pg, 'Chest') == 'true' and await checked(pg, 'Back') == 'true', f'{size} Back to Muscle groups lost groups')
            # 5 the step switch moves freely
            await click(pg, 'step-workout')
            ok(await shown(pg, 'pick-workout-step') and await selected(pg, 'workout') == 'true', f'{size} Your workout step')
            await click(pg, 'back-to-exercises')
            ok(await shown(pg, 'pick-exercises-step'), f'{size} back to exercises')
            await click(pg, 'step-groups')
            ok(await checked(pg, 'Chest') == 'true', f'{size} selection lost after steps')
            # 6 the stand-in buttons still open the sheet and the workout screen
            await click(pg, 'step-exercises'); await click(pg, 'open-4a')
            ok(await on(pg, '/search-exercises'), f'{size} Search all exercises went to {await path(pg)}')
            await go(pg, '/pick-exercises', '?step=workout'); await click(pg, 'open-5')
            ok(await on(pg, '/workout'), f'{size} Open workout went to {await path(pg)}')
            # 7 leaving puts it back on the first step, keeps the groups
            await go(pg, '/', '?selected=Legs')
            await click(pg, 'next-pick')
            ok(await on(pg, '/pick-exercises') and await shown(pg, 'pick-exercises-step'), f'{size} Home Next with a group did not open the exercise step')
            await click(pg, 'main-home') if size == 'phone' else await click(pg, 'main-home')
            await on(pg, '/'); await click(pg, 'main-workout')
            ok(await on(pg, '/pick-exercises') and await shown(pg, 'step-switch') and await selected(pg, 'groups') == 'true', f'{size} Workout button did not open the first step')
            ok(await checked(pg, 'Legs') == 'true', f'{size} group lost after leaving')
            # 8 Home with no group opens the first step; search and Add exercises open the exercise step
            await go(pg, '/')
            await click(pg, 'next-pick')
            ok(await on(pg, '/pick-exercises') and await selected(pg, 'groups') == 'true', f'{size} Home Next with none')
            await go(pg, '/', '?selected=Chest')
            await pg.fill('[data-testid="home-search"]', 'back'); await click(pg, 'result-group-Back')
            ok(await on(pg, '/pick-exercises') and await selected(pg, 'exercises') == 'true', f'{size} group result did not open the exercise step')
            await click(pg, 'back-to-groups')
            ok(await checked(pg, 'Chest') == 'true' and await checked(pg, 'Back') == 'true', f'{size} group result replaced groups')
            await go(pg, '/', '?selected=Chest&picked=Back:1')
            await click(pg, 'start-workout'); await click(pg, 'ask-add-exercises')
            ok(await on(pg, '/pick-exercises') and await selected(pg, 'exercises') == 'true', f'{size} Add exercises step')
            # 9 search on this screen
            await go(pg, '/pick-exercises')
            await pg.fill('[data-testid="screen-4"] [data-testid="home-search"], [data-testid="top-bar"] [data-testid="home-search"]', 'curl')
            ok(await shown(pg, 'search-results'), f'{size} no results on Pick')
            await pg.keyboard.press('Escape')
            ok(not await shown(pg, 'search-results', 300), f'{size} Escape on Pick')
            ok(not await pg.evaluate('document.documentElement.scrollWidth>innerWidth+1'), f'{size} sideways scroll')
        for rw in (360, 480, 600, 640, 700, 768, 900, 1024, 1280, 1440):
            await pg.set_viewport_size({'width': rw, 'height': 800}); await go(pg, '/pick-exercises')
            ok(not await pg.evaluate('document.documentElement.scrollWidth>innerWidth+1'), f'{size} at {rw} sideways scroll')
            m = await pg.evaluate("()=>[...document.querySelectorAll('[data-testid^=\"step-\"][role=tab]')].map(e=>{const r=e.getBoundingClientRect();const t=e.querySelectorAll('div');return [Math.round(r.width),Math.round(r.height)]})")
            ok(all(x[1] <= 52 for x in m), f'{size} at {rw} a step tab wraps {m}')
        ok(not errs, f'{size} errors: {errs[:3]}')
        await b.close()
    print(json.dumps({'size': size, 'reps': reps, 'checks': checks, 'fails': fails}, indent=1))

asyncio.run(run(sys.argv[1], int(sys.argv[2])))
