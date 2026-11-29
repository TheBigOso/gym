// Usage (from a worktree root, after node build/assemble.js): tools/batch/heavy node tools/batch/grid.mjs <id,id,...> <out-dir> [video.mp4]
// Point it at another checkout with RR_ROOT (default: the current directory).
// One frame per exercise at its hardest moment (peak summed target activation), 3/4 view; plus a video of every loop.
const ROOT = process.env.RR_ROOT || process.cwd();
const { chromium } = await import(ROOT + '/node_modules/playwright/index.mjs');
import path from 'path'; import fs from 'fs'; import { execSync } from 'child_process';
const ids = process.argv[2].split(','), out = process.argv[3], vid = process.argv[4];
const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', (r) => r.fulfill({ path: path.join(ROOT + '/node_modules/three', r.request().url().split('three@0.160.0/')[1]), contentType: 'text/javascript' }));
await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + ROOT + '/player.html'); await page.waitForFunction(() => window.__rr, null, { timeout: 60000 });
fs.mkdirSync(out, { recursive: true }); const vd = '/tmp/vall'; fs.rmSync(vd, { recursive: true, force: true }); fs.mkdirSync(vd); let f = 0;
for (const id of ids) {
  const info = await page.evaluate((id) => { const i = RR_DATA.exercises.findIndex((e) => e.exercise.id === id); __rr.S.playing = false; __rr.load(i); const tl = __rr.tl, D = tl.duration, tg = __rr.EX.exercise.muscles.target; let best = [0, -1]; for (let k = 0; k < 200; k++) { const t = D * k / 200, a = tg.reduce((s, m) => s + tl.activation(m, t), 0); if (a > best[1]) best = [t, a]; } return { D, t: best[0], name: __rr.EX.exercise.name }; }, id);
  const url = await page.evaluate((t) => { __rr.setT(t); return document.getElementById('cv').toDataURL('image/jpeg', 0.9); }, info.t);
  fs.writeFileSync(`${out}/${id}.jpg`, Buffer.from(url.split(',')[1], 'base64')); fs.writeFileSync(`${out}/${id}.txt`, info.name);
  if (vid) { const N = Math.round(info.D * 15); for (let k = 0; k < N; k++) { const u = await page.evaluate((t) => { __rr.setT(t); return document.getElementById('cv').toDataURL('image/jpeg', 0.85); }, (info.D * k) / N); fs.writeFileSync(`${vd}/${String(f++).padStart(5, '0')}.jpg`, Buffer.from(u.split(',')[1], 'base64')); fs.writeFileSync(`${vd}/${String(f - 1).padStart(5, '0')}.txt`, info.name); } }
}
await browser.close();
if (vid) {
  // burn the exercise name into each frame
  execSync(`python3 -c "
import glob
from PIL import Image, ImageDraw, ImageFont
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',30)
for p in sorted(glob.glob('${vd}/*.jpg')):
  n=open(p[:-4]+'.txt').read(); im=Image.open(p).convert('RGB'); d=ImageDraw.Draw(im); d.text((24,20),n,font=F,fill=(47,209,192)); im.save(p,quality=88)
"`);
  execSync(`ffmpeg -loglevel error -y -framerate 15 -i ${vd}/%05d.jpg -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libx264 -preset veryfast -crf 24 -pix_fmt yuv420p ${vid}`);
}
console.log('done', ids.length, f);
