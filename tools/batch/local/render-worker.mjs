// One render worker: stills and one clip for a set of exercises, using the GPU where it can.
// Started by render-all.mjs: node render-worker.mjs <clip-name> <id,id,...> <out-dir> <encoder>
//   - still at peak target activation -> <out>/frames/<id>.jpg (+ .txt with the name)
//   - every loop with the name burned in -> <out>/clips/<clip-name>.mp4 (800x600, 15 fps, H.264, yuv420p)
// The name is drawn in the page (canvas 2D), so no Python or font files are needed.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath, pathToFileURL } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const [name, idArg, out, encoder = 'libx264'] = process.argv.slice(2);
const ids = idArg.split(',').filter(Boolean);
const FR = path.join(out, 'frames'), CL = path.join(out, 'clips'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), `rr-${name}-`));
for (const d of [FR, CL]) fs.mkdirSync(d, { recursive: true });
const { chromium } = await import(pathToFileURL(path.join(root, 'node_modules/playwright/index.mjs')).href);

// GPU rendering: ANGLE on D3D11 on Windows, the default GL elsewhere; the CPU fallback (SwiftShader) if that fails.
const gpuArgs = process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist', '--enable-gpu'];
let browser;
try { browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: gpuArgs }); }
catch { browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); }
const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', (r) => r.fulfill({ path: path.join(root, 'node_modules/three', r.request().url().split('three@0.160.0/')[1]), contentType: 'text/javascript' }));
await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto(pathToFileURL(path.join(root, 'player.html')).href);
await page.waitForFunction(() => window.__rr, null, { timeout: 300000 });

// Grab the player canvas at time t with the name drawn on, as JPEG bytes.
const shot = async (t, label, q) => Buffer.from((await page.evaluate(([t, label, q]) => {
  __rr.setT(t);
  const src = document.getElementById('cv'), c = document.createElement('canvas'); c.width = 800; c.height = 600;
  const g = c.getContext('2d'); g.drawImage(src, 0, 0, 800, 600);
  if (label) { g.font = 'bold 26px sans-serif'; g.fillStyle = 'rgb(47,209,192)'; g.textBaseline = 'top'; g.fillText(label, 20, 16); }
  return c.toDataURL('image/jpeg', q);
}, [t, label, q])).split(',')[1], 'base64');

let f = 0; const done = [];
for (const id of ids) {
  const info = await page.evaluate((id) => {
    const i = RR_DATA.exercises.findIndex((e) => e.exercise.id === id); if (i < 0) return null;
    __rr.S.playing = false; __rr.load(i);
    const tl = __rr.tl, D = tl.duration, tg = __rr.EX.exercise.muscles.target; let best = [0, -1];
    for (let k = 0; k < 160; k++) { const t = D * k / 160, a = tg.reduce((s, m) => s + tl.activation(m, t), 0); if (a > best[1]) best = [t, a]; }
    return { D, t: best[0], name: __rr.EX.exercise.name };
  }, id);
  if (!info) { console.error(`missing in player.html: ${id}`); continue; }
  fs.writeFileSync(path.join(FR, `${id}.jpg`), await shot(info.t, '', 0.9));
  fs.writeFileSync(path.join(FR, `${id}.txt`), info.name);
  const N = Math.round(info.D * 15);
  for (let k = 0; k < N; k++) fs.writeFileSync(path.join(tmp, `${String(f++).padStart(5, '0')}.jpg`), await shot((info.D * k) / N, info.name, 0.88));
  done.push(id);
}
await browser.close();

const enc = encoder === 'libx264' ? ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24'] : [
  '-c:v', encoder, ...(encoder === 'h264_nvenc' ? ['-preset', 'p4', '-rc', 'vbr', '-cq', '24', '-b:v', '0'] : ['-b:v', '2M'])];
const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '15', '-i', path.join(tmp, '%05d.jpg'), ...enc, '-pix_fmt', 'yuv420p', '-r', '15', path.join(CL, `${name}.mp4`)], { stdio: 'inherit' });
fs.rmSync(tmp, { recursive: true, force: true });
if (r.status !== 0) process.exit(r.status || 1);
console.log(`clip ${name}: ${done.length} exercises, ${f} frames`);
