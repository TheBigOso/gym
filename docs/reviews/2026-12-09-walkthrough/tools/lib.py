"""Walkthrough helpers: a Page wrapper that taps, screenshots and logs every step."""
import os, re, json, asyncio
from playwright.async_api import async_playwright
BASE = os.environ.get('GYM_BASE', 'http://localhost:8900')
SIZES = {'phone': (390, 844), 'tablet': (820, 1180), 'desktop': (1440, 900)}
OUT = '/home/claude/wt/walkthrough'

VIS_JS = """(t)=>[...document.querySelectorAll('[data-testid="'+t+'"]')].some(e=>{const r=e.getBoundingClientRect();if(r.width<=0||r.height<=0)return false;let n=e;while(n){const s=getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden')return false;n=n.parentElement}return true})"""
CUR_JS = """()=>[...document.querySelectorAll('[data-testid^="screen-"]')].filter(e=>{const r=e.getBoundingClientRect();if(r.width<=0||r.height<=0)return false;const x=Math.min(innerWidth-2,Math.max(1,r.left+r.width/2)),y=Math.min(innerHeight-2,Math.max(1,r.top+Math.min(r.height,innerHeight)/2));const t=document.elementFromPoint(x,y);return t&&(e.contains(t))}).map(e=>e.dataset.testid.slice(7))"""
DUMP_JS = """()=>{const out=[];for(const e of document.querySelectorAll('[data-testid],[role=button],button,a,input,[role=tab],[role=link],[role=switch],[role=checkbox]')){const r=e.getBoundingClientRect();if(r.width<=0||r.height<=0||r.bottom<0||r.top>innerHeight*3)continue;let n=e,hid=false;while(n){const s=getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden'){hid=true;break}n=n.parentElement}if(hid)continue;const t=document.elementFromPoint(Math.min(innerWidth-1,Math.max(0,r.left+r.width/2)),Math.min(innerHeight-1,Math.max(0,r.top+r.height/2)));out.push([e.dataset.testid||'',e.getAttribute('role')||e.tagName.toLowerCase(),(e.getAttribute('aria-label')||e.innerText||'').replace(/\\s+/g,' ').slice(0,60),Math.round(r.top),(t&&(e.contains(t)||t.contains(e)))?'top':''])}return out}"""

class Walk:
    def __init__(self, journey, size, pg):
        self.journey, self.size, self.pg = journey, size, pg
        self.dir = f'{OUT}/{journey}/{size}'
        os.makedirs(self.dir, exist_ok=True)
        self.n = 0; self.taps = 0; self.lines = []; self.notes = []; self.errs = []
        self.phase_taps = {}
    async def screens(self):
        try: return await self.pg.evaluate(CUR_JS)
        except Exception: return []
    async def vis(self, tid):
        return await self.pg.evaluate(VIS_JS, tid)
    async def shot(self, step, full=False):
        self.n += 1
        name = f'{self.n:02d}-{re.sub(r"[^a-z0-9]+","-",step.lower()).strip("-")}.png'
        await self.pg.screenshot(path=f'{self.dir}/{name}', full_page=full)
        return name
    async def where(self):
        p = await self.pg.evaluate('location.pathname+location.search')
        return f'{p} (screen {",".join(await self.screens()) or "?"})'
    async def goto(self, path, step):
        await self.pg.goto(BASE + path, wait_until='networkidle'); await self.pg.wait_for_timeout(1000)
        name = await self.shot(step)
        self.lines.append(f'| {self.n:02d} | open address {path} | {await self.where()} | - | {name} |')
    async def find(self, tid=None, text=None, role=None, timeout=4000, prefix=None, index=0, exclude=()):
        """A visible match, preferring one inside the screen on top (Home stays mounted underneath)."""
        waited = 0
        while True:
            if prefix:
                els = await self.pg.query_selector_all(f'[data-testid^="{prefix}"]')
                keep = []
                for e in els:
                    t = await e.get_attribute('data-testid')
                    if t in exclude or any(t.startswith(x) for x in exclude if x.endswith('*') and False): continue
                    keep.append(e)
                els = keep
            elif tid:
                els = await self.pg.query_selector_all(f'[data-testid="{tid}"]')
            elif role:
                els = await self.pg.get_by_role(role, name=text).element_handles()
            else:
                els = await self.pg.get_by_text(text, exact=True).element_handles()
            top = await self.screens()
            good, rest = [], []
            for e in els:
                if not await e.is_visible(): continue
                inside = await e.evaluate("""(n,top)=>{const r=n.closest('[data-testid^="screen-"]');if(!r)return 'frame';return top.includes(r.dataset.testid.slice(7))?'top':'under'}""", top)
                if inside in ('top', 'frame'): good.append(e)
                else: rest.append(e)
            pool = good or ([] if top else rest)
            if len(pool) > index: return pool[index]
            if waited >= timeout:
                return rest[index] if len(rest) > index else None
            await self.pg.wait_for_timeout(200); waited += 200
    async def tap(self, step, tid=None, text=None, role=None, count=True, note='', wait=700, optional=False, prefix=None, index=0, exclude=()):
        e = await self.find(tid, text, role, prefix=prefix, index=index, exclude=exclude)
        what = tid or (f'first {prefix}* #{index+1}' if prefix else f'{role or "text"} "{text}"')
        if e and prefix: what = await e.get_attribute('data-testid')
        if not e and optional:
            return False
        if not e:
            name = await self.shot(step + ' missing')
            msg = f'DEAD END: could not find {what} on {await self.where()}'
            self.lines.append(f'| {self.n:02d} | {step}: {what} | {msg} | - | {name} |')
            if not optional: self.notes.append(f'Step {self.n:02d} {step}: {msg}')
            return False
        try:
            await e.scroll_into_view_if_needed(timeout=2000)
            await e.click(timeout=4000)
        except Exception as ex:
            try:
                await e.evaluate('n=>n.click()')
                note = (note + ' ' if note else '') + '(normal click blocked, used a script click)'
            except Exception:
                name = await self.shot(step + ' blocked')
                self.lines.append(f'| {self.n:02d} | {step}: {what} | BLOCKED: {str(ex)[:80]} | - | {name} |')
                self.notes.append(f'Step {self.n:02d} {step}: tap on {what} was blocked')
                return False
        if count: self.taps += 1
        await self.pg.wait_for_timeout(wait)
        name = await self.shot(step)
        self.lines.append(f'| {self.n:02d} | {step}: tapped {what} | {await self.where()} | {self.taps if count else "-"} | {name}{" | "+note if note else ""} |')
        return True
    async def type(self, step, tid, value):
        e = await self.find(tid)
        if not e:
            self.notes.append(f'{step}: no input {tid}'); return False
        await e.fill(value); self.taps += 1
        await self.pg.wait_for_timeout(700)
        name = await self.shot(step)
        self.lines.append(f'| {self.n:02d} | {step}: typed "{value}" in {tid} | {await self.where()} | {self.taps} | {name} |')
        return True
    async def scroll(self, step, dy=600, tid=None):
        if tid:
            e = await self.find(tid)
            if e: await e.scroll_into_view_if_needed()
        else:
            await self.pg.mouse.move(SIZES[self.size][0]//2, SIZES[self.size][1]//2)
            await self.pg.mouse.wheel(0, dy)
        await self.pg.wait_for_timeout(600)
        name = await self.shot(step)
        self.lines.append(f'| {self.n:02d} | {step}: scrolled | {await self.where()} | - | {name} |')
    async def look(self, step, full=False):
        name = await self.shot(step, full)
        self.lines.append(f'| {self.n:02d} | {step} | {await self.where()} | - | {name} |')
    def note(self, text):
        self.notes.append(text)
    def mark(self, label):
        self.phase_taps[label] = self.taps
    def write(self, title):
        with open(f'{self.dir}/log.md', 'w') as f:
            f.write(f'# {title} ({self.size}, {SIZES[self.size][0]}x{SIZES[self.size][1]})\n\n')
            f.write(f'Total taps: {self.taps}\n\n')
            if self.phase_taps:
                f.write('Taps to reach each point: ' + ', '.join(f'{k} {v}' for k, v in self.phase_taps.items()) + '\n\n')
            f.write('| # | What I did | Where it went | Taps so far | Screenshot |\n|---|---|---|---|---|\n')
            f.write('\n'.join(self.lines) + '\n\n')
            f.write('## Dead ends and confusing moments\n\n')
            f.write(('\n'.join(f'- {x}' for x in self.notes) if self.notes else '- None seen.') + '\n')
            if self.errs:
                f.write('\n## Browser errors\n\n' + '\n'.join(f'- {x}' for x in sorted(set(self.errs))[:15]) + '\n')
        return {'journey': self.journey, 'size': self.size, 'taps': self.taps, 'notes': len(self.notes), 'phases': self.phase_taps}

async def run_journey(journey, title, fn, sizes):
    res = []
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=['--no-sandbox'])
        for size in sizes:
            w, h = SIZES[size]
            ctx = await b.new_context(viewport={'width': w, 'height': h})
            pg = await ctx.new_page()
            wk = Walk(journey, size, pg)
            pg.on('pageerror', lambda e, wk=wk: wk.errs.append(str(e)[:160]))
            try:
                await fn(wk)
            except Exception as ex:
                wk.note(f'Walk stopped early: {str(ex)[:200]}')
                try: await wk.look('stopped here')
                except Exception: pass
            res.append(wk.write(title))
            await ctx.close()
        await b.close()
    return res

async def dump(path, size='phone', actions=()):
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=['--no-sandbox'])
        w, h = SIZES[size]
        pg = await b.new_page(viewport={'width': w, 'height': h})
        await pg.goto(BASE + path, wait_until='networkidle'); await pg.wait_for_timeout(1000)
        for a in actions:
            if a.startswith('goto:'):
                await pg.goto(BASE + a[5:], wait_until='networkidle'); await pg.wait_for_timeout(1000); continue
            if a.startswith('text:'):
                await pg.get_by_text(a[5:], exact=True).first.click()
            else:
                els = [e for e in await pg.query_selector_all(f'[data-testid="{a}"]') if await e.is_visible()]
                if not els: print('MISSING', a); continue
                await els[0].click()
            await pg.wait_for_timeout(800)
        print(await pg.evaluate('location.pathname+location.search'), await pg.evaluate(CUR_JS))
        for row in await pg.evaluate(DUMP_JS): print(row)
        await pg.screenshot(path='/tmp/walk-dump.png')
        await b.close()
