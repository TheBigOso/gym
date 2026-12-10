/// <reference types="node" />
/**
 * Unit test for the muscle highlight (GYM-07.2). Run from gymbro/ with:  python3 scripts/check-muscle-highlight.py
 * (it compiles this file and muscle-highlight.ts to plain JavaScript and runs `node --test`). It reads the data files
 * and one bundled model directly, so it needs no bundler and no browser.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import {
  bodyMatches,
  decodeMask,
  fromBase64,
  makeTinter,
  makeTrack,
  MAX_TINT,
  planFor,
  ROLE_STRENGTH,
  strengthAt,
  type ActivationFile,
  type MaskFile,
  type Plan,
} from './muscle-highlight';

const app = process.env.GYM_APP ?? join(process.cwd());
const read = (path: string) => JSON.parse(readFileSync(join(app, path), 'utf8'));
const activation: ActivationFile = read('src/data/muscle-activation.json');
const masks: MaskFile = read('src/data/muscle-masks.json');
type Row = { slug: string; main: string[]; helpers: string[] };
const rows: Row[] = [...read('src/data/top50.json'), ...read('src/data/top250-next.json')];

// The plain names of scripts/make-top50.py (the Working muscles card).
const PLAIN: Record<string, string> = {
  pec: 'Chest', ant_deltoid: 'Front shoulders', lat_deltoid: 'Side shoulders', post_deltoid: 'Rear shoulders',
  triceps: 'Triceps', biceps: 'Biceps', forearm_flexors: 'Forearms', forearm_extensors: 'Forearms',
  lats: 'Lats', rhomboids_midtrap: 'Upper back', upper_traps: 'Upper traps', infraspinatus: 'Rotator cuff',
  serratus: 'Serratus', spinal_extensors: 'Lower back', core: 'Abs', obliques: 'Obliques',
  glute_max: 'Glutes', glute_med: 'Side glutes', quads: 'Quads', hamstrings: 'Hamstrings',
  adductors: 'Inner thighs', hip_flexors: 'Hip flexors', calves: 'Calves',
};
const plainOf = (id: string) => PLAIN[id.replace(/_[rl]$/, '')];

/** The body positions of a glb's 'reprig_body' primitive. */
function glbBody(file: string): { count: number; position: Float32Array } {
  const buf = readFileSync(file);
  const length = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + length).toString('utf8'));
  const bin = buf.subarray(20 + length + 8);
  const material = json.materials.findIndex((m: { name?: string }) => m.name === 'reprig_body');
  for (const mesh of json.meshes) {
    for (const p of mesh.primitives) {
      if (p.material !== material) continue;
      const a = json.accessors[p.attributes.POSITION];
      const view = json.bufferViews[a.bufferView];
      const offset = (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
      const stride = view.byteStride ?? 12;
      const position = new Float32Array(a.count * 3);
      for (let v = 0; v < a.count; v++) for (let k = 0; k < 3; k++) position[v * 3 + k] = bin.readFloatLE(offset + v * stride + k * 4);
      return { count: a.count, position };
    }
  }
  throw new Error('no body in ' + file);
}

test('the curve passes through its points, holds flat outside them and never overshoots', () => {
  const ts = [0, 1, 2, 3, 4];
  const vs = [0.1, 0.9, 0.9, 0.2, 0.1];
  const f = makeTrack(ts, vs);
  ts.forEach((t, i) => assert.ok(Math.abs(f(t) - vs[i]) < 1e-9, `at ${t}`));
  assert.equal(f(-1), 0.1);
  assert.equal(f(9), 0.1);
  for (let t = 0; t <= 4; t += 0.05) {
    const v = f(t);
    assert.ok(v >= 0.1 - 1e-9 && v <= 0.9 + 1e-9, `overshoot ${v} at ${t}`);
  }
  // Flat between two equal points (a hold stays a hold).
  for (let t = 1; t <= 2; t += 0.1) assert.ok(Math.abs(f(t) - 0.9) < 1e-9);
});

test('every top 250 exercise has muscle data, and an exercise without data gets no plan', () => {
  for (const row of rows) assert.ok(planFor(row.slug, activation), `${row.slug} has no plan`);
  assert.equal(planFor('not-an-exercise', activation), undefined);
  assert.equal(planFor('x', { x: { seconds: 2, muscles: {} } }), undefined);
});

test('the tinted muscles are exactly the Working muscles card: main as main, helping as helping', () => {
  for (const row of rows) {
    const plan = planFor(row.slug, activation) as Plan;
    const main = new Set(plan.muscles.filter((m) => m.role === 'main').map((m) => plainOf(m.id)));
    const helper = new Set(plan.muscles.filter((m) => m.role === 'helper').map((m) => plainOf(m.id)));
    assert.deepEqual([...main].sort(), [...new Set(row.main)].sort(), `${row.slug} main`);
    assert.deepEqual([...helper].sort(), [...new Set(row.helpers)].sort(), `${row.slug} helping`);
  }
});

test('a one-arm exercise tints only the working side; a two-sided one tints both', () => {
  const row = planFor('one-arm-dumbbell-row', activation) as Plan;
  assert.ok(row.muscles.some((m) => m.id === 'lats_r'));
  assert.ok(!row.muscles.some((m) => m.id.endsWith('_l')));
  const bench = planFor('barbell-bench-press', activation) as Plan;
  assert.ok(bench.muscles.some((m) => m.id === 'pec_r') && bench.muscles.some((m) => m.id === 'pec_l'));
});

test('main muscles are stronger than helping ones, and the level follows the clip', () => {
  const plan = planFor('barbell-bench-press', activation) as Plan;
  const pec = plan.muscles.find((m) => m.id === 'pec_r')!;
  const serratus = plan.muscles.find((m) => m.id === 'serratus_r')!;
  assert.ok(pec.timed && serratus.timed);
  let low = Infinity;
  let high = -Infinity;
  for (let t = 0; t <= plan.seconds; t += 0.1) {
    const s = strengthAt(pec, t);
    low = Math.min(low, s);
    high = Math.max(high, s);
    assert.ok(strengthAt(serratus, t) <= ROLE_STRENGTH.helper + 1e-9, 'a helper never passes its strength');
    assert.ok(strengthAt(pec, t) > ROLE_STRENGTH.helper, 'the main muscle is stronger than any helper at every moment');
  }
  assert.ok(high - low > 0.15, `the bench press pec tint should rise and fall through the clip (${low} to ${high})`);
});

test('the masks decode, cover every muscle the data names and only real vertices', () => {
  assert.deepEqual([...fromBase64('AAEC/w==')], [0, 1, 2, 255]);
  const used = new Set(Object.values(activation).flatMap((e) => Object.keys(e.muscles)));
  for (const id of used) {
    assert.ok(masks.masks[id], `no mask for ${id}`);
    const mask = decodeMask(masks.masks[id]);
    assert.ok(mask.vertices.length > 20, `${id} mask has ${mask.vertices.length} vertices`);
    for (const v of mask.vertices) assert.ok(v < masks.nv);
    for (const w of mask.weights) assert.ok(w > 0 && w <= 1);
  }
});

test('the bundled models are the body the masks were made from; another body is refused', () => {
  const body = glbBody(join(app, 'assets/models/barbell-bench-press.glb'));
  assert.ok(bodyMatches(body.position, body.count, masks));
  const moved = body.position.slice();
  moved[0] += 0.5;
  assert.ok(!bodyMatches(moved, body.count, masks));
  assert.ok(!bodyMatches(body.position.subarray(0, 300), 100, masks));
});

test('the tint: orange on the working muscles, nothing elsewhere, off restores the clay, updates only on change', () => {
  const plan = planFor('barbell-bench-press', activation) as Plan;
  const nv = masks.nv;
  const base = new Float32Array(nv * 3).fill(0.5);
  const out = base.slice();
  const orange: [number, number, number] = [1, 0.2, 0];
  const tinter = makeTinter(plan, masks, base, out, orange);
  assert.ok(tinter.vertexCount > 100);
  const peak = plan.muscles.find((m) => m.id === 'pec_r')!;
  // The moment the pec works hardest, and the moment it works least.
  let tHigh = 0;
  let tLow = 0;
  for (let t = 0; t <= plan.seconds; t += 0.05) {
    if (peak.level(t) > peak.level(tHigh)) tHigh = t;
    if (peak.level(t) < peak.level(tLow)) tLow = t;
  }
  assert.equal(tinter.update(tHigh, true), true);
  assert.equal(tinter.update(tHigh, true), false, 'no change, no update');
  const pecMask = decodeMask(masks.masks.pec_r);
  const serMask = decodeMask(masks.masks.serratus_r);
  // The strongest tint on a muscle's own full-weight vertices (not shared with the other muscle).
  const strongest = (mask: { vertices: Uint16Array; weights: Float32Array }, other: { vertices: Uint16Array }) => {
    const shared = new Set(other.vertices);
    let best = 0;
    for (let k = 0; k < mask.vertices.length; k++) if (mask.weights[k] === 1 && !shared.has(mask.vertices[k])) best = Math.max(best, tinter.tint[mask.vertices[k]]);
    return best;
  };
  const pecHigh = strongest(pecMask, serMask);
  assert.ok(pecHigh > strongest(serMask, pecMask), 'main (pec) tinted stronger than helping (serratus)');
  const v = pecMask.vertices[pecMask.weights.indexOf(1)];
  assert.ok(out[v * 3] > 0.5 && out[v * 3 + 2] < 0.5, 'a full pec vertex turns orange');
  assert.ok(out[v * 3] <= 0.5 * (1 - MAX_TINT) + MAX_TINT + 1e-6, 'never past the strongest tint');
  // Vertices outside every mask keep the clay colour.
  const touched = new Set<number>();
  for (const m of plan.muscles) for (const x of decodeMask(masks.masks[m.id]).vertices) touched.add(x);
  for (let i = 0; i < nv; i += 13) if (!touched.has(i)) assert.equal(out[i * 3], 0.5);
  tinter.update(tLow, true);
  assert.ok(strongest(pecMask, serMask) < pecHigh, 'the pec tint drops when it works less');
  tinter.update(tHigh, false);
  assert.deepEqual(out, base, 'off gives back the clay colours exactly');
});

test('four numbers per vertex (rgba colours) are tinted in the right places', () => {
  const plan: Plan = { seconds: 1, muscles: [{ id: 'calves_r', role: 'main', timed: false, level: () => 1 }] };
  const base = new Float32Array(masks.nv * 4).fill(0.5);
  const out = base.slice();
  makeTinter(plan, masks, base, out, [1, 0, 0], 4).update(0, true);
  const mask = decodeMask(masks.masks.calves_r);
  const v = mask.vertices[mask.weights.indexOf(1)];
  assert.ok(out[v * 4] > 0.9 && out[v * 4 + 1] < 0.2);
  assert.equal(out[v * 4 + 3], 0.5, 'alpha untouched');
});
