"""Checks the legal pages (GYM-247) in a real browser: Privacy policy (screen 1a, /privacy), Terms of use (screen 1b,
/terms), their links on Sign in and in Profile, and the account deletion web page (/delete-account.html).

Build a TEST build and serve it first (from gymbro/):
    flock -o /tmp/gym-heavy.lock env EXPO_PUBLIC_TEST_BUILD=1 npx expo export -p web --clear
    nohup node node_modules/expo/bin/cli serve --port 8890 > /tmp/serve-8890.log 2>&1 &
Then, once per size, with how many times to repeat:
    GYM_BASE=http://localhost:8890 flock -o /tmp/gym-heavy.lock python3 scripts/check-legal.py phone 1
Add --shots DIR to save proof pictures. Prints the number of checks and every failure.
"""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright

BASE = os.environ.get('GYM_BASE', 'http://localhost:8890')
SIZES = {'phone': (390, 844), 'tablet': (1024, 768), 'desktop': (1440, 900)}
fails = []
checks = 0
DASHES = re.compile('[–—§]')


def ok(c, msg):
    global checks
    checks += 1
    if not c:
        fails.append(msg)


async def el(pg, sel, wait=3000):
    waited = 0
    while True:
        for e in reversed(await pg.query_selector_all(sel)):
            if await e.is_visible():
                return e
        if waited >= wait:
            return None
        await pg.wait_for_timeout(120)
        waited += 120


async def tap(pg, sel):
    e = await el(pg, sel)
    if not e:
        return False
    await e.scroll_into_view_if_needed()
    await e.click()
    await pg.wait_for_timeout(500)
    return True


async def path(pg):
    return await pg.evaluate('location.pathname')


async def on(pg, p, wait=4000):
    waited = 0
    while await path(pg) != p:
        if waited >= wait:
            return False
        await pg.wait_for_timeout(120)
        waited += 120
    return True


async def go(pg, p):
    await pg.goto(BASE + p, wait_until='networkidle')
    await pg.wait_for_timeout(700)


async def small_targets(pg, root):
    return await pg.evaluate("""(r)=>{const root=[...document.querySelectorAll('[data-testid="'+r+'"]')].pop();if(!root)return ['no root'];
      return [...root.querySelectorAll('[role=button],[role=link],a,input')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&(b.height<43.5||b.width<43.5)}).map(e=>(e.dataset.testid||e.getAttribute('aria-label')||e.tagName)+':'+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height))}""", root)


async def unnamed(pg, root):
    return await pg.evaluate("""(r)=>{const root=[...document.querySelectorAll('[data-testid="'+r+'"]')].pop();if(!root)return ['no root'];
      return [...root.querySelectorAll('[role=button],[role=link],input')].filter(e=>e.getBoundingClientRect().width>0&&!(e.getAttribute('aria-label')||'').trim()).map(e=>e.dataset.testid||e.tagName)}""", root)


async def legal_page(pg, size, number, title):
    root = f'screen-{number}'
    ok(await el(pg, f'[data-testid="{root}"]') is not None, f'{size} {root} not shown on {await path(pg)}')
    t = await el(pg, f'[data-testid="{root}"] [data-testid="legal-title"]')
    ok(t is not None and (await t.inner_text()).strip() == title, f'{size} {root} title')
    d = await el(pg, f'[data-testid="{root}"] [data-testid="legal-draft"]')
    ok(d is not None and 'DRAFT' in (await d.inner_text()), f'{size} {root} has no DRAFT banner')
    if d:
        top = await d.evaluate('e=>e.getBoundingClientRect().top')
        ok(top < 200, f'{size} {root} DRAFT banner not at the top ({top})')
    sections = await pg.query_selector_all(f'[data-testid="{root}"] [data-testid^="legal-section-"]')
    ok(len(sections) >= 8, f'{size} {root} has {len(sections)} sections')
    body = await pg.evaluate("(r)=>{const e=[...document.querySelectorAll('[data-testid=\"'+r+'\"]')].pop();return e?e.innerText:''}", root)
    ok(not DASHES.search(body), f'{size} {root} has an em or en dash or a section symbol')
    ok('[App name]' in body and '[contact email]' in body, f'{size} {root} placeholders missing')
    ok(not await small_targets(pg, root), f'{size} small targets on {root}: {(await small_targets(pg, root))[:6]}')
    ok(not await unnamed(pg, root), f'{size} unnamed controls on {root}: {(await unnamed(pg, root))[:6]}')
    # no frame (bottom bar, rail, side menu) around a legal page
    ok(await el(pg, '[data-testid="top-bar"]', 200) is None, f'{size} {root} shows the app frame')
    return body


async def run(size, reps, shots):
    w, h = SIZES[size]
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': w, 'height': h})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:200]))
        for rep in range(reps):
            # 1 Sign in, signed out: both links, each opens its page, Back returns to Sign in
            await go(pg, '/sign-in?signedOut=1')
            ok(await el(pg, '[data-testid="screen-1"] [data-testid="legal-links"]') is not None, f'{size} no legal links on Sign in')
            ok(await tap(pg, '[data-testid="legal-links-privacy"]'), f'{size} no Privacy policy link on Sign in')
            ok(await on(pg, '/privacy'), f'{size} Privacy link went to {await path(pg)}')
            body = await legal_page(pg, size, '1a', 'Privacy policy')
            for words in ('Delete account', 'non-personalized', 'progress photos', 'Anthropic', '13'):
                ok(words in body, f'{size} privacy text lacks {words!r}')
            if shots and rep == 0:
                await pg.screenshot(path=os.path.join(shots, f'privacy-{size}.png'))
            ok(await tap(pg, '[data-testid="legal-back"]'), f'{size} no Back on 1a')
            ok(await on(pg, '/sign-in'), f'{size} 1a Back went to {await path(pg)}')
            ok(await el(pg, '[data-testid="screen-1"]') is not None, f'{size} Sign in not shown after Back')
            ok(await tap(pg, '[data-testid="legal-links-terms"]'), f'{size} no Terms link on Sign in')
            ok(await on(pg, '/terms'), f'{size} Terms link went to {await path(pg)}')
            body = await legal_page(pg, size, '1b', 'Terms of use')
            for words in ('Not medical advice', 'Free and Pro', '13 or older'):
                ok(words in body, f'{size} terms text lacks {words!r}')
            if shots and rep == 0:
                await pg.screenshot(path=os.path.join(shots, f'terms-{size}.png'))
            # switch to the other page, then Back still returns to Sign in
            ok(await tap(pg, '[data-testid="legal-other"]'), f'{size} no link to the other page on 1b')
            ok(await on(pg, '/privacy'), f'{size} other page link went to {await path(pg)}')
            await tap(pg, '[data-testid="legal-back"]')
            ok(await on(pg, '/sign-in'), f'{size} Back after switching went to {await path(pg)}')

            # 2 Create account step: the agreement note and links
            await tap(pg, '[data-testid="create-account"]')
            note = await el(pg, '[data-testid="legal-links-note"]')
            ok(note is not None and 'Terms of use' in (await note.inner_text()), f'{size} Create account has no terms note')
            if shots and rep == 0:
                await pg.screenshot(path=os.path.join(shots, f'create-account-{size}.png'), full_page=True)
            ok(await tap(pg, '[data-testid="legal-links-privacy"]'), f'{size} no Privacy link on Create account')
            ok(await on(pg, '/privacy'), f'{size} Create account privacy went to {await path(pg)}')
            await tap(pg, '[data-testid="legal-back"]')
            ok(await on(pg, '/sign-in'), f'{size} Back from privacy to Create account went to {await path(pg)}')

            # 3 Opened straight from the address, signed out: shown, not sent to Sign in; Back goes to Sign in
            await go(pg, '/terms?signedOut=1')
            ok(await on(pg, '/terms', 1500), f'{size} /terms signed out went to {await path(pg)}')
            await tap(pg, '[data-testid="legal-back"]')
            ok(await on(pg, '/sign-in'), f'{size} fresh /terms Back went to {await path(pg)}')
            # the guard still sends other screens to Sign in
            await go(pg, '/profile?signedOut=1')
            ok(await on(pg, '/sign-in'), f'{size} /profile signed out went to {await path(pg)}')

            # 4 Profile: the Privacy and terms card, Back returns to Profile with the frame
            await go(pg, '/profile')
            card = await el(pg, '[data-testid="screen-9"] [data-testid="card-legal"]')
            ok(card is not None, f'{size} no Privacy and terms card in Profile')
            if shots and rep == 0 and card:
                await card.scroll_into_view_if_needed()
                await pg.screenshot(path=os.path.join(shots, f'profile-card-{size}.png'))
            ok(await tap(pg, '[data-testid="profile-legal-privacy"]'), f'{size} no Privacy link in Profile')
            ok(await on(pg, '/privacy'), f'{size} Profile privacy went to {await path(pg)}')
            await tap(pg, '[data-testid="legal-back"]')
            ok(await on(pg, '/profile'), f'{size} Back from privacy went to {await path(pg)}')
            ok(await el(pg, '[data-testid="screen-9"]') is not None, f'{size} Profile not shown after Back')
            ok(await tap(pg, '[data-testid="profile-legal-terms"]'), f'{size} no Terms link in Profile')
            ok(await on(pg, '/terms'), f'{size} Profile terms went to {await path(pg)}')
            await tap(pg, '[data-testid="legal-back"]')
            ok(await on(pg, '/profile'), f'{size} Back from terms went to {await path(pg)}')
            # Profile's own back still works after the legal pages (the trail is kept)
            await pg.click('[data-testid="back-button"] >> visible=true')
            ok(await on(pg, '/'), f'{size} Profile back after the legal pages went to {await path(pg)}')
            # straight from the address, signed in: Back goes to Profile
            await go(pg, '/privacy')
            await tap(pg, '[data-testid="legal-back"]')
            ok(await on(pg, '/profile'), f'{size} fresh /privacy signed in Back went to {await path(pg)}')

        # 5 no sideways scroll, nothing sticking out
        for rw in (320, 360, 480, 600, 768, 1024, 1280, 1440):
            await pg.set_viewport_size({'width': rw, 'height': 800})
            for pth, root in (('/privacy', 'screen-1a'), ('/terms', 'screen-1b'), ('/sign-in?signedOut=1', 'screen-1')):
                await go(pg, pth)
                ok(not await pg.evaluate('document.documentElement.scrollWidth>innerWidth+1'), f'{size} at {rw} sideways scroll on {pth}')
                out = await pg.evaluate("""(r)=>{const root=[...document.querySelectorAll('[data-testid="'+r+'"]')].pop();if(!root)return -1;const R=root.getBoundingClientRect();return [...root.querySelectorAll('*')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.right>R.right+1}).length}""", root)
                ok(out == 0, f'{size} at {rw} {out} parts stick out on {pth}')
        await pg.set_viewport_size({'width': w, 'height': h})

        # 6 the account deletion web page, with scripts off (it must work without the app or JavaScript)
        ctx = await b.new_context(viewport={'width': w, 'height': h}, java_script_enabled=False)
        dp = await ctx.new_page()
        r = await dp.goto(BASE + '/delete-account.html')
        ok(r is not None and r.status == 200, f'{size} delete-account.html status {r.status if r else None}')
        text = await dp.inner_text('body')
        for words in ('DRAFT', 'Delete your [App name] account', 'Profile', 'Delete account', 'asks twice', '[contact email]', 'cancel', 'What is deleted', 'What may be kept'):
            ok(words in text, f'{size} deletion page lacks {words!r}')
        ok(not DASHES.search(text), f'{size} deletion page has an em or en dash or a section symbol')
        mail = await dp.query_selector('a[href^="mailto:"]')
        ok(mail is not None, f'{size} deletion page has no email link')
        ok(not await dp.evaluate('document.documentElement.scrollWidth>innerWidth+1'), f'{size} deletion page sideways scroll')
        await dp.set_viewport_size({'width': 320, 'height': 700})
        ok(not await dp.evaluate('document.documentElement.scrollWidth>innerWidth+1'), f'{size} deletion page sideways scroll at 320')
        await dp.set_viewport_size({'width': w, 'height': h})
        if shots:
            await dp.screenshot(path=os.path.join(shots, f'delete-account-page-{size}.png'), full_page=True)
        await ctx.close()

        ok(not errs, f'{size} errors: {errs[:3]}')
        await b.close()
    print(json.dumps({'size': size, 'reps': reps, 'checks': checks, 'fails': fails}, indent=1))
    return 0 if not fails else 1


if __name__ == '__main__':
    args = sys.argv[1:]
    shots = None
    if '--shots' in args:
        i = args.index('--shots')
        shots = args[i + 1]
        del args[i:i + 2]
        os.makedirs(shots, exist_ok=True)
    sys.exit(asyncio.run(run(args[0], int(args[1]) if len(args) > 1 else 1, shots)))
