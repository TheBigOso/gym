"""GYM-41 step 1: walk the seven journeys and capture the 18 screens at phone, tablet and desktop.
Run: GYM_BASE=http://localhost:8900 python3 journeys.py [J1 J2 ... screens] [--sizes phone,tablet]
"""
import sys, json, asyncio
sys.path.insert(0, '/home/claude/wt/walkthrough/tools')
from lib import *

LOCK_JS = """()=>{const top=new Set(%s);const out=[];for(const e of document.querySelectorAll('[data-testid]')){const t=e.dataset.testid;const lab=(e.getAttribute('aria-label')||e.innerText||'').trim();const isLock=/-go-pro$|^remove-ads$|-locked$/.test(t)&&(e.getAttribute('role')==='button'||e.tagName==='BUTTON')||((e.getAttribute('role')==='button')&&/^Go Pro/.test(lab));if(!isLock)continue;const r=e.getBoundingClientRect();if(r.width<=0||r.height<=0)continue;const s=e.closest('[data-testid^="screen-"]');if(s&&!top.has(s.dataset.testid.slice(7)))continue;out.push(t)}return [...new Set(out)]}"""


async def sign_in_test(w, current=False):
    await w.pg.goto(BASE + '/sign-in', wait_until='networkidle'); await w.pg.wait_for_timeout(900)
    e = await w.find('test-current-session' if current else 'test-new-session')
    await e.click(); await w.pg.wait_for_timeout(1200)


async def menu_line(w, key, label, wait=1200):
    """Phone and tablet: the menu button, then the line. Desktop: the line sits in the side menu."""
    if await w.vis('menu-button'):
        await w.tap('open menu', 'menu-button')
    await w.tap(f'menu: {label}', f'line-{key}', wait=wait)


async def open_profile(w):
    if await w.vis('profile-button'):
        return await w.tap('profile button', 'profile-button', wait=1000)
    return await w.tap('account chip (side menu)', 'account-chip', wait=1000)


async def j1(w):
    await w.goto('/sign-in', 'sign in screen')
    await w.type('type email', 'email', 'walker@example.com')
    await w.type('type password', 'password', 'Walkthrough123')
    await w.tap('sign in', 'sign-in', wait=1200)
    w.mark('ad')
    if '/ad' not in await w.where():
        w.note('Sign in did not lead to the Free plan ad.')
    await w.look('ad countdown')
    await w.pg.wait_for_timeout(3000)
    await w.look('ad after 3 seconds')
    w.note('The ad runs about 11 seconds before Home opens; the walk used the Skip (test only) button, which real users will not have.')
    await w.tap('skip ad (test only)', 'ad-continue', wait=1200)
    w.mark('Home')
    await w.look('home first look')
    await w.tap('pick Chest group', 'group-Chest')
    await w.tap('next: pick your exercises', 'next-pick')
    w.mark('chest list')
    await w.tap('open how-to of first chest exercise', prefix='ex-how-', wait=1500)
    w.mark('chest exercise open')
    await w.scroll('look down the exercise page', 700)


async def pick_three(w):
    """From Home: Chest and Back, then three exercises, then Your workout."""
    await w.tap('pick Chest group', 'group-Chest')
    await w.tap('pick Back group', 'group-Back')
    await w.tap('next: pick your exercises', 'next-pick')
    for tid in ('ex-pick-barbell-bench-press', 'ex-pick-dumbbell-bench-press', 'ex-pick-pull-up'):
        if not await w.tap(f'pick {tid[8:]}', tid, optional=True):
            await w.tap('pick another exercise', prefix='ex-pick-', index=0, note=f'{tid} not found, picked the first in the list')
    await w.tap("let's go to the workout", 'lets-go')


async def start_planned(w):
    w.mark('Your workout')
    await w.tap('start workout', 'start-workout-pick', wait=1500)
    await w.tap('start (on Workout screen)', 'workout-start', optional=True, wait=1200)
    w.mark('first set ready')


async def log_set(w, n=1):
    await w.tap(f'open set {n}', f'set-{n}')
    await w.tap(f'set {n} weight plus', f'set-weight-more-{n}')
    await w.tap(f'set {n} weight plus again', f'set-weight-more-{n}')
    await w.tap(f'set {n} reps minus', f'set-reps-less-{n}')
    await w.tap(f'set {n} done', f'set-done-{n}', wait=1000)
    # a record message can pop up after the first set
    await w.tap('close record message', 'record-message-close', optional=True)


async def j2(w):
    await sign_in_test(w)
    await w.look('home')
    await pick_three(w)
    await start_planned(w)
    await log_set(w, 1)
    await log_set(w, 2)
    w.mark('2 sets logged')
    await w.tap('next exercise', 'sets-next', wait=1000)
    await log_set(w, 1)
    # swap the current exercise for a related one
    await w.scroll('scroll to Related', tid='related')
    if await w.tap('choose a related exercise', prefix='related-', exclude=('related-swap', 'related-add', 'related-all', 'related-message', 'related'), optional=True):
        await w.tap('swap it in', 'related-swap', wait=1000)
        w.mark('swapped')
    else:
        w.note('Could not find a related exercise to swap on the Workout screen.')
    await w.tap('next exercise', 'sets-next', optional=True, wait=1000) or await w.tap('next (strip)', 'strip-next', optional=True)
    await log_set(w, 1)
    if not await w.tap('finish: see your stats', 'sets-finish', optional=True, wait=1500):
        await w.tap('finish (strip)', 'strip-finish', wait=1500)
    w.mark('stats')
    await w.scroll('look down the stats', 700)
    if not await w.tap('done', 'stats-done', optional=True, wait=1200):
        if not await w.tap('done (free)', 'stats-free-done', optional=True, wait=1200):
            await w.tap('home button', 'main-home', note='no Done button found on Stats')
    w.mark('Home')
    await w.look('back home')


async def j3(w):
    await sign_in_test(w)
    await pick_three(w)
    await start_planned(w)
    await log_set(w, 1)
    w.mark('workout going')
    for place, label in (('social', 'Social'), ('leaderboard', 'Leaderboard'), ('coach', 'AI coach')):
        before = w.taps
        await w.tap(f'go to {label}', f'main-{place}', wait=1200)
        if await w.vis('resume-bar'):
            await w.look(f'{label} shows the Resume bar')
            await w.tap('Resume (bar)', 'resume-bar-resume', wait=1200)
        else:
            w.note(f'No Resume bar on {label}; went back with the Workout button.')
            await w.tap('Workout button', 'main-workout', wait=1200)
        where = await w.where()
        if '/workout' not in where:
            w.note(f'Coming back from {label} landed on {where}, not the workout.')
        w.mark(f'back from {label}')
        await w.look(f'back in workout after {label}')
    # ask the coach from inside the workout
    if await w.tap('ask the coach from the exercise', 'ask-coach', optional=True, wait=1200):
        await w.look('coach from workout')
        if not await w.tap('back button', 'back-button', optional=True, wait=1200):
            await w.tap('Resume (bar)', 'resume-bar-resume', optional=True, wait=1200)
        w.mark('back from Ask coach')
        await w.look('after coach')


async def j4(w):
    await sign_in_test(w)
    await w.look('home')
    await w.type('search for bench', 'home-search', 'bench')
    if not await w.tap('open first exercise result', prefix='result-exercise-', wait=1500):
        await w.tap('open first result', prefix='result-', wait=1500)
    w.mark('exercise open')
    await w.scroll('find the 3D model', tid='model-player')
    await w.tap('play the 3D model', 'model-play', wait=2000)
    w.mark('model playing')
    angles = await w.pg.evaluate("""()=>[...document.querySelectorAll('[data-testid^="model-angle-"]')].filter(e=>e.getBoundingClientRect().width>0).map(e=>e.dataset.testid)""")
    if angles:
        await w.tap('change angle', angles[1] if len(angles) > 1 else angles[0], wait=1500)
        if len(angles) > 2:
            await w.tap('change angle again', angles[2], wait=1500)
    else:
        w.note('No camera angle buttons found next to the 3D model.')
    w.mark('angle changed')


async def j5(w):
    await sign_in_test(w)
    await pick_three(w)
    await start_planned(w)
    await log_set(w, 1)
    if not await w.tap('finish (strip)', 'strip-finish', optional=True, wait=1500):
        await w.tap('finish workout', 'finish-workout', wait=1500)
    await w.tap('confirm finish', 'ask-stop', optional=True, wait=1200)
    w.mark('stats')
    await w.scroll('find Save as a workout', tid='stats-save')
    await w.tap('save as a workout', 'stats-save', wait=1000)
    w.mark('saved')
    if not await w.tap('done', 'stats-done', optional=True, wait=1200):
        await w.tap('done (free)', 'stats-free-done', optional=True, wait=1200) or await w.tap('home button', 'main-home')
    # later: find it again
    await w.tap('Workout button', 'main-workout', wait=1200)
    await w.tap('groups step', 'step-groups', optional=True)
    w.mark('saved list')
    await w.scroll('saved workouts list', tid='saved-workouts')
    await w.tap('load the newest saved workout', prefix='saved-load-', index=0, wait=1200)
    await w.tap('replace today if asked', 'saved-replace', optional=True, wait=1000)
    if await w.vis('lets-go'):
        await w.tap("let's go to the workout", 'lets-go')
    await w.tap('start workout', 'start-workout-pick', wait=1500)
    await w.tap('start a new workout if asked', 'start-ask-new', optional=True, wait=1200)
    await w.tap('start (on Workout screen)', 'workout-start', optional=True, wait=1200)
    w.mark('started again')


async def j6(w):
    await sign_in_test(w)
    await menu_line(w, 'workout-settings', 'workout settings', wait=1000)
    await w.tap('goal: strength', 'goal-strength')
    await w.tap('style: 5x5', 'style-five-by-five', optional=True)
    await w.tap('save', 'settings-save', wait=1000)
    w.mark('goal saved')
    if not await w.tap('back', 'back-button', optional=True, wait=1000):
        w.note(f'After Save, no back button; was on {await w.where()}.')
    if '(screen 3)' not in await w.where():
        await w.tap('Home button', 'main-home')
    await w.look('home shows the new goal')
    await open_profile(w)
    await w.type('change profile name', 'profile-name', 'WalkTester')
    await w.tap('save profile name', 'save-name')
    await w.type('first name', 'first-name', 'Walk')
    await w.tap('save private details', 'save-details')
    await w.tap('units kg', 'units-kg')
    w.mark('profile edited')
    await menu_line(w, 'privacy', 'privacy')
    await w.look('privacy part')
    await w.tap('turn on workouts done', 'friend-workouts')
    w.mark('privacy changed')
    await menu_line(w, 'sign-out', 'sign out')
    w.mark('signed out')


async def j7(w):
    await sign_in_test(w)
    # the ad first (Free users see it after sign in)
    await w.goto('/ad', 'free plan ad')
    await w.tap('Go Pro, no ads', 'ad-go-pro', wait=1200)
    await w.look('go pro from ad')
    await w.tap('back', 'back-button', optional=True, wait=1000)
    w.note(f'Back from Go Pro opened from the ad went to {await w.where()}.')
    places = [('Home', 'main-home', None), ('Leaderboard', 'main-leaderboard', None), ('AI coach', 'main-coach', None),
              ('Stats', 'menu', 'line-stats'), ('Profile', 'profile-button', None), ('Progress photos', 'goto', '/progress-photos'),
              ('Weight class', 'goto', '/weight-class')]
    async def reach(name, how, extra):
        if how == 'menu':
            await menu_line(w, extra[5:], name)
        elif how == 'goto':
            await w.goto(extra, name)
        elif how == 'profile-button':
            await open_profile(w)
        else:
            await w.tap(f'go to {name}', how, wait=1200)
    for name, how, extra in places:
        await reach(name, how, extra)
        locks = await w.pg.evaluate(LOCK_JS % json.dumps(await w.screens()))
        if not locks:
            await w.scroll(f'{name}: look for locks', 1200)
            locks = await w.pg.evaluate(LOCK_JS % json.dumps(await w.screens()))
        w.lines.append(f'| - | {name}: Pro locks seen | {", ".join(locks) or "none"} | - | - |')
        for k, lk in enumerate(locks):
            if k > 0 and not await w.vis(lk):
                await reach(name, how, extra)
            start = await w.where()
            if not await w.tap(f'{name}: tap {lk}', lk, wait=1200):
                continue
            land = await w.where()
            if '/go-pro' not in land:
                w.note(f'{name}: {lk} went to {land}, not Go Pro.')
            if not await w.tap('back from Go Pro', 'back-button', optional=True, wait=1200):
                w.note(f'{name}: no back button on Go Pro')
                break
            back = await w.where()
            if back.split(' ')[0].split('?')[0] != start.split(' ')[0].split('?')[0]:
                w.note(f'{name}: back from Go Pro landed on {back}, not where the lock was ({start}).')
    w.mark('all locks')
    await menu_line(w, 'plan', 'Go Pro')
    await w.scroll('go pro page', 800)
    await w.tap('back', 'back-button', optional=True, wait=1000)


SCREENS = [('1', '/sign-in', 'sign-in'), ('2', '/ad', 'free-plan-ad'), ('2a', '/go-pro', 'go-pro'), ('3', '/', 'home'),
           ('4', '/pick-exercises', 'pick-exercises'), ('4a', '/search-exercises', 'search-all-exercises'),
           ('5', '/workout', 'workout'), ('6', '/stats', 'stats'), ('7', '/leaderboard', 'leaderboard'),
           ('7a', '/weight-class', 'weight-class'), ('8', '/social', 'social'), ('8a', '/consent', 'consent'),
           ('9', '/profile', 'profile'), ('9a', '/progress-photos', 'progress-photos'), ('10', '/ai-coach', 'ai-coach'),
           ('11', '/workout-settings', 'workout-settings'), ('12', '/developer', 'developer-panel'), ('13', '/menu', 'menu')]


async def capture_screens(sizes):
    res = []
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=['--no-sandbox'])
        for size in sizes:
            w_, h_ = SIZES[size]
            ctx = await b.new_context(viewport={'width': w_, 'height': h_})
            pg = await ctx.new_page()
            d = f'{OUT}/screens/{size}'; os.makedirs(d, exist_ok=True)
            # signed in, with a workout going (the "current session" test sign in), so screens show real content
            await pg.goto(BASE + '/sign-in', wait_until='networkidle'); await pg.wait_for_timeout(900)
            await pg.screenshot(path=f'{d}/01-sign-in.png')
            res.append((size, '1', '/sign-in', ['1']))
            await pg.click('[data-testid="test-current-session"] >> visible=true'); await pg.wait_for_timeout(1200)
            for i, (num, path, name) in enumerate(SCREENS[1:], start=2):
                await pg.goto(BASE + path, wait_until='networkidle'); await pg.wait_for_timeout(1300)
                await pg.screenshot(path=f'{d}/{i:02d}-{num}-{name}.png')
                res.append((size, num, await pg.evaluate('location.pathname'), await pg.evaluate(CUR_JS)))
            await ctx.close()
        await b.close()
    return res


JOURNEYS = {
    'J1': ('j1-first-launch', 'J1 First launch: sign in, ad, Home, find a chest exercise', j1),
    'J2': ('j2-planned-workout', 'J2 A full planned workout', j2),
    'J3': ('j3-detours', 'J3 Detours mid workout: Social, Leaderboard, coach and back', j3),
    'J4': ('j4-search', 'J4 Search: top bar search, open, play the 3D model, change angle', j4),
    'J5': ('j5-saved-workouts', 'J5 Saved workouts: save, find later, start again', j5),
    'J6': ('j6-settings', 'J6 Settings: goal, profile edits, privacy, sign out', j6),
    'J7': ('j7-free-vs-pro', 'J7 Free vs Pro: every Pro lock, Go Pro and back', j7),
}

async def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    sizes = ['phone', 'tablet', 'desktop']
    for a in sys.argv[1:]:
        if a.startswith('--sizes='): sizes = a[8:].split(',')
    todo = args or list(JOURNEYS) + ['screens']
    out = {}
    for key in todo:
        if key == 'screens':
            out['screens'] = await capture_screens(sizes)
        else:
            folder, title, fn = JOURNEYS[key]
            out[key] = await run_journey(folder, title, fn, sizes)
        print(key, json.dumps(out[key])[:600], flush=True)
    json.dump(out, open(f'{OUT}/tools/results-{"-".join(todo)}.json', 'w'), indent=1)

asyncio.run(main())
