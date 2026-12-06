# usage: python3 render_one.py <gen_dir> <ScreenName> <outdir>   (renders phone, tablet, desktop previews of one screen from a private copy of the generator)
import os, re, sys, importlib
gen, name, out = sys.argv[1], sys.argv[2], sys.argv[3]
sys.path.insert(0, gen)
import base, screens
from base import A, SIZE, SUF
from playwright.sync_api import sync_playwright
ROOT = '/home/claude/mock'
os.makedirs(out, exist_ok=True)
FF = ''.join(f"@font-face{{font-family:'{fam}';font-weight:{w};src:url('file://{ROOT}/fonts/node_modules/@fontsource/{pkg}/files/{pkg}-latin-{w}-normal.woff2')}}"
             for fam, pkg, ws in [('Barlow', 'barlow', [400, 500, 600, 700]), ('Barlow Condensed', 'barlow-condensed', [600, 700])] for w in ws)
inv = {v: k for k, v in A.items()}
def preview(src):
    css = re.search(r'<style>(.*?)</style>', src, re.S).group(1)
    body = src.split('</helmet>')[1].split('</x-dc>')[0]
    body = body.replace('{{accent}}', '#FF7A1A').replace('{{onAccent}}', '#FFFFFF').replace('height: __H__px;', '')
    body = re.sub(r'/_blob/([0-9a-f]+)', lambda m: f'file://{ROOT}/assets/{inv[m.group(1)]}.jpg' if m.group(1) in inv else m.group(0), body)
    return f'<!doctype html><html><head><meta charset="utf-8"><style>{FF}{css}</style></head><body>{body}</body></html>'
fn = dict(screens.SCREENS)[name]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for size in ['phone', 'tablet', 'desktop']:
        pg = b.new_page(viewport={'width': SIZE[size], 'height': 400})
        src = fn(size); assert '__H__' in src
        f = f'{out}/{name}{SUF[size]}.html'; open(f, 'w').write(preview(src))
        pg.goto('file://' + f); pg.wait_for_load_state('networkidle'); pg.evaluate('document.fonts.ready')
        h = pg.evaluate("Math.ceil(document.querySelector('.r').getBoundingClientRect().height)")
        ov = pg.evaluate("""(() => {const r=document.querySelector('.r'); const W=r.clientWidth; const bad=[];
          r.querySelectorAll('*').forEach(e=>{const b=e.getBoundingClientRect(); if(b.width>0 && (b.right>W+1||b.left<-1) && !e.closest('[style*="overflow-x"]') && getComputedStyle(e).position!=='absolute') bad.push(e.tagName+'.'+e.className+':'+Math.round(b.right))}); return bad.slice(0,5)})()""")
        clipped = pg.evaluate("""[...document.querySelectorAll('.r .btn,.r .chip,.r .tag,.r .seg button,.r .seg a,.r .tab,.r .nav,.r .kpi .n,.r h1,.r h2')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+2).map(e=>e.className+':'+e.textContent.trim().slice(0,30))""")
        pg.set_viewport_size({'width': SIZE[size], 'height': h})
        pg.screenshot(path=f'{out}/{name}{SUF[size]}.png', full_page=True)
        print(size, name, 'height', h, 'overflow', ov, 'clipped', clipped)
    b.close()
