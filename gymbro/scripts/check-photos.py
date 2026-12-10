"""Checks photo picking in a real browser (GYM-94.4 profile picture, GYM-12 progress photos).

Uses a TEST build with the server switch off. ?picker=... turns the photo flow on in a test build (see
src/profile/picker.ts and photo-actions.ts): ?picker=web is the real file input, the other modes are fakes for
the states a browser cannot make by itself (camera refused, no camera, closed without a photo, picker broken).
?upload=... makes the local upload slow or fail. Real files are made with Pillow: a 12 megapixel JPEG, a tall
19 MB PNG and a text file.

Build and serve first (never serve inside flock):
    flock -o /tmp/gym-heavy.lock env EXPO_PUBLIC_TEST_BUILD=1 npx expo export -p web --clear
    nohup node node_modules/expo/bin/cli serve --port 8850 > /tmp/serve-8850.log 2>&1 &
Then:
    GYM_BASE=http://localhost:8850 flock -o /tmp/gym-heavy.lock python3 scripts/check-photos.py phone 1 [--shots DIR] [--video DIR]
Prints the number of checks and every failure.
"""
import asyncio, datetime, json, os, sys, tempfile

from PIL import Image, ImageDraw
from playwright.async_api import async_playwright

BASE = os.environ.get('GYM_BASE', 'http://localhost:8850')
SIZES = {'phone': (390, 844), 'narrow': (320, 700), 'tablet': (1024, 768), 'desktop': (1440, 900)}
AVATAR_MAX = 2 * 1024 * 1024
PHOTO_MAX = 4 * 1024 * 1024
fails = []
checks = 0


def ok(c, msg):
    global checks
    checks += 1
    if not c:
        fails.append(msg)


def today_text():
    d = datetime.date.today()
    return f"{d.day} {d.strftime('%b')} {d.year}"


def make_files(folder):
    big = os.path.join(folder, 'phone-photo.jpg')
    img = Image.effect_noise((4032, 3024), 90).convert('RGB')
    ImageDraw.Draw(img).ellipse((1416, 712, 2616, 2312), fill=(255, 122, 26))
    img.save(big, quality=95)
    tall = os.path.join(folder, 'tall.png')
    img = Image.effect_noise((3000, 4000), 120).convert('RGB')
    ImageDraw.Draw(img).rectangle((900, 500, 2100, 3500), fill=(40, 160, 255))
    img.save(tall)
    text = os.path.join(folder, 'notes.txt')
    with open(text, 'w') as f:
        f.write('not a picture')
    return {'jpg': big, 'png': tall, 'txt': text}


def sel(tid, root):
    return f'[data-testid="{root}"] [data-testid="{tid}"]'


async def el(pg, tid, root, wait=2500):
    waited = 0
    while True:
        for e in reversed(await pg.query_selector_all(sel(tid, root))):
            if await e.is_visible():
                return e
        if waited >= wait:
            return None
        await pg.wait_for_timeout(120)
        waited += 120


async def tap(pg, tid, root):
    e = await el(pg, tid, root)
    if not e:
        fails.append(f'no {tid} to tap in {root}')
        return False
    await e.scroll_into_view_if_needed()
    await e.click()
    await pg.wait_for_timeout(200)
    return True


async def has(pg, tid, root, wait=600):
    return await el(pg, tid, root, wait) is not None


async def text(pg, tid, root, wait=1500):
    e = await el(pg, tid, root, wait)
    return (await e.inner_text()).strip() if e else ''


async def wait_text(pg, tid, root, want, wait=15000):
    waited = 0
    while waited < wait:
        t = await text(pg, tid, root, 200)
        if want in t:
            return t
        await pg.wait_for_timeout(150)
        waited += 350
    return await text(pg, tid, root, 200)


async def go(pg, p, q=''):
    await pg.goto(BASE + p + q, wait_until='networkidle')
    await pg.wait_for_timeout(600)


async def pick_file(pg, tid, root, path):
    """Taps a control that opens the file window and gives it a file."""
    async with pg.expect_file_chooser(timeout=5000) as fc:
        await tap(pg, tid, root)
    chooser = await fc.value
    await chooser.set_files(path)


async def image_info(pg, root, tid):
    """Natural size and byte size of the image inside an element (fetches the blob address)."""
    return await pg.evaluate(
        """async ([r, t]) => {
          const box = [...document.querySelectorAll('[data-testid="' + r + '"] [data-testid="' + t + '"]')].pop();
          if (!box) return null;
          const img = box.tagName === 'IMG' ? box : box.querySelector('img');
          let src = img ? img.src : '';
          if (!src) { const bg = [...box.querySelectorAll('*')].map(e => getComputedStyle(e).backgroundImage).find(b => b && b.startsWith('url(')); if (bg) src = bg.slice(5, -2); }
          if (!src) return null;
          const blob = await (await fetch(src)).blob();
          const bmp = await createImageBitmap(blob);
          return { w: bmp.width, h: bmp.height, size: blob.size, type: blob.type, blobUrl: src.startsWith('blob:') };
        }""",
        [root, tid],
    )


async def overflow(pg, root):
    return await pg.evaluate(
        """(r)=>{const root=[...document.querySelectorAll('[data-testid="'+r+'"]')].pop();if(!root)return -1;const W=document.documentElement.clientWidth;
        return [...root.querySelectorAll('*')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.right>W+1}).length}""",
        root,
    )


async def small_targets(pg, root):
    return await pg.evaluate(
        """(r)=>{const root=[...document.querySelectorAll('[data-testid="'+r+'"]')].pop();if(!root)return ['no root'];
        return [...root.querySelectorAll('[role=button],[role=switch],[role=radio]')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&(b.height<43.5||b.width<43.5)}).map(e=>e.dataset.testid||e.getAttribute('aria-label'))}""",
        root,
    )


async def shot(pg, shots, name):
    if shots:
        await pg.screenshot(path=os.path.join(shots, f'{name}.png'))


async def run(pg, size, files, shots):
    P, A = 'screen-9', 'screen-9a'
    pro = '?plan=pro'

    # 1 avatar on the web: one source (the file window), crop to a square, under 2 MB, Review, Save
    await go(pg, '/profile', pro + '&picker=web&upload=slow')
    await pick_file(pg, 'change-photo', P, files['jpg'])
    ok(await has(pg, 'avatar-review', P, 15000), f'{size} avatar: no review after picking a file')
    info = await image_info(pg, P, 'avatar-review-image')
    ok(info and info['w'] == 512 and info['h'] == 512, f'{size} avatar: ready picture is not 512 x 512: {info}')
    ok(info and info['size'] <= AVATAR_MAX and info['type'] == 'image/jpeg', f'{size} avatar: ready picture over 2 MB or not a JPEG: {info}')
    await shot(pg, shots, f'{size}-avatar-review')
    await tap(pg, 'avatar-save', P)
    ok('Uploading' in await text(pg, 'avatar-status', P, 1200), f'{size} avatar: no Uploading line')
    msg = await wait_text(pg, 'avatar-message', P, 'Profile picture saved')
    ok('Profile picture saved' in msg, f'{size} avatar: not saved: {msg!r}')
    ok(await has(pg, 'profile-picture', P), f'{size} avatar: the picture is not shown')
    info = await image_info(pg, P, 'profile-picture')
    ok(info and info['w'] == 512, f'{size} avatar: shown picture is not the ready one: {info}')
    ok(await has(pg, 'remove-photo', P), f'{size} avatar: no Remove photo')
    await shot(pg, shots, f'{size}-avatar-saved')
    ok(await overflow(pg, P) == 0, f'{size} avatar: sideways overflow')
    await tap(pg, 'remove-photo', P)
    ok(await has(pg, 'profile-initial', P), f'{size} avatar: Remove photo did not go back to the initial')

    # 2 Choose another and Cancel at Review; a text file is refused in plain words; nothing is sent
    await pick_file(pg, 'change-photo', P, files['png'])
    ok(await has(pg, 'avatar-review', P, 20000), f'{size} avatar: no review for the PNG')
    info = await image_info(pg, P, 'avatar-review-image')
    ok(info and info['w'] == 512 and info['h'] == 512, f'{size} avatar: tall PNG not cropped square: {info}')
    await tap(pg, 'avatar-cancel', P)
    ok(not await has(pg, 'avatar-review', P, 300) and await has(pg, 'profile-initial', P), f'{size} avatar: Cancel kept something')
    await pick_file(pg, 'change-photo', P, files['txt'])
    msg = await wait_text(pg, 'avatar-message', P, 'not a picture')
    ok('JPEG, PNG or WebP' in msg, f'{size} avatar: text file message {msg!r}')
    ok(not await has(pg, 'avatar-retry', P, 300), f'{size} avatar: Try again offered for a bad file')

    # 3 Free: Change photo opens the locked card, no file window
    await go(pg, '/profile', '?picker=web')
    await tap(pg, 'change-photo', P)
    ok(await has(pg, 'locked-photo', P), f'{size} Free avatar: no locked card')
    ok(await has(pg, 'profile-initial', P), f'{size} Free avatar: not the initial')

    # 4 phone-like picker (fake): camera or library question, Cancel, camera, Review, Save
    await go(pg, '/profile', pro + '&picker=fake')
    await tap(pg, 'change-photo', P)
    ok(await has(pg, 'avatar-source', P), f'{size} fake: no camera or library question')
    await shot(pg, shots, f'{size}-avatar-source')
    ok(not await small_targets(pg, P), f'{size} fake: small targets {await small_targets(pg, P)}')
    await tap(pg, 'avatar-source-cancel', P)
    ok(not await has(pg, 'avatar-source', P, 300), f'{size} fake: Cancel left the question open')
    await tap(pg, 'change-photo', P)
    await tap(pg, 'avatar-source-camera', P)
    ok(await has(pg, 'avatar-review', P, 8000), f'{size} fake: no review after camera')
    await tap(pg, 'avatar-again', P)
    ok(await has(pg, 'avatar-source', P), f'{size} fake: Choose another did not ask again')
    await tap(pg, 'avatar-source-library', P)
    await tap(pg, 'avatar-save', P)
    ok('saved' in await wait_text(pg, 'avatar-message', P, 'saved'), f'{size} fake: library pick not saved')

    # 5 camera refused (may ask again), refused for good, no camera: plain words and the library instead
    for mode, want in (('denied', 'when gymbro asks'), ('denied-final', "phone's settings"), ('no-camera', 'no camera')):
        await go(pg, '/profile', pro + '&picker=' + mode)
        await tap(pg, 'change-photo', P)
        await tap(pg, 'avatar-source-camera', P)
        msg = await text(pg, 'avatar-message', P, 3000)
        ok(want in msg, f'{size} {mode}: message {msg!r}')
        ok(await has(pg, 'avatar-other', P), f'{size} {mode}: no "Choose from library instead"')
        if mode == 'denied-final':
            await shot(pg, shots, f'{size}-camera-denied')
        await tap(pg, 'avatar-other', P)
        ok(await has(pg, 'avatar-review', P, 8000), f'{size} {mode}: library instead did not work')

    # 6 closed without a photo, picker broken, no picker: the right words, nothing changes
    for mode, want in (('canceled', 'Nothing changed'), ('failed', 'Try again'), ('none', 'not set up in this build yet'), ('big', 'over 2 MB')):
        await go(pg, '/profile', pro + '&picker=' + mode)
        await tap(pg, 'change-photo', P)
        if await has(pg, 'avatar-source', P, 300):
            await tap(pg, 'avatar-source-library', P)
        msg = await text(pg, 'avatar-message', P, 3000)
        ok(want in msg, f'{size} {mode}: message {msg!r}')
        ok(await has(pg, 'profile-initial', P), f'{size} {mode}: the picture changed')

    # 7 upload states: offline once then Try again sends the same photo; a Pro refusal has no Try again
    await go(pg, '/profile', pro + '&picker=fake&upload=offline-once')
    await tap(pg, 'change-photo', P)
    await tap(pg, 'avatar-source-library', P)
    await tap(pg, 'avatar-save', P)
    msg = await wait_text(pg, 'avatar-message', P, 'No connection')
    ok('No connection' in msg, f'{size} offline: message {msg!r}')
    ok(await has(pg, 'avatar-retry', P), f'{size} offline: no Try again')
    await shot(pg, shots, f'{size}-upload-offline')
    await tap(pg, 'avatar-retry', P)
    ok('saved' in await wait_text(pg, 'avatar-message', P, 'saved'), f'{size} offline: Try again did not save')
    await go(pg, '/profile', pro + '&picker=fake&upload=needs-pro')
    await tap(pg, 'change-photo', P)
    await tap(pg, 'avatar-source-library', P)
    await tap(pg, 'avatar-save', P)
    msg = await wait_text(pg, 'avatar-message', P, 'needs Pro')
    ok('needs Pro' in msg and not await has(pg, 'avatar-retry', P, 300), f'{size} needs-pro: {msg!r} or Try again shown')

    # 8 progress photo on 9a from a real file: Uploading in the Today frame, saved, shrunk under 4 MB
    await go(pg, '/progress-photos', pro + '&picker=web&upload=slow')
    await pick_file(pg, 'take-photo', A, files['jpg'])
    ok(await has(pg, 'today-pending', A, 15000), f'{size} 9a: no busy line in the Today frame')
    ok(await has(pg, 'take-flow-status', A, 300), f'{size} 9a: no status line')
    await shot(pg, shots, f'{size}-9a-uploading')
    msg = await wait_text(pg, 'take-flow-message', A, 'saved')
    ok('Front photo saved' in msg and 'Only you can see it' in msg, f'{size} 9a: saved message {msg!r}')
    info = await image_info(pg, A, 'today-photo')
    ok(info and max(info['w'], info['h']) <= 1600 and info['size'] <= PHOTO_MAX, f'{size} 9a: today photo not shrunk: {info}')
    ok(today_text() in await text(pg, 'today-date', A), f'{size} 9a: today date missing')
    ok(await has(pg, 'delete-today', A), f'{size} 9a: no Delete today\'s photo')

    # 9 the compare flow: View side by side, days and weight change, Escape closes
    ok(await has(pg, 'compare-view', A), f'{size} 9a: no View side by side')
    await tap(pg, 'compare-view', A)
    ok(await has(pg, 'compare-sheet', A), f'{size} 9a: compare sheet did not open')
    box = await pg.evaluate("""()=>{const d=[...document.querySelectorAll('[data-testid="compare-sheet"] [role="dialog"]')].pop();const c=[...document.querySelectorAll('[data-testid="compare-close"]')].pop();
      if(!d||!c)return null;const b=d.getBoundingClientRect(),k=c.getBoundingClientRect();return {h:b.height,closeTop:k.top,closeBottom:k.bottom,vh:innerHeight}}""")
    ok(box and box['h'] > 300, f'{size} compare: the sheet is too short: {box}')
    await (await el(pg, 'compare-close', A)).scroll_into_view_if_needed() if await has(pg, 'compare-close', A) else None
    hit = await pg.evaluate("""()=>{const c=[...document.querySelectorAll('[data-testid="compare-close"]')].pop();if(!c)return false;const k=c.getBoundingClientRect();const t=document.elementFromPoint(k.left+k.width/2,k.top+k.height/2);return !!t&&c.contains(t)}""")
    ok(hit, f'{size} compare: Close cannot be reached')
    days = await text(pg, 'compare-days', A)
    ok(days == '28 days apart', f'{size} compare: days {days!r}')
    weight = await text(pg, 'compare-weight', A)
    ok(weight == 'Body weight change: -2.8 lb', f'{size} compare: weight {weight!r}')
    ok(await has(pg, 'compare-today-photo', A) and await has(pg, 'compare-last-photo', A), f'{size} compare: photos missing')
    ok(await overflow(pg, A) == 0, f'{size} compare: sideways overflow')
    await shot(pg, shots, f'{size}-9a-compare')
    await pg.keyboard.press('Escape')
    await pg.wait_for_timeout(300)
    ok(not await has(pg, 'compare-sheet', A, 300), f'{size} compare: Escape did not close')
    await tap(pg, 'compare-view', A)
    await tap(pg, 'compare-close', A)
    ok(not await has(pg, 'compare-sheet', A, 300), f'{size} compare: Close did not close')
    # What changed still works with the real photo (permission, then the result)
    await tap(pg, 'compare-photos', A)
    await tap(pg, 'permission-allow', A)
    ok('28 days' in await text(pg, 'changed-days', A), f'{size} 9a: What changed days missing')
    await shot(pg, shots, f'{size}-9a-saved')
    # Delete today's photo clears the comparison
    await tap(pg, 'delete-today', A)
    ok(not await has(pg, 'compare-view', A, 300), f'{size} 9a: View side by side after delete')

    # 10 other pose: the side pose gets its own photo; the list shows it with today's date
    await go(pg, '/progress-photos', pro + '&picker=fake')
    await tap(pg, 'pose-side', A) if await has(pg, 'pose-side', A, 300) else None
    await tap(pg, 'take-photo', A)
    await tap(pg, 'take-flow-source-library', A)
    msg = await wait_text(pg, 'take-flow-message', A, 'saved')
    ok('photo saved' in msg, f'{size} 9a fake: not saved {msg!r}')

    # 11 Free on 9a: taking a photo works, side by side stays locked
    await go(pg, '/progress-photos', '?picker=fake')
    await tap(pg, 'take-photo', A)
    await tap(pg, 'take-flow-source-camera', A)
    ok('saved' in await wait_text(pg, 'take-flow-message', A, 'saved'), f'{size} Free 9a: not saved')
    ok(not await has(pg, 'compare-view', A, 300) and await has(pg, 'locked-compare-9a', A), f'{size} Free 9a: compare not locked')
    ok(not await small_targets(pg, A), f'{size} 9a small targets {await small_targets(pg, A)}')

    # 12 Profile card: Add a progress photo, pose, file, the tile shows the real picture
    await go(pg, '/profile', pro + '&picker=web&photos=0')
    await tap(pg, 'add-photo', P)
    await pick_file(pg, 'add-photo-back', P, files['png'])
    msg = await wait_text(pg, 'photos-flow-message', P, 'saved')
    ok('Back photo saved' in msg, f'{size} card: not saved {msg!r}')
    tiles = await pg.evaluate("()=>[...document.querySelectorAll('[data-testid=\"screen-9\"] [data-testid^=\"photo-p-\"] img')].length")
    ok(tiles >= 1, f'{size} card: no real picture in the tiles')
    await shot(pg, shots, f'{size}-profile-card')
    ok(await overflow(pg, P) == 0, f'{size} card: sideways overflow')

    # 13 switch off without ?picker: exactly as before (stand-in tiles, "Photo" circle)
    await go(pg, '/profile', pro)
    await tap(pg, 'change-photo', P)
    ok(await has(pg, 'profile-picture', P) and not await has(pg, 'avatar-review', P, 300), f'{size} stand-in: Change photo changed')
    ok('Stand-in picture set' in await text(pg, 'name-message', P), f'{size} stand-in: message changed')


async def main():
    args = sys.argv[1:]
    shots = video = None
    if '--shots' in args:
        i = args.index('--shots'); shots = args[i + 1]; del args[i:i + 2]; os.makedirs(shots, exist_ok=True)
    if '--video' in args:
        i = args.index('--video'); video = args[i + 1]; del args[i:i + 2]; os.makedirs(video, exist_ok=True)
    size = args[0] if args else 'phone'
    times = int(args[1]) if len(args) > 1 else 1
    folder = tempfile.mkdtemp(prefix='gym-photos-')
    files = make_files(folder)
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel='chrome', args=['--no-sandbox'])
        w, h = SIZES[size]
        for i in range(times):
            ctx = await browser.new_context(viewport={'width': w, 'height': h}, record_video_dir=video, record_video_size={'width': w, 'height': h} if video else None)
            pg = await ctx.new_page()
            errors = []
            pg.on('pageerror', lambda e: errors.append(str(e)))
            await run(pg, size, files, shots if i == 0 else None)
            ok(not errors, f'{size} page errors: {errors[:3]}')
            await ctx.close()
        await browser.close()
    for f in os.listdir(folder):
        os.remove(os.path.join(folder, f))
    os.rmdir(folder)
    print(json.dumps({'size': size, 'runs': times, 'checks': checks, 'failed': len(fails)}))
    for f in fails:
        print('FAIL:', f)
    sys.exit(1 if fails else 0)


asyncio.run(main())
