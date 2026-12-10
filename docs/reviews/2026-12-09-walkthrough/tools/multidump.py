import sys, asyncio, json
sys.path.insert(0, '/home/claude/wt/walkthrough/tools')
from lib import *
async def main(spec, size):
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=['--no-sandbox'])
        w, h = SIZES[size]
        ctx = await b.new_context(viewport={'width': w, 'height': h}); pg = await ctx.new_page()
        for i, seq in enumerate(spec):
            print('=====', i, seq)
            for a in seq:
                try:
                    if a.startswith('goto:'):
                        await pg.goto(BASE + a[5:], wait_until='networkidle'); await pg.wait_for_timeout(1000); continue
                    if a.startswith('fill:'):
                        t, v = a[5:].split('=', 1); await pg.fill(f'[data-testid="{t}"] >> visible=true', v); continue
                    if a.startswith('scroll:'):
                        await pg.mouse.move(w//2, h//2); await pg.mouse.wheel(0, int(a[7:])); await pg.wait_for_timeout(500); continue
                    if a.startswith('text:'):
                        await pg.get_by_text(a[5:], exact=True).first.click()
                    else:
                        els = [e for e in await pg.query_selector_all(f'[data-testid="{a}"]') if await e.is_visible()]
                        if not els: print('MISSING', a); continue
                        await els[0].click()
                    await pg.wait_for_timeout(800)
                except Exception as ex: print('ERR', a, str(ex)[:100])
            print(await pg.evaluate('location.pathname+location.search'), await pg.evaluate(CUR_JS))
            for row in await pg.evaluate(DUMP_JS): print(row)
            await pg.screenshot(path=f'/tmp/walkdump-{i}.png')
        await b.close()
asyncio.run(main(json.load(open(sys.argv[1])), sys.argv[2]))
