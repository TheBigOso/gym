"""Checks "Watch it done" on the Exercise page (GYM-56.1, GYM-56.2, GYM-40.5) in a real browser.

Build a TEST build and serve it first:
    EXPO_PUBLIC_TEST_BUILD=1 npx expo export -p web --output-dir dist && npx serve -s dist -l 8104
Then run, once per size, with how many times to repeat:
    GYM_BASE=http://localhost:8104 python3 scripts/check-watch-it-done.py phone 1
Checks, for the four GYM-56 test exercises: each card shows that video's own YouTube thumbnail (loaded from
i.ytimg.com, so this also says whether the machine can reach YouTube), a tap plays YouTube's embedded player in
the page, Next, Previous and a tap in Picked for today change the videos, a thumbnail that cannot load shows the
plain play-button card, and with no signal a tap shows the "No connection" message.
Prints the number of checks, how many thumbnails loaded, and every failure.
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

BASE = os.environ.get('GYM_BASE', 'http://localhost:8104')
SIZES = {'phone': (390, 844), 'tablet': (1024, 768), 'desktop': (1440, 900)}
ROOT = '[data-testid="screen-5"]'
EXERCISES = {
    'close-grip-dumbbell-press': ['zZX5AGyg3VQ', 'hUZ85OKtuDQ'],
    'dumbbell-floor-fly': ['Z2plyYaToHQ', 'fUWA_KAXKyQ'],
    'dumbbell-gorilla-row': ['sIfC9QsjHys', 'B1AUuOzWG5U'],
    'dumbbell-pendlay-row': ['SePa6ADv1gM', 'fFdEw3f6WaA'],
}
IDS = list(EXERCISES)
URL = f'{BASE}/workout?exercises={",".join(IDS)}'
OFFLINE = 'No connection. The video will play when you are back online.'
fails = []; checks = 0; thumbs = {'loaded': 0, 'tried': 0}


def ok(c, msg):
    global checks; checks += 1
    if not c: fails.append(msg)


async def visible(pg, tid, wait=4000):
    waited = 0
    while True:
        for e in await pg.query_selector_all(f'{ROOT} [data-testid="{tid}"]'):
            if await e.is_visible(): return e
        if waited >= wait: return None
        await pg.wait_for_timeout(150); waited += 150


async def tap(pg, tid):
    e = await visible(pg, tid)
    if not e: return False
    await e.scroll_into_view_if_needed(); await e.click(); await pg.wait_for_timeout(400)
    return True


async def shown_videos(pg):
    """The video ids of the cards in Watch it done, large card first."""
    return await pg.evaluate("""()=>[...document.querySelectorAll('[data-testid="screen-5"] [data-testid="videos-list"] [role="button"][data-testid^="video-"]')].map(e=>e.dataset.testid.slice(6))""")


async def thumbs_loaded(pg, ids):
    await pg.wait_for_timeout(300)
    for _ in range(40):
        state = await pg.evaluate("""(ids)=>ids.map(id=>{const i=[...document.querySelectorAll('img')].find(x=>x.src.includes('/vi/'+id+'/'));return i?(i.complete&&i.naturalWidth>0?'loaded':'loading'):'none'})""", ids)
        if all(s == 'loaded' for s in state): break
        await pg.wait_for_timeout(250)
    return state


async def check_exercise(pg, size, exercise):
    ids = EXERCISES[exercise]
    section = await visible(pg, 'videos', 8000)
    ok(section is not None, f'{size} {exercise}: no Watch it done section')
    if not section: return
    await section.scroll_into_view_if_needed()
    got = await shown_videos(pg)
    ok(got == ids, f'{size} {exercise}: videos {got}, expected {ids}')
    line = await visible(pg, 'videos-for')
    ok(line is not None and '2 videos from 2 channels' in (await line.inner_text()), f'{size} {exercise}: the name line is wrong')
    state = await thumbs_loaded(pg, ids)
    thumbs['tried'] += len(ids); thumbs['loaded'] += state.count('loaded')
    ok(all(s == 'loaded' for s in state), f'{size} {exercise}: thumbnails {dict(zip(ids, state))}')
    ok(not await pg.query_selector(f'{ROOT} iframe'), f'{size} {exercise}: a video is still playing after switching exercise')


async def run(size, times):
    w, h = SIZES[size]
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for _ in range(times):
            ctx = await b.new_context(viewport={'width': w, 'height': h})
            pg = await ctx.new_page()
            await pg.goto(URL, wait_until='networkidle')
            ok(await visible(pg, 'workout-strip', 8000) is not None, f'{size} the Workout screen did not open')
            await check_exercise(pg, size, IDS[0])
            # A tap on the large card plays YouTube's embedded player inside the page.
            await tap(pg, f'video-{EXERCISES[IDS[0]][0]}')
            frame = await pg.query_selector(f'{ROOT} iframe')
            src = (await frame.get_attribute('src')) if frame else ''
            ok(src.startswith(f'https://www.youtube-nocookie.com/embed/{EXERCISES[IDS[0]][0]}'), f'{size} the large card did not play in the page: {src!r}')
            ok(await visible(pg, f'video-player-{EXERCISES[IDS[0]][0]}') is not None, f'{size} no player box')
            # A tap on the second card plays that one in the large place.
            await tap(pg, f'video-{EXERCISES[IDS[0]][1]}')
            src = await pg.evaluate(f"""()=>document.querySelector('{ROOT} iframe')?.src||''""")
            ok(f'/embed/{EXERCISES[IDS[0]][1]}' in src, f'{size} the second card did not play: {src!r}')
            await tap(pg, 'video-stop')
            ok(not await pg.query_selector(f'{ROOT} iframe'), f'{size} Stop video did not stop')
            # Next, Previous and a tap in Picked for today change the videos (GYM-56.2).
            await tap(pg, f'video-{EXERCISES[IDS[0]][0]}')
            await tap(pg, 'strip-next'); await check_exercise(pg, size, IDS[1])
            await tap(pg, 'strip-previous'); await check_exercise(pg, size, IDS[0])
            await tap(pg, f'tile-{IDS[3]}'); await check_exercise(pg, size, IDS[3])
            # No signal: a tap shows the No connection message and plays nothing.
            await ctx.set_offline(True); await pg.wait_for_timeout(500)
            await tap(pg, f'video-{EXERCISES[IDS[3]][0]}')
            note = await visible(pg, 'video-offline')
            ok(note is not None and (await note.inner_text()).strip() == OFFLINE, f'{size} no "No connection" message offline')
            ok(not await pg.query_selector(f'{ROOT} iframe'), f'{size} a video started with no connection')
            await ctx.set_offline(False); await pg.wait_for_timeout(500)
            await tap(pg, f'video-{EXERCISES[IDS[3]][0]}')
            ok(await pg.query_selector(f'{ROOT} iframe') is not None, f'{size} the video did not play once back online')
            await ctx.close()
            # A thumbnail that cannot load shows the plain play-button card.
            ctx = await b.new_context(viewport={'width': w, 'height': h})
            await ctx.route('**/i.ytimg.com/**', lambda route: route.abort())
            pg = await ctx.new_page()
            await pg.goto(URL, wait_until='networkidle')
            section = await visible(pg, 'videos', 8000)
            if section: await section.scroll_into_view_if_needed()
            for vid in EXERCISES[IDS[0]]:
                ok(await visible(pg, f'video-fallback-{vid}') is not None, f'{size} no plain card when the thumbnail {vid} fails')
            await ctx.close()
        await b.close()


if __name__ == '__main__':
    size = sys.argv[1] if len(sys.argv) > 1 else 'phone'
    times = int(sys.argv[2]) if len(sys.argv) > 2 else 1
    asyncio.run(run(size, times))
    print(json.dumps({'size': size, 'checks': checks, 'thumbnails_loaded': f"{thumbs['loaded']} of {thumbs['tried']}", 'failed': len(fails)}))
    for f in fails: print('FAIL:', f)
    sys.exit(1 if fails else 0)
