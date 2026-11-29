// Run every author script listed in build/authors.txt, one after another, in order, stopping at the first failure.
// The list lives in its own file because a single npm script holding every author passed the shell's 128 KB limit.
// Usage: node build/run-authors.mjs [first-line-to-run]
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const list = fs.readFileSync(path.join(root, 'build/authors.txt'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const from = Math.max(0, (parseInt(process.argv[2], 10) || 1) - 1);
for (let i = from; i < list.length; i++) {
  const r = spawnSync(process.execPath, [list[i]], { cwd: root, stdio: 'inherit' });
  if (r.status !== 0) { console.error(`author ${i + 1}/${list.length} failed: ${list[i]} (exit ${r.status ?? r.signal})`); process.exit(r.status || 1); }
}
console.log(`ran ${list.length - from} authors`);
