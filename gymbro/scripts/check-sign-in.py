"""Checks the Sign in screen (GYM-03, GYM-97, GYM-101, GYM-110, GYM-111, GYM-93) in a real browser:
every button and box, every message that needs no server, the password rule, the profile name step,
and the test-only box.

Build a TEST build of the web app and serve it, then run once per size with how many times to repeat:
    EXPO_PUBLIC_TEST_BUILD=1 npx expo export -p web && npx expo serve --port 8082
    python3 scripts/check-sign-in.py phone 10
For the production check (no test-only box) build WITHOUT the flag, serve on 8082 and run:
    npx expo export -p web && npx expo serve --port 8082
    python3 scripts/check-sign-in.py phone 1 prod
Needs Python with Playwright and Chrome. Prints the number of checks and every failure.
"""
import os
import asyncio,sys,json,re
from playwright.async_api import async_playwright
SIZES={'phone':(390,844),'narrow':(360,780),'tablet':(1024,768),'desktop':(1440,900),'w600':(600,900),'w640':(640,900),'w768':(768,1024),'w920':(920,800),'w1025':(1025,800)}
fails=[];checks=0
def ok(c,msg):
    global checks; checks+=1
    if not c: fails.append(msg)
T=lambda t:f'[data-testid="{t}"]'
async def msg(pg,t='sign-in-message'):
    return (await pg.inner_text(T(t))).strip()
async def focused(pg):
    return await pg.evaluate("document.activeElement && document.activeElement.getAttribute('data-testid')")
async def fresh(pg,base,q='?signedOut=1'):
    await pg.goto(base+'/sign-in'+q,wait_until='networkidle'); await pg.wait_for_selector(T('sign-in'),timeout=8000); await pg.wait_for_timeout(300)
async def fill(pg,e=None,p=None):
    if e is not None: await pg.fill(T('email'),e)
    if p is not None: await pg.fill(T('password'),p)
async def click(pg,t):
    await pg.click(T(t)+' >> visible=true'); await pg.wait_for_timeout(250)
async def seen(pg,t,wait=3000):
    try:
        await pg.wait_for_selector(T(t),state='visible',timeout=wait); return True
    except Exception: return False
async def on(pg,path,wait=4000):
    waited=0
    while waited<=wait:
        if await pg.evaluate("location.pathname")==path: return True
        await pg.wait_for_timeout(150); waited+=150
    return False
async def run(size,reps,mode):
    base=os.environ.get('GYM_BASE', 'http://localhost:8082')
    w,h=SIZES[size]
    async with async_playwright() as p:
        b=await p.chromium.launch(channel='chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':w,'height':h})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        for rep in range(reps):
            await fresh(pg,base)
            # 1 every control is on the screen, nothing sideways
            for t in ['tagline','continue-apple','continue-google','continue-facebook','email','password','forgot-password','sign-in','age-ok','create-account','email-link']:
                ok(await pg.is_visible(T(t)+' >> visible=true'), f'{size} {t} not visible')
            ok(await pg.evaluate("document.documentElement.scrollWidth<=innerWidth"), f'{size} sideways scroll')
            # every piece of text fits in its box
            cut=await pg.evaluate("""()=>[...document.querySelectorAll('div,span')].filter(e=>e.children.length===0&&e.textContent.trim()&&e.scrollWidth>e.clientWidth+1&&e.clientWidth>0).map(e=>e.textContent.trim())""")
            ok(not cut, f'{size} text cut off: {cut}')
            # the form has room at every width (the tablet layout once squeezed it to 48 wide at 600)
            bw=await pg.evaluate("document.querySelector('[data-testid=\"sign-in\"]').getBoundingClientRect().width")
            ok(bw>=240, f'{size} Sign in button only {bw} wide')
            labs=await pg.evaluate("[...document.querySelectorAll('[data-testid^=\"continue-\"]')].map(e=>e.innerText.trim())")
            ok(labs==['Continue with Apple','Continue with Google','Continue with Facebook'], f'{size} continue labels {labs}')
            # the tick box works from the keyboard, with its state set
            await pg.focus(T('age-ok'))
            ok(await pg.get_attribute(T('age-ok'),'aria-checked')=='false', f'{size} tick box aria-checked before')
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(150)
            ok(await pg.get_attribute(T('age-ok'),'aria-checked')=='true', f'{size} Space does not tick the box')
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(150)
            ok(await pg.get_attribute(T('age-ok'),'aria-checked')=='false', f'{size} Space does not untick the box')
            tag=await pg.inner_text(T('tagline'))
            ok(tag.startswith('Every exercise, animated in 3D.'), f'{size} tagline {tag!r}')
            ok(("Log your sets and see what's working." in tag)==(size in('phone','narrow') or int(SIZES[size][0])<600), f'{size} tagline wrong length {tag!r}')
            if size in('tablet','desktop'): ok('See which muscles work' in await pg.inner_text('body'), f'{size} no smaller line under the tagline')
            ok(await pg.get_attribute(T('email'),'placeholder')=='you@example.com', f'{size} email hint')
            ok(await pg.get_attribute(T('password'),'placeholder')=='Your password', f'{size} password hint')
            ok(await pg.get_attribute(T('password'),'type')=='password', f'{size} password letters not hidden')
            # test only box
            box=await pg.is_visible(T('test-box'))
            ok(box==(mode!='prod'), f'{size} test box visible={box} in mode {mode}')
            if mode=='prod':
                ok(not await pg.is_visible(T('test-new-session')) and not await pg.is_visible(T('test-current-session')), f'{size} test buttons in a production build')
                continue
            # 2 checks on Sign in
            await click(pg,'sign-in'); ok(await msg(pg)=='Enter your email first.', f'{size} empty email: {await msg(pg)!r}'); ok(await focused(pg)=='email', f'{size} empty email focus {await focused(pg)}')
            await fill(pg,'nope'); await click(pg,'sign-in'); ok(await msg(pg)=='Enter a correct email address.', f'{size} bad email: {await msg(pg)!r}')
            await fill(pg,'a@b'); await click(pg,'sign-in'); ok(await msg(pg)=='Enter a correct email address.', f'{size} email without dot: {await msg(pg)!r}')
            await fill(pg,'a b@c.com'); await click(pg,'sign-in'); ok(await msg(pg)=='Enter a correct email address.', f'{size} email with space: {await msg(pg)!r}')
            await fill(pg,'me@example.com',''); await click(pg,'sign-in'); ok(await msg(pg)=='Enter your password.', f'{size} empty password: {await msg(pg)!r}'); ok(await focused(pg)=='password', f'{size} empty password focus')
            ok(await pg.evaluate("location.pathname")=='/sign-in', f'{size} left Sign in on a failed check')
            # sign in works, Free sees the ad
            await fill(pg,'me@example.com','whatever'); await click(pg,'sign-in'); ok(await on(pg,'/ad'), f'{size} Free sign in went to {await pg.evaluate("location.pathname")}')
            # Pro goes to Home
            await fresh(pg,base,'?signedOut=1&plan=pro'); await fill(pg,'me@example.com','whatever'); await click(pg,'sign-in'); ok(await on(pg,'/'), f'{size} Pro sign in went to {await pg.evaluate("location.pathname")}')
            # Enter in the password box signs in
            await fresh(pg,base); await fill(pg,'me@example.com','whatever'); await pg.press(T('password'),'Enter'); ok(await on(pg,'/ad'), f'{size} Enter in password went to {await pg.evaluate("location.pathname")}')
            await fresh(pg,base); await fill(pg,'me@example.com',''); await pg.press(T('email'),'Enter'); ok(await msg(pg)=='Enter your password.', f'{size} Enter in email with empty password {await msg(pg)!r}'); await pg.wait_for_timeout(200); ok(await focused(pg)=='password', f'{size} Enter in email focus {await focused(pg)}')
            await fresh(pg,base); await fill(pg,'bad',''); await pg.press(T('email'),'Enter'); await pg.wait_for_timeout(200); ok(await focused(pg)=='email', f'{size} Enter with a bad email left the cursor in {await focused(pg)}')
            await fresh(pg,base); await fill(pg,'me@example.com','whatever'); await pg.press(T('email'),'Enter'); ok(await on(pg,'/ad'), f'{size} Enter in email went to {await pg.evaluate("location.pathname")}')
            await fresh(pg,base); await fill(pg,'me@example.com',''); await pg.press(T('password'),'Enter'); ok(await msg(pg)=='Enter your password.', f'{size} Enter with empty password {await msg(pg)!r}')
            # 3 forgot password
            await fresh(pg,base); await click(pg,'forgot-password'); ok(await msg(pg)=='Enter your email first.', f'{size} forgot empty {await msg(pg)!r}'); ok(await focused(pg)=='email', f'{size} forgot empty focus')
            await fill(pg,'bad'); await click(pg,'forgot-password'); ok(await msg(pg)=='Enter a correct email address.', f'{size} forgot bad {await msg(pg)!r}')
            await fill(pg,'me@example.com'); await click(pg,'forgot-password'); ok((await msg(pg)).startswith('Check your email for a link to set a new password.'), f'{size} forgot ok {await msg(pg)!r}')
            ok(await pg.evaluate("location.pathname")=='/sign-in', f'{size} forgot left screen')
            # 4 email me a sign in link
            await fresh(pg,base); await click(pg,'email-link'); ok(await msg(pg)=='Enter your email first.', f'{size} link empty {await msg(pg)!r}')
            await fill(pg,'bad'); await click(pg,'email-link'); ok(await msg(pg)=='Enter a correct email address.', f'{size} link bad {await msg(pg)!r}')
            await fill(pg,'me@example.com'); await click(pg,'email-link'); ok((await msg(pg)).startswith('Check your email for a sign-in link.'), f'{size} link ok {await msg(pg)!r}')
            ok(await pg.evaluate("location.pathname")=='/sign-in', f'{size} link left screen')
            # 5 Apple, Google, Facebook
            for t,n in [('continue-apple','Apple'),('continue-google','Google'),('continue-facebook','Facebook')]:
                await click(pg,t); ok(f'Continue with {n}' in await msg(pg), f'{size} {t} note {await msg(pg)!r}'); ok(await pg.evaluate("location.pathname")=='/sign-in', f'{size} {t} left screen')
            # 6 Create account: password rule and the age box
            await fresh(pg,base)
            cases=[('Short1!','The password needs at least 12 characters.'),
                   ('abcdefghijkl!','The password needs a number.'),
                   ('abcdefghijkl1','The password needs a symbol.'),
                   ('123456789012!','The password needs a letter.'),
                   ('abcdefghijk','The password needs at least 12 characters, a number and a symbol.'),
                   ('','Enter your password.')]
            await fill(pg,'new@example.com')
            await pg.check(T('age-ok')) if False else None
            await click(pg,'age-ok')
            for pw,expect in cases:
                await fill(pg,None,pw); await click(pg,'create-account'); ok(await msg(pg)==expect, f'{size} rule {pw!r}: {await msg(pg)!r} not {expect!r}')
                ok(not await pg.is_visible(T('profile-name-step')), f'{size} account made with {pw!r}')
            # the rule is not checked on Sign in
            await fill(pg,None,'x'); await click(pg,'sign-in'); ok(await on(pg,'/ad'), f'{size} short password refused on Sign in')
            await fresh(pg,base); await fill(pg,'new@example.com','abcdefghijkl1!'); await click(pg,'create-account'); ok(await msg(pg)=='Tick the box to say you are 13 or older.', f'{size} no tick {await msg(pg)!r}')
            ok(not await pg.is_visible(T('profile-name-step')), f'{size} account made without the tick')
            # capitals only and small only both pass
            for pw in ['ABCDEFGHIJKL1!','abcdefghijkl1!','AbCdEfGhIjKl1!','exactly12ch1!']:
                await fresh(pg,base); await fill(pg,'new@example.com',pw); await click(pg,'age-ok'); await click(pg,'create-account')
                okk=await seen(pg,'profile-name-step'); ok(okk, f'{size} rule refused {pw!r}: {(await msg(pg)) if not okk else ""!r}')
            # 7 profile name step
            ok(await seen(pg,'profile-name'), f'{size} no profile name box')
            names=[('','Pick a name of at least 2 characters.'),('a','Pick a name of at least 2 characters.'),('x'*25,'Pick a name of 24 characters or fewer.'),('bad<name','Use only letters, numbers, spaces and underscores.'),('Admin','That name is reserved. Pick another.'),('ad_min','That name is reserved. Pick another.'),('Support','That name is reserved. Pick another.'),('gymbro','That name is reserved. Pick another.'),('Shithead','That name is not allowed. Pick another.')]
            for n,expect in names:
                await pg.fill(T('profile-name'),n); await click(pg,'profile-name-continue'); ok(await msg(pg,'profile-name-message')==expect, f'{size} name {n!r}: {await msg(pg,"profile-name-message")!r}')
                ok(await pg.evaluate("location.pathname")=='/sign-in', f'{size} bad name {n!r} moved on')
            # Back goes to Sign in, and the name step can be reached again
            await click(pg,'profile-name-back')
            ok(await seen(pg,'sign-in'), f'{size} Back did not show Sign in')
            ok(not await pg.is_visible(T('profile-name-step')), f'{size} name step still showing after Back')
            await fill(pg,'new@example.com','abcdefghijkl1!'); await click(pg,'age-ok'); await click(pg,'create-account')
            ok(await seen(pg,'profile-name-step'), f'{size} name step not reachable again after Back')
            await pg.fill(T('profile-name'),'x'*24); await click(pg,'profile-name-continue'); ok(await on(pg,'/'), f'{size} 24 character name refused')
            await fresh(pg,base); await fill(pg,'new@example.com','abcdefghijkl1!'); await click(pg,'age-ok'); await click(pg,'create-account')
            await pg.fill(T('profile-name'),'Big Oso_1'); await pg.press(T('profile-name'),'Enter')
            ok(await on(pg,'/'), f'{size} new user went to {await pg.evaluate("location.pathname")} (Home, no ad, expected)')
            # the name and a number show on the Menu
            await pg.goto(base+'/menu'); await pg.wait_for_timeout(600)
            # a fresh load resets the stand-in session, so look at it in the same page by opening the Menu from Home instead
            await fresh(pg,base); await fill(pg,'new@example.com','abcdefghijkl1!'); await click(pg,'age-ok'); await click(pg,'create-account')
            await pg.fill(T('profile-name'),'Big Oso_1'); await click(pg,'profile-name-continue'); await on(pg,'/')
            if size not in('desktop','w1025'): await click(pg,'menu-button')  # on a computer the side menu already shows the name
            await pg.wait_for_timeout(500)
            body=await pg.inner_text('body')
            ok(re.search(r'Big Oso_1#\d{1,4}',body) is not None, f'{size} profile name with number not in the Menu: {body[:80]!r}')
            # 8 test only buttons
            await fresh(pg,base); await click(pg,'test-new-session'); ok(await on(pg,'/'), f'{size} test new session went to {await pg.evaluate("location.pathname")}')
            await click(pg,'main-workout'); ok(await on(pg,'/pick-exercises'), f'{size} new session Workout opened {await pg.evaluate("location.pathname")}')
            await fresh(pg,base); await click(pg,'test-current-session'); ok(await on(pg,'/'), f'{size} test current session went to {await pg.evaluate("location.pathname")}')
            await click(pg,'main-workout'); ok(await on(pg,'/workout'), f'{size} current session Workout opened {await pg.evaluate("location.pathname")}')
            # 9 signed in people are not bounced to Sign in, signed out people are
            await pg.goto(base+'/stats?signedOut=1'); await pg.wait_for_timeout(800); ok(await pg.evaluate("location.pathname")=='/sign-in', f'{size} signed out stats went to {await pg.evaluate("location.pathname")}')
        ok(not errs, f'{size} page errors: {errs[:3]}')
        await b.close()
mode=sys.argv[3] if len(sys.argv)>3 else 'test'
asyncio.run(run(sys.argv[1],int(sys.argv[2]),mode))
print(json.dumps({'size':sys.argv[1],'mode':mode,'reps':int(sys.argv[2]),'checks':checks,'fails':fails[:40],'fail_count':len(fails)},indent=1))
