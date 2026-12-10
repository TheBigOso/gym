"""Checks the real Pro purchase flow (GYM-42.7, GYM-114, GYM-115, GYM-116, GYM-117, GYM-199) in a real browser, with
the test build's fake store (src/plan/purchases-test.ts) behind the real flow and plan rules: buy, cancel, pending,
every store failure, "We are checking your purchase" and Check again, restore (found, none, offline, another
account, checking), the failed payment card on Go Pro, Home and Profile, Manage subscription notes and links,
Keep Pro and Switch plan on the web, and a cancelled Pro's end line shown the whole time. Layout at each state.

Build a TEST build with the server switch off and serve it first:
    EXPO_PUBLIC_TEST_BUILD=1 npx expo export -p web --clear && node node_modules/expo/bin/cli serve --port 8830
Then run, once per size, with how many times to repeat:
    GYM_BASE=http://localhost:8830 python3 scripts/check-purchases.py phone 1
Prints the number of checks and every failure. Screenshots go to /tmp/purchases-<size>-<state>.png.
"""
import os, asyncio, sys, json, re
from playwright.async_api import async_playwright

BASE = os.environ.get('GYM_BASE', 'http://localhost:8830')
SIZES = {'phone': (390, 844), 'tablet': (1024, 768), 'desktop': (1440, 900)}
G = 'screen-2a'; H = 'screen-3'; P = 'screen-9'
fails = []; checks = 0


def ok(c, msg):
    global checks; checks += 1
    if not c: fails.append(msg)


def S(root, tid): return f'[data-testid="{root}"] [data-testid="{tid}"]'


async def vis(pg, sel, wait=0):
    waited = 0
    while True:
        for e in await pg.query_selector_all(sel):
            if await e.is_visible(): return True
        if waited >= wait: return False
        await pg.wait_for_timeout(120); waited += 120


async def click(pg, sel):
    if not await vis(pg, sel, 3000): return False
    for e in reversed(await pg.query_selector_all(sel)):
        if await e.is_visible():
            await e.scroll_into_view_if_needed(); await e.click(); await pg.wait_for_timeout(250); return True
    return False


async def text(pg, sel, wait=0):
    await vis(pg, sel, wait)
    for e in reversed(await pg.query_selector_all(sel)):
        if await e.is_visible(): return (await e.inner_text()).strip()
    return None


async def path(pg): return await pg.evaluate('location.pathname')


async def on(pg, p, wait=4000):
    waited = 0
    while await path(pg) != p:
        if waited >= wait: return False
        await pg.wait_for_timeout(120); waited += 120
    return True


async def go(pg, p, q=''):
    await pg.goto(BASE + p + q, wait_until='networkidle'); await pg.wait_for_timeout(600)


async def layout(pg, root, size, what):
    ok(await pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), f'{size} {what}: sideways scroll')
    cut = await pg.evaluate("""(r)=>[...document.querySelectorAll('[data-testid="'+r+'"] div, [data-testid="'+r+'"] span')].filter(e=>e.children.length===0&&e.textContent.trim()&&e.clientWidth>0&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent.trim())""", root)
    ok(not cut, f'{size} {what}: text cut off {cut[:3]}')
    small = await pg.evaluate("""(r)=>[...document.querySelectorAll('[data-testid="'+r+'"] [role="button"]')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&(b.height<43.5||b.width<43.5)}).map(e=>e.getAttribute('aria-label'))""", root)
    ok(not small, f'{size} {what}: touch targets under 44 px {small}')
    unnamed = await pg.evaluate("""(r)=>[...document.querySelectorAll('[data-testid="'+r+'"] [role="button"]')].filter(e=>!(e.getAttribute('aria-label')||'').trim()).length""", root)
    ok(unnamed == 0, f'{size} {what}: {unnamed} buttons without a name')
    body = await pg.inner_text(f'[data-testid="{root}"]')
    for bad in ('\u00a7', '\u2014', '\u2013'):
        ok(bad not in body, f'{size} {what}: forbidden character {bad!r}')


async def message(pg, wait=2500):
    return await text(pg, S(G, 'go-pro-message'), wait) or ''


async def buy(pg, q, kind='monthly'):
    await go(pg, '/go-pro', q)
    await click(pg, S(G, f'plan-{kind}'))
    await click(pg, S(G, 'go-pro-buy'))


async def run(size, reps):
    w, h = SIZES[size]
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': w, 'height': h})
        # The store pages are never really loaded: a popup that asks for one gets a stub, so its address is checked.
        await ctx.route(re.compile(r'^https://(play\.google\.com|apps\.apple\.com)/'), lambda r: r.fulfill(status=200, content_type='text/html', body='store page stub'))
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.on('console', lambda m: m.type == 'error' and 'net::' not in m.text and errs.append(m.text[:200]))
        for rep in range(reps):
            shot = rep == 0
            # ---------- buy: the store says yes and the server confirms ----------
            await go(pg, '/go-pro', '?buy=ok')
            await click(pg, S(G, 'plan-yearly'))
            el = await pg.query_selector(S(G, 'go-pro-buy')); await el.scroll_into_view_if_needed()
            await el.click(); await pg.wait_for_timeout(120)
            ok(await text(pg, S(G, 'go-pro-buy')) == 'Checking with the store', f'{size} buy not busy: {await text(pg, S(G, "go-pro-buy"))!r}')
            await el.click(force=True)  # a second tap while busy does nothing
            ok(await on(pg, '/', 5000), f'{size} buy ok went to {await path(pg)}')
            if size != 'desktop': await click(pg, '[data-testid="menu-button"]')
            ok(await text(pg, '[data-testid="line-plan"]', 2000) == 'Pro, yearly', f'{size} plan line after buying {await text(pg, "[data-testid=line-plan]")!r}')
            await click(pg, '[data-testid="line-plan"]')
            ok(await on(pg, '/go-pro') and await vis(pg, S(G, 'pro-view'), 2000), f'{size} no Pro view after buying')
            ok('Yearly' in (await text(pg, S(G, 'pro-view-plan')) or ''), f'{size} Pro view plan after buying')
            ok(re.fullmatch(r'Renews on \d{1,2} [A-Z][a-z]+ \d{4}', await text(pg, S(G, 'pro-view-renews')) or '') is not None, f'{size} renews line after buying')
            for t in ('go-pro-buy', 'restore-purchases', 'plan-choice'):
                ok(await pg.query_selector(S(G, t)) is None, f'{size} Pro after buying sees {t}')

            # ---------- buy cancelled in the store: nothing changes, nothing said ----------
            await buy(pg, '?buy=cancel'); await pg.wait_for_timeout(1000)
            ok(await path(pg) == '/go-pro' and await pg.query_selector(S(G, 'go-pro-message')) is None, f'{size} cancel left the page or said something')
            ok(await text(pg, S(G, 'go-pro-buy')) == 'Go Pro with this plan', f'{size} buy label after cancel')

            # ---------- pending and every store failure ----------
            for mode, want in (('pending', 'waiting for approval'), ('offline', 'No connection'), ('store', 'not answering'),
                               ('not-allowed', 'turned off on this device'), ('owned', 'Restore purchases'),
                               ('not-found', 'not available in the store'), ('unknown', 'did not go through')):
                await buy(pg, f'?buy={mode}')
                m = await message(pg)
                ok(want in m, f'{size} buy {mode} message {m!r}')
                ok(mode == 'owned' or 'Nothing was charged' in m or mode == 'pending', f'{size} buy {mode} does not say nothing was charged: {m!r}')
                ok(await path(pg) == '/go-pro' and await pg.query_selector(S(G, 'pro-view')) is None, f'{size} buy {mode} made the account Pro')
                if mode == 'offline':
                    await layout(pg, G, size, 'buy offline')
                    if shot: await pg.screenshot(path=f'/tmp/purchases-{size}-offline.png', full_page=True)

            # ---------- the server has not confirmed yet: checking, then Check again ----------
            await buy(pg, '?buy=checking')
            m = await message(pg)
            ok('checking your purchase' in m, f'{size} checking message {m!r}')
            ok(await vis(pg, S(G, 'go-pro-check-again'), 1500), f'{size} no Check again')
            ok(await pg.query_selector(S(G, 'pro-view')) is None, f'{size} checking showed Pro on the receipt alone')
            await layout(pg, G, size, 'checking')
            if shot:
                await (await pg.query_selector(S(G, 'go-pro-check-again'))).scroll_into_view_if_needed()
                await pg.screenshot(path=f'/tmp/purchases-{size}-checking.png')
            await click(pg, S(G, 'go-pro-check-again'))
            ok(await on(pg, '/', 5000), f'{size} Check again did not turn Pro on: {await path(pg)}')

            # ---------- restore ----------
            await go(pg, '/go-pro', '?restore=found')
            el = await pg.query_selector(S(G, 'restore-purchases')); await el.scroll_into_view_if_needed()
            await el.click(); await pg.wait_for_timeout(100)
            ok(await text(pg, S(G, 'restore-purchases')) == 'Looking for a purchase', f'{size} restore not busy')
            await el.click(force=True)
            ok(await vis(pg, S(G, 'pro-view'), 4000), f'{size} restore found: no Pro view')
            ok('Pro was restored' in await message(pg), f'{size} restore found message {await message(pg)!r}')
            if shot: await pg.screenshot(path=f'/tmp/purchases-{size}-restored.png')
            await layout(pg, G, size, 'restored')
            for mode, want in (('none', 'No purchase was found'), ('offline', 'No connection, so the store could not be asked'), ('other-account', 'another gymbro account')):
                await go(pg, '/go-pro', f'?restore={mode}')
                await click(pg, S(G, 'restore-purchases'))
                m = await message(pg, 3000)
                ok(want in m, f'{size} restore {mode} message {m!r}')
                ok(await pg.query_selector(S(G, 'pro-view')) is None, f'{size} restore {mode} made the account Pro')
                ok(await text(pg, S(G, 'restore-purchases')) == 'Restore purchases', f'{size} restore {mode} can be tried again')
            await go(pg, '/go-pro', '?restore=checking')
            await click(pg, S(G, 'restore-purchases'))
            ok('checking your purchase' in await message(pg, 3000), f'{size} restore checking message')
            await click(pg, S(G, 'go-pro-check-again'))
            ok(await on(pg, '/', 5000), f'{size} restore Check again went to {await path(pg)}')

            # ---------- failed renewal payment (GYM-117) ----------
            for store, label, note, link in (('play_store', 'Fix payment in Google Play', 'Google Play', True), ('app_store', 'Fix payment in the App Store', 'Settings, your name, Subscriptions', False)):
                await go(pg, '/go-pro', f'?paymentProblem=1&store={store}')
                ok(await text(pg, S(G, 'payment-problem-title'), 2000) == 'Your payment did not go through', f'{size} {store} payment problem title')
                ok(await text(pg, S(G, 'payment-problem-fix')) == label, f'{size} {store} fix label {await text(pg, S(G, "payment-problem-fix"))!r}')
                ok('Nothing was deleted' in (await text(pg, S(G, 'payment-problem')) or ''), f'{size} {store} payment problem body')
                await click(pg, S(G, 'payment-problem-fix'))
                ok(note in (await text(pg, S(G, 'payment-problem-note'), 1500) or ''), f'{size} {store} fix note {await text(pg, S(G, "payment-problem-note"))!r}')
                ok(await vis(pg, S(G, 'payment-problem-note-link')) == link, f'{size} {store} Google Play link shown: {not link}')
                await layout(pg, G, size, f'payment problem {store}')
                if shot and store == 'play_store': await pg.screenshot(path=f'/tmp/purchases-{size}-payment-problem.png')
            await go(pg, '/go-pro', '?store=play_store')
            ok(await pg.query_selector(S(G, 'payment-problem')) is None, f'{size} payment card without a problem')
            await go(pg, '/', '?paymentProblem=1&store=play_store')
            ok(await vis(pg, S(H, 'home-payment-problem'), 3000), f'{size} no payment card on Home')
            await go(pg, '/profile', '?paymentProblem=1&store=app_store')
            ok(await vis(pg, S(P, 'profile-payment-problem'), 3000), f'{size} no payment card on Profile')
            ok(await pg.query_selector(S(P, 'manage-subscription')) is None, f'{size} Free with a payment problem sees Manage subscription')

            # ---------- cancelled Pro: the end line the whole time on Go Pro and Profile, Home only in 14 days ----------
            await go(pg, '/go-pro', '?plan=pro&endsIn=30')
            ends = await text(pg, S(G, 'pro-view-ends'), 2000) or ''
            ok(re.fullmatch(r'Pro ends on \d{1,2} [A-Z][a-z]+\. 30 days left\.', ends) is not None, f'{size} 30 days ends line {ends!r}')
            ok(await pg.query_selector(S(G, 'pro-view-renews')) is None, f'{size} cancelled Pro shows a renewal date')
            ok(await pg.query_selector(S(G, 'go-pro-buy')) is None, f'{size} cancelled Pro sees a buy button')
            if shot: await pg.screenshot(path=f'/tmp/purchases-{size}-ends-30.png')
            await go(pg, '/', '?plan=pro&endsIn=30')
            ok(not await vis(pg, S(H, 'pro-ends-card'), 1200), f'{size} Home card shown 30 days out')
            await go(pg, '/profile', '?plan=pro&endsIn=30')
            ok((await text(pg, S(P, 'pro-ending'), 2000) or '').endswith('30 days left.'), f'{size} Profile 30 days line {await text(pg, S(P, "pro-ending"))!r}')
            await go(pg, '/go-pro', '?plan=pro&endsIn=0')
            ok(await text(pg, S(G, 'pro-view-ends'), 2000) == 'Pro ends today', f'{size} ends today line')

            # ---------- Manage subscription (Profile, web) ----------
            for store, want, link in ((None, 'Billing is not connected yet', False), ('app_store', 'Settings, your name, Subscriptions', False),
                                      ('play_store', 'Payments and subscriptions', True), ('web', 'web billing page is not ready', False)):
                q = '?plan=pro' + (f'&store={store}' if store else '')
                await go(pg, '/profile', q)
                await click(pg, S(P, 'manage-subscription'))
                n = await text(pg, S(P, 'billing-note'), 1500) or ''
                ok(want in n, f'{size} manage {store} note {n!r}')
                ok(await vis(pg, S(P, 'billing-note-link')) == link, f'{size} manage {store} link shown: {not link}')
                ok(await path(pg) == '/profile', f'{size} manage {store} left Profile')
                if store == 'play_store':
                    await layout(pg, P, size, 'manage play')
                    try:
                        async with ctx.expect_page(timeout=4000) as popup:
                            await click(pg, S(P, 'billing-note-link'))
                        page = await popup.value
                        ok(page.url.startswith('https://play.google.com/store/account/subscriptions'), f'{size} Play link opened {page.url}')
                        await page.close()
                    except Exception as e:  # noqa: BLE001
                        ok(False, f'{size} Play link opened no page: {str(e)[:120]}')
                    if shot:
                        await (await pg.query_selector(S(P, 'billing-note'))).scroll_into_view_if_needed()
                        await pg.screenshot(path=f'/tmp/purchases-{size}-manage.png')

            # ---------- web: Keep Pro and Switch plan keep the existing note ----------
            await go(pg, '/', '?proEnds=9&store=play_store')
            await click(pg, S(H, 'keep-pro'))
            ok('Billing is not connected' in (await text(pg, S(H, 'keep-pro-note'), 1500) or ''), f'{size} Keep Pro note on the web')
            ok(await pg.query_selector(S(H, 'keep-pro-note-link')) is None, f'{size} Keep Pro offers a link on the web')
            await go(pg, '/go-pro', '?plan=pro&store=app_store')
            await click(pg, S(G, 'pro-view-switch'))
            ok('Billing is not connected' in (await text(pg, S(G, 'pro-view-switch-note'), 1500) or ''), f'{size} Switch note on the web')
        ok(not errs, f'{size} console errors {errs[:3]}')
        await b.close()


async def main():
    size = sys.argv[1]; reps = int(sys.argv[2]) if len(sys.argv) > 2 else 1
    await run(size, reps)
    print(json.dumps({'size': size, 'reps': reps, 'checks': checks, 'failed': len(fails), 'fails': fails}, indent=1))
    sys.exit(1 if fails else 0)

asyncio.run(main())
