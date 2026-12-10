/**
 * Makes src/data/muscle-masks.json (GYM-07.2): which vertices of the Studio clay body belong to each rig muscle, and
 * how strongly, so the 3D player can tint the working muscles.
 *
 * The library's models (exports/<slug>.glb) carry no muscle data: the body is one skinned mesh with three flat vertex
 * colours. The library player works the masks out at run time in src/athlete.js (buildAthlete: "muscles: per-vertex
 * weights for each RepRig muscle id"), from the character in src/character/studio-clay.json. This script runs that same
 * code once, with the default (male) character every exported model uses, and stores the result. The exporter
 * (src/player.js exportGLB) writes the same mesh, so the vertex order is the same: the player checks the vertex count
 * and the stored fingerprint before it tints anything.
 *
 * Run from gymbro/ (needs the repo's src/athlete.js, src/engine.js, src/character/ and src/rig.json in the checkout):
 *   node scripts/make-muscle-masks.mjs [path/to/a/model.glb ...]
 * The models named are checked against the masks (vertex count and fingerprint); with none, assets/models/*.glb are.
 */

import { Buffer } from 'node:buffer';
import { mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import vm from 'node:vm';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const repo = join(app, '..');

// The library code is plain JavaScript that imports 'three'. Run it from a scratch folder that sees the app's three.
const scratch = mkdtempSync(join(tmpdir(), 'muscle-masks-'));
try {
  symlinkSync(join(app, 'node_modules'), join(scratch, 'node_modules'), 'dir');
  writeFileSync(join(scratch, 'athlete.mjs'), readFileSync(join(repo, 'src/athlete.js'), 'utf8'));
  vm.runInThisContext(readFileSync(join(repo, 'src/engine.js'), 'utf8'), { filename: 'engine.js' });
  const { loadCharacter, buildAthlete } = await import(pathToFileURL(join(scratch, 'athlete.mjs')).href);
  const rigJson = JSON.parse(readFileSync(join(repo, 'src/rig.json'), 'utf8'));
  const character = JSON.parse(readFileSync(join(repo, 'src/character/studio-clay.json'), 'utf8'));
  const rig = globalThis.RepRig.buildRig(rigJson);
  const loaded = loadCharacter(character);
  const variant = loaded.variant(character.default || 'm');
  const athlete = buildAthlete(loaded.sh, variant.ch, variant.pos, rig, variant.look);
  const position = athlete.mesh.geometry.attributes.position.array;
  const nv = loaded.sh.nv;

  // Masks: per muscle id, vertex numbers (u16, little endian) then weights (u8, 0..255), in base64.
  const masks = {};
  for (const id of Object.keys(athlete.muscles).sort()) {
    const pairs = athlete.muscles[id];
    const count = pairs.length / 2;
    const bytes = new Uint8Array(count * 3);
    const view = new DataView(bytes.buffer);
    for (let k = 0; k < count; k++) {
      view.setUint16(k * 2, pairs[k * 2], true);
      bytes[count * 2 + k] = Math.round(Math.min(1, pairs[k * 2 + 1]) * 255);
    }
    masks[id] = Buffer.from(bytes).toString('base64');
  }
  const fp = fingerprint(position, nv);
  const out = { note: 'Made by scripts/make-muscle-masks.mjs from src/athlete.js (GYM-07.2). Do not edit by hand.', character: character.id, variant: character.default || 'm', nv, fingerprint: fp, masks };
  writeFileSync(join(app, 'src/data/muscle-masks.json'), JSON.stringify(out) + '\n');
  console.log(`muscle-masks.json: ${Object.keys(masks).length} muscles, ${nv} vertices, fingerprint ${fp.join(', ')}`);

  // Check the models: same vertex count and the same body positions (in metres) as the masks were made from.
  const files = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(join(app, 'assets/models')).filter((f) => f.endsWith('.glb')).map((f) => join(app, 'assets/models', f));
  let bad = 0;
  for (const file of files) {
    const body = glbBody(readFileSync(file));
    const ok = body && body.count === nv && fingerprint(body.position, nv).every((v, i) => Math.abs(v - fp[i]) < 1e-3);
    if (!ok) {
      bad++;
      console.log(`MISMATCH ${file}`);
    }
  }
  console.log(`models checked: ${files.length}, mismatched: ${bad}`);
  if (bad) process.exitCode = 1;
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

/**
 * A few numbers that tell this body apart: the sums of x, y and z over vertices 0, 97, 194 and so on, in metres,
 * rounded to 4 places. src/exercises/muscle-highlight.ts works out the same from the loaded model.
 */
function fingerprint(position, nv) {
  const sum = [0, 0, 0];
  for (let v = 0; v < nv; v += 97) for (let k = 0; k < 3; k++) sum[k] += position[v * 3 + k];
  return sum.map((s) => Math.round(s * 1e4) / 1e4);
}

/** The body mesh of a glb: the primitive with material 'reprig_body'; its vertex count and positions. */
function glbBody(buf) {
  const jsonLength = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLength).toString('utf8'));
  const bin = buf.subarray(20 + jsonLength + 8);
  const material = (json.materials || []).findIndex((m) => m.name === 'reprig_body');
  for (const mesh of json.meshes || []) {
    for (const p of mesh.primitives) {
      if (p.material !== material) continue;
      const a = json.accessors[p.attributes.POSITION];
      const view = json.bufferViews[a.bufferView];
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0);
      const stride = view.byteStride || 12;
      const position = new Float32Array(a.count * 3);
      for (let v = 0; v < a.count; v++) for (let k = 0; k < 3; k++) position[v * 3 + k] = bin.readFloatLE(offset + v * stride + k * 4);
      return { count: a.count, position };
    }
  }
  return null;
}
