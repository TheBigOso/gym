// Render review media for your exercises from YOUR worktree's player.html (run node build/assemble.js first):
//   - a still at the hardest moment (peak target activation) -> $RR_MEDIA/frames/<id>.jpg (+ .txt with the name)
//   - one video of every loop, name burned in -> $RR_MEDIA/clips/<package>.mp4 (800x600, 15 fps, H.264; identical
//     settings everywhere so clips can be joined with ffmpeg concat -c copy)
// RR_MEDIA defaults to /home/claude/batch/media. Run through the heavy queue:
//   tools/batch/heavy node tools/batch/clip.mjs <package> <worktree> <id,id,...>
// On Windows, tools/batch/local/render-all.mjs drives this same script in parallel with GPU encoding.
import fs from 'fs'; import path from 'path'; import { execSync } from 'child_process';
const [fam, wt, idArg] = process.argv.slice(2);
const { chromium } = await import(path.join(wt, 'node_modules/playwright/index.mjs'));
const ids = idArg.split(',').filter(Boolean);
const MEDIA = process.env.RR_MEDIA || '/home/claude/batch/media', os = await import('os');
const FR = path.join(MEDIA, 'frames'), CL = path.join(MEDIA, 'clips'), vd = path.join(os.tmpdir(), `rrclip-${fam}`);
for (const d of [FR, CL]) fs.mkdirSync(d, { recursive: true });
fs.rmSync(vd, { recursive: true, force: true }); fs.mkdirSync(vd);
const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', (r) => r.fulfill({ path: path.join(wt, 'node_modules/three', r.request().url().split('three@0.160.0/')[1]), contentType: 'text/javascript' }));
await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + path.join(wt, 'player.html')); await page.waitForFunction(() => window.__rr, null, { timeout: 180000 });
let f = 0; const done = [];
for (const id of ids) {
  const info = await page.evaluate((id) => { const i = RR_DATA.exercises.findIndex((e) => e.exercise.id === id); if (i < 0) return null; __rr.S.playing = false; __rr.load(i); const tl = __rr.tl, D = tl.duration, tg = __rr.EX.exercise.muscles.target; let best = [0, -1]; for (let k = 0; k < 160; k++) { const t = D * k / 160, a = tg.reduce((s, m) => s + tl.activation(m, t), 0); if (a > best[1]) best = [t, a]; } return { D, t: best[0], name: __rr.EX.exercise.name }; }, id);
  if (!info) { console.log('missing in player.html (run node build/assemble.js):', id); continue; }
  const shot = async (t, q) => Buffer.from((await page.evaluate(([t, q]) => { __rr.setT(t); return document.getElementById('cv').toDataURL('image/jpeg', q); }, [t, q])).split(',')[1], 'base64');
  fs.writeFileSync(`${FR}/${id}.jpg`, await shot(info.t, 0.9)); fs.writeFileSync(`${FR}/${id}.txt`, info.name);
  const N = Math.round(info.D * 15);
  for (let k = 0; k < N; k++) { const n = String(f++).padStart(5, '0'); fs.writeFileSync(`${vd}/${n}.jpg`, await shot((info.D * k) / N, 0.85)); fs.writeFileSync(`${vd}/${n}.txt`, info.name); }
  done.push(id);
}
await browser.close();
execSync(`python3 -c "
import glob
from PIL import Image, ImageDraw, ImageFont
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
for p in sorted(glob.glob('${vd}/*.jpg')):
  n=open(p[:-4]+'.txt').read(); im=Image.open(p).convert('RGB').resize((800,600)); d=ImageDraw.Draw(im); d.text((20,16),n,font=F,fill=(47,209,192)); im.save(p,quality=88)
"`);
execSync(`ffmpeg -loglevel error -y -framerate 15 -i ${vd}/%05d.jpg -c:v libx264 -preset veryfast -crf 24 -pix_fmt yuv420p ${CL}/${fam}.mp4`);
fs.rmSync(vd, { recursive: true, force: true });
console.log(`clip ${CL}/${fam}.mp4: ${done.length} exercises, ${f} frames`);
