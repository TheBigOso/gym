"""Checks the suggested weight on each set (GYM-282, #972) in a real browser, `times` times at each size.

Ryan, 2026-12-11: "Can we put like a suggested weight and a suggested reps. We have reps of 10, but let's do weight."
Each set shows "Suggested" with a weight beside the reps. The weight is the person's own last-time weight for that
exercise (the same number the "Last time" line shows). With no last time the weight is a dash, never a made-up
number. Changing a set's weight does not change the suggestion.

Build a TEST build and serve it first (the App proof workflow does this and sets GYM_BASE):
    EXPO_PUBLIC_TEST_BUILD=1 npx expo export -p web && node node_modules/expo/bin/cli serve --port 8104
    GYM_BASE=http://localhost:8104 python3 scripts/check-suggested-weight.py 10
"""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright

BASE = os.environ.get('GYM_BASE', 'http://localhost:8104')
SIZES = {'narrow': (320, 700), 'phone': (390, 844), 'tablet': (1024, 768), 'desktop': (1440, 900)}
# Barbell bench press has a last time in the test history; close-grip dumbbell press has none.
WITH = '/workout?exercises=barbell-bench-press&noAds=1'
WITHOUT = '/workout?exercises=close-grip-dumbbell-press&noAds=1'
NO_HISTORY = '/workout?exercises=barbell-bench-press&noAds=1&history=0'
ROOT = '[data-testid="screen-5"]'
fails = []; checks = 0

def ok(c, msg):
    global checks; checks += 1
    if not c: fails.append(msg)

READ = """() => {
  const root = document.querySelector('[data-testid="screen-5"]');
  const rows = [...root.querySelectorAll('[data-testid^="set-row-"]')].filter(e => /^set-row-\\d+$/.test(e.dataset.testid));
  return rows.map((row, i) => {
    const n = i + 1;
    const q = (t) => root.querySelector(`[data-testid="${t}-${n}"]`);
    const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return {l: r.left, r: r.right, t: r.top, w: r.width}; };
    const rb = box(row);
    return {
      weight: q('set-suggested-weight')?.innerText ?? null, reps: q('set-suggested-reps')?.innerText ?? null,
      numbers: q('set-numbers')?.innerText ?? null, last: row.innerText.match(/Last time: ([^\\n]+)/)?.[1] ?? null,
      notBefore: row.innerText.includes('Not done before'),
      wb: box(q('set-suggested-weight')), rb: box(q('set-suggested-reps')), row: rb,
    };
  });
}"""

async def load(pg, path):
    await pg.goto(BASE + path, wait_until='networkidle'); await pg.wait_for_timeout(700)
    return await pg.evaluate(READ)

def layout(tag, rows):
    for i, r in enumerate(rows, 1):
        if not (r['wb'] and r['rb']): ok(False, f'{tag}: set {i} has no suggested weight or reps'); continue
        ok(abs(r['wb']['t'] - r['rb']['t']) < 3 and r['wb']['r'] <= r['rb']['l'], f'{tag}: set {i} weight not beside reps {r["wb"]} {r["rb"]}')
        ok(r['wb']['l'] >= r['row']['l'] - 0.5 and r['rb']['r'] <= r['row']['r'] + 0.5, f'{tag}: set {i} suggestion cut off')

async def one(pg, size, run):
    tag = f'{size} run {run}'
    # With history: the suggested weight is last time's weight; reps match the set's planned reps.
    rows = await load(pg, WITH)
    ok(len(rows) > 0, f'{tag}: no sets'); layout(tag + ' with history', rows)
    for i, r in enumerate(rows, 1):
        last_weight = (r['last'] or '').split(' × ')[0]
        ok(r['last'] is not None and r['weight'] == last_weight, f'{tag}: set {i} suggested {r["weight"]!r} vs last time {r["last"]!r}')
        ok(r['weight'] != '–', f'{tag}: set {i} shows a dash with history')
        planned = (r['numbers'] or '').split(' × ')[-1]
        ok(r['reps'] in (f'{planned} reps', f'{planned} rep'), f'{tag}: set {i} suggested reps {r["reps"]!r} vs planned {planned!r}')
    # Changing the weight leaves the suggestion as it was.
    before = rows[0]['weight']
    e = await pg.query_selector(f'{ROOT} [data-testid="set-1"]'); await e.scroll_into_view_if_needed(); await e.click(); await pg.wait_for_timeout(250)
    more = await pg.query_selector(f'{ROOT} [data-testid="set-weight-more-1"]'); await more.click(); await pg.wait_for_timeout(250)
    after = await pg.evaluate(READ)
    ok(after[0]['weight'] == before and after[0]['numbers'] != rows[0]['numbers'], f'{tag}: suggestion moved with the typed weight ({before!r} -> {after[0]["weight"]!r})')
    # No history: a dash, never a number.
    for path, what in ((WITHOUT, 'never done'), (NO_HISTORY, 'history cleared')):
        rows = await load(pg, path)
        ok(len(rows) > 0, f'{tag} {what}: no sets'); layout(f'{tag} {what}', rows)
        for i, r in enumerate(rows, 1):
            ok(r['weight'] == '–', f'{tag} {what}: set {i} suggested weight {r["weight"]!r}, wanted a dash')
            ok(r['reps'] is not None and re.match(r'^\d[\d,.]* reps?$', r['reps']), f'{tag} {what}: set {i} reps {r["reps"]!r}')
            ok(r['notBefore'], f'{tag} {what}: set {i} lacks "Not done before"')
    ok(await pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'), f'{tag}: page scrolls sideways')

async def main():
    times = int(sys.argv[1]) if len(sys.argv) > 1 else 10
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'])
        for size, (w, h) in SIZES.items():
            ctx = await b.new_context(viewport={'width': w, 'height': h})
            pg = await ctx.new_page()
            for run in range(1, times + 1):
                try:
                    await one(pg, size, run)
                except Exception as err:  # noqa: BLE001
                    ok(False, f'{size} run {run}: {err}')
            await ctx.close()
        await b.close()
    print(json.dumps({'checks': checks, 'runs': times, 'failed': len(fails)}))
    for f in fails[:40]:
        print('FAIL:', f)
    sys.exit(1 if fails else 0)

asyncio.run(main())
