// Per-exercise verify checks (schema, contacts, floor, joint limits, measures, GLB present) for the given ids only.
// Pure Node, no browser: no lock needed. Run from your worktree root: node tools/batch/vids.mjs <id> <id> ...
import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process';
const ids = new Set(process.argv.slice(2));
if (!ids.size) { console.error('usage: node tools/batch/vids.mjs <id> ...'); process.exit(2); }
let s = fs.readFileSync('test/verify.mjs', 'utf8');
const cut = s.indexOf('const { browser, page, errors } = await openPlayer();');
if (cut < 0) throw new Error('verify.mjs layout changed');
s = s.slice(0, cut).replace("import { openPlayer, openApp } from './serve.mjs';", '')
  .replace("for (const f of fs.readdirSync('src/exercises')) {", "for (const f of fs.readdirSync('src/exercises').filter((f) => __IDS.has(f.slice(0, -5)))) {")
  + '\nprocess.exit(fail ? 1 : 0);\n';
const tmp = path.resolve('test/.vids-tmp.mjs');
fs.writeFileSync(tmp, `const __IDS = new Set(${JSON.stringify([...ids])});\n` + s);
const r = spawnSync(process.execPath, [tmp], { stdio: 'inherit' }); fs.unlinkSync(tmp); process.exit(r.status ?? 1);
