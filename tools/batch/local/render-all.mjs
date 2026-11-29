// Parallel exports, scoped verify and review renders, sized to this machine. Built for Ryan's Windows PC
// (16 threads, RTX 4060 Ti) so the cloud sandbox only has to author. Also runs on Linux and macOS.
//
// Usage (from the repo root, after `npm ci` and `npx playwright install chromium`):
//   node tools/batch/local/render-all.mjs --since origin/main            every exercise added since main
//   node tools/batch/local/render-all.mjs --ids a,b,c                    these exercises
//   node tools/batch/local/render-all.mjs --packages packages.json       {"b9-01": [ids], ...}: one clip per package
// Options:
//   --jobs N          parallel browser workers (default: threads / 2, at most 8)
//   --out DIR         media folder (default: ../gym-media next to the repo, kept out of Git and OneDrive's repo folder)
//   --skip export,verify,render   leave out steps
//   --encoder NAME    h264_nvenc (default when available), h264_qsv, h264_amf or libx264
//
// Steps: assemble player.html once; export GLBs in parallel chunks; run the scoped verify (tools/batch/vids.mjs);
// render a still per exercise at peak target effort plus one 800x600 15 fps clip per package, with the name burned in.
// Chrome renders on the GPU (ANGLE) and ffmpeg encodes on the GPU when it can. Clips use one setting everywhere,
// so they join with `ffmpeg -f concat -c copy`. player.html is restored at the end.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn, spawnSync, execSync } from 'child_process';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith('--') ? [...a, [v.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]] : a), []));
const skip = new Set(String(args.skip || '').split(',').filter(Boolean));
const jobs = Math.max(1, parseInt(args.jobs, 10) || Math.min(8, Math.floor(os.cpus().length / 2)));
const out = path.resolve(args.out || path.join(root, '..', 'gym-media'));
const t0 = Date.now(), log = (m) => console.log(`[${((Date.now() - t0) / 60000).toFixed(1)} min] ${m}`);
const node = process.execPath;

// ---- what to render
let packages = {};
if (args.packages) packages = JSON.parse(fs.readFileSync(args.packages, 'utf8'));
else {
  let ids = [];
  if (args.ids) ids = String(args.ids).split(',').filter(Boolean);
  else if (args.since) ids = execSync(`git diff --name-only --no-renames --diff-filter=A ${args.since} -- src/exercises`, { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean).map((f) => path.basename(f, '.json'));
  else { console.error('give --since <ref>, --ids a,b or --packages file.json'); process.exit(2); }
  // no package map: chunks of about 25 become the clips
  for (let i = 0; i < ids.length; i += 25) packages[`set-${String(i / 25 + 1).padStart(2, '0')}`] = ids.slice(i, i + 25);
}
const allIds = Object.values(packages).flat();
if (!allIds.length) { console.log('nothing to do'); process.exit(0); }
log(`${allIds.length} exercises in ${Object.keys(packages).length} clips, ${jobs} workers, media in ${out}`);

// ---- checks before starting
if (!fs.existsSync(path.join(root, 'node_modules/playwright'))) { console.error('run `npm ci` and `npx playwright install chromium` first'); process.exit(2); }
const ff = spawnSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8' });
if (!skip.has('render') && ff.status !== 0) { console.error('ffmpeg not found on PATH (Windows: winget install Gyan.FFmpeg)'); process.exit(2); }
const encoders = ff.stdout || '';
const encoder = args.encoder || ['h264_nvenc', 'h264_qsv', 'h264_amf'].find((e) => encoders.includes(e) && probeEncoder(e)) || 'libx264';
function probeEncoder(e) { return spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=256x256:d=0.2', '-c:v', e, '-f', 'null', '-'], { encoding: 'utf8' }).status === 0; }

const run = (cmdArgs, label) => new Promise((res, rej) => {
  const p = spawn(node, cmdArgs, { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] });
  let n = 0; p.stdout.on('data', (d) => { n += String(d).split('\n').filter(Boolean).length; });
  p.on('exit', (c) => (c === 0 ? res(n) : rej(new Error(`${label} exited ${c}`))));
});
const pool = async (items, n, fn) => { const q = [...items], ws = []; for (let i = 0; i < n; i++) ws.push((async () => { while (q.length) await fn(q.shift()); })()); await Promise.all(ws); };
const chunk = (a, n) => Array.from({ length: n }, (_, i) => a.filter((_, j) => j % n === i)).filter((c) => c.length);

const timing = [];
const phase = async (name, fn) => { const s = Date.now(); await fn(); timing.push([name, (Date.now() - s) / 60000]); log(`${name} done`); };

try {
  await phase('assemble', async () => { await run(['build/assemble.js'], 'assemble'); });
  if (!skip.has('export')) await phase('export', async () => {
    await pool(chunk(allIds, jobs), jobs, (ids) => run(['build/export-gltf.mjs', ...ids], 'export'));
  });
  if (!skip.has('verify')) await phase('verify', async () => {
    const r = spawnSync(node, ['tools/batch/vids.mjs', ...allIds], { cwd: root, encoding: 'utf8' });
    const fails = (r.stdout || '').split('\n').filter((l) => l.startsWith('FAIL'));
    fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'verify.txt'), r.stdout || '');
    log(`verify: ${fails.length} FAIL (full log in ${path.join(out, 'verify.txt')})`); fails.slice(0, 20).forEach((l) => console.log('  ' + l));
  });
  if (!skip.has('render')) await phase('render', async () => {
    await pool(Object.entries(packages), jobs, ([name, ids]) => run([fileURLToPath(new URL('./render-worker.mjs', import.meta.url)), name, ids.join(','), out, encoder], `render ${name}`));
  });
} finally {
  spawnSync('git', ['checkout', '--', 'player.html'], { cwd: root });
}
fs.mkdirSync(out, { recursive: true });
const lines = [`render-all ${new Date().toISOString()} on ${os.hostname()}: ${allIds.length} exercises, ${jobs} workers, encoder ${encoder}`, ...timing.map(([n, m]) => `${n}: ${m.toFixed(1)} min`)];
fs.appendFileSync(path.join(out, 'timing.txt'), lines.join('\n') + '\n\n');
console.log(lines.join('\n'));
