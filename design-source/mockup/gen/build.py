import os, re, json, sys
sys.path.insert(0, os.path.dirname(__file__))
from base import A, SIZE, SUF
from screens import SCREENS
from playwright.sync_api import sync_playwright
ROOT = '/home/claude/mock'
OUT = f'{ROOT}/out/project'; PRE = f'{ROOT}/preview'
os.makedirs(OUT, exist_ok=True); os.makedirs(PRE, exist_ok=True)
FF = ''.join(f"@font-face{{font-family:'{fam}';font-weight:{w};src:url('file://{ROOT}/fonts/node_modules/@fontsource/{pkg}/files/{pkg}-latin-{w}-normal.woff2')}}"
             for fam, pkg, ws in [('Barlow', 'barlow', [400, 500, 600, 700]), ('Barlow Condensed', 'barlow-condensed', [600, 700])] for w in ws)
inv = {v: k for k, v in A.items()}
def preview(src):
    css = re.search(r'<style>(.*?)</style>', src, re.S).group(1)
    body = src.split('</helmet>')[1].split('</x-dc>')[0]
    body = body.replace('{{accent}}', '#FF7A1A').replace('{{onAccent}}', '#FFFFFF').replace('height: __H__px;', '')
    body = re.sub(r'/_blob/([0-9a-f]+)', lambda m: f'file://{ROOT}/assets/{inv[m.group(1)]}.jpg' if m.group(1) in inv else m.group(0), body)
    return f'<!doctype html><html><head><meta charset="utf-8"><style>{FF}{css}</style></head><body>{body}</body></html>'
res = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for size in ['phone', 'tablet', 'desktop']:
        pg = b.new_page(viewport={'width': SIZE[size], 'height': 800})
        for name, fn in SCREENS + [('HomeScroll', None)]:
            if fn is None:
                import base, screens
                base.FORCE_SCROLL = True; src = screens.home(size); base.FORCE_SCROLL = False
                src = src.replace('<title>Home', '<title>Home while scrolling')
            else:
                src = fn(size)
            assert '__H__' in src
            pg.set_viewport_size({'width': SIZE[size], 'height': 400})
            f = f'{PRE}/{name}{SUF[size]}.html'; open(f, 'w').write(preview(src))
            pg.goto('file://' + f); pg.wait_for_load_state('networkidle'); pg.evaluate('document.fonts.ready')
            h = pg.evaluate("Math.ceil(document.querySelector('.r').getBoundingClientRect().height)")
            ov = pg.evaluate("""(() => {const r=document.querySelector('.r'); const W=r.clientWidth; const bad=[];
              r.querySelectorAll('*').forEach(e=>{const b=e.getBoundingClientRect(); if(b.width>0 && (b.right>W+1||b.left<-1) && !e.closest('[style*="overflow-x"]') && getComputedStyle(e).position!=='absolute') bad.push(e.tagName+'.'+e.className+':'+Math.round(b.right))}); return bad.slice(0,5)})()""")
            clipped = pg.evaluate("""[...document.querySelectorAll('.r .btn,.r .chip,.r .tag,.r .seg button,.r .seg a,.r .tab,.r .nav,.r .kpi .n,.r h1,.r h2')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+2).map(e=>e.className+':'+e.textContent.trim().slice(0,30))""")
            if clipped: print('   CLIPPED', size, name, clipped)
            pg.set_viewport_size({'width': SIZE[size], 'height': h}); h2 = pg.evaluate("Math.ceil(document.querySelector('.r').getBoundingClientRect().height)"); assert h2 == h, (h, h2)
            if fn is None: pg.evaluate("document.querySelector('.r > div').scrollTop = 520")
            pg.screenshot(path=f'{PRE}/{name}{SUF[size]}.png', full_page=True)
            open(f'{OUT}/{name}{SUF[size]}.dc.html', 'w').write(src.replace('__H__', str(h)))
            res[f'{name}{SUF[size]}.dc.html'] = h
            print(size, name, h, ov)
    pg = b.new_page(viewport={'width': 390, 'height': 300})
    import screens
    for v in 'ABC':
        src = screens.sets_option(v); name = 'SetsOption' + v
        f = f'{PRE}/{name}.html'; open(f, 'w').write(preview(src)); pg.set_viewport_size({'width': 390, 'height': 300}); pg.goto('file://' + f); pg.wait_for_load_state('networkidle')
        h = pg.evaluate("Math.ceil(document.querySelector('.r').getBoundingClientRect().height)")
        ov = pg.evaluate("[...document.querySelectorAll('.r *')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.right>391}).map(e=>e.tagName+'.'+e.className).slice(0,4)")
        pg.set_viewport_size({'width': 390, 'height': h}); pg.screenshot(path=f'{PRE}/{name}.png', full_page=True)
        open(f'{OUT}/{name}.dc.html', 'w').write(src.replace('__H__', str(h))); res[f'{name}.dc.html'] = h; print('option', v, h, ov)
    b.close()
json.dump(res, open(f'{ROOT}/heights.json', 'w'))
