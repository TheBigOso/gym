/**
 * Muscle highlight on the 3D model (GYM-07.2): the working muscles of the Studio clay body are tinted in the app's
 * orange, main muscles stronger than helping ones, brighter as they work harder through the clip.
 *
 * This file is plain logic with no three.js and no bundler imports, so the unit test (muscle-highlight.test.ts) runs it
 * directly. src/workout/model-highlight.ts joins it to the loaded model.
 *
 * The data:
 *  - src/data/muscle-masks.json (scripts/make-muscle-masks.mjs): which body vertices belong to each rig muscle and how
 *    strongly, worked out by the library's own code (src/athlete.js). The models carry no muscle data themselves.
 *  - src/data/muscle-activation.json (scripts/make-muscle-activation.py): per exercise, the muscles of its Working
 *    muscles card (main or helping, with the side from the library) and their activation curves from build/meta.
 * An exercise with no entry, or a model whose body is not the one the masks were made from, is left untouched.
 */

/** How strongly a muscle is tinted at full effort: main muscles fully, helping ones a bit over half. */
export const ROLE_STRENGTH = { main: 1, helper: 0.55 } as const;
/** The share of the tint a muscle keeps at rest; the rest comes with effort. Above the helper strength, so a main
 * muscle at rest is still stronger than a helping one at full effort. */
export const REST_SHARE = 0.6;
/** The most a vertex is tinted (1 would flatten the clay shading under plain orange). */
export const MAX_TINT = 0.95;
/** Mask weights are boosted so a muscle reads as one solid patch with a soft edge, not a faint gradient. */
const MASK_BOOST = 1.5;
/** The level of a card muscle the library gives no curve for. */
export const STEADY_LEVEL = 0.6;
/** Levels are compared in steps of this size, so the colours are only re-sent to the GPU when the tint visibly changes. */
const STEP = 1 / 48;

export type Role = keyof typeof ROLE_STRENGTH;
export type ActivationFile = Record<string, { seconds: number; muscles: Record<string, [number, number[]]> }>;
export type MaskFile = { nv: number; fingerprint: number[]; masks: Record<string, string> };
export type Mask = { vertices: Uint16Array; weights: Float32Array };
export type PlanMuscle = { id: string; role: Role; level: (t: number) => number; timed: boolean };
export type Plan = { seconds: number; muscles: PlanMuscle[] };

/**
 * A monotone cubic curve through the points (Fritsch and Carlson), the same as makeTrack in the library's
 * src/engine.js, so the tint rises and falls exactly as the library player shows it. Held flat outside the points.
 */
export function makeTrack(ts: readonly number[], vs: readonly number[]): (t: number) => number {
  const n = ts.length;
  if (n === 0) return () => 0;
  if (n === 1) return () => vs[0];
  const d: number[] = [];
  const m = new Array<number>(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((vs[i + 1] - vs[i]) / (ts[i + 1] - ts[i] || 1e-9));
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const al = m[i] / d[i];
    const be = m[i + 1] / d[i];
    const hh = al * al + be * be;
    if (hh > 9) {
      const tau = 3 / Math.sqrt(hh);
      m[i] = tau * al * d[i];
      m[i + 1] = tau * be * d[i];
    }
  }
  return (t: number) => {
    if (t <= ts[0]) return vs[0];
    if (t >= ts[n - 1]) return vs[n - 1];
    let i = 0;
    while (i < n - 2 && t > ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i];
    const s = (t - ts[i]) / h;
    const s2 = s * s;
    const s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * vs[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * vs[i + 1] + (s3 - s2) * h * m[i + 1];
  };
}

/** The muscles to tint for an exercise, or undefined when it has no muscle data (then nothing changes on the model). */
export function planFor(slug: string, file: ActivationFile): Plan | undefined {
  const entry = file[slug];
  if (!entry) return undefined;
  const muscles: PlanMuscle[] = [];
  for (const [id, [code, flat]] of Object.entries(entry.muscles)) {
    const role: Role | undefined = code === 1 ? 'main' : code === 2 ? 'helper' : undefined;
    if (!role) continue;
    const ts: number[] = [];
    const vs: number[] = [];
    for (let k = 0; k + 1 < flat.length; k += 2) {
      ts.push(flat[k]);
      vs.push(flat[k + 1]);
    }
    const track = ts.length ? makeTrack(ts, vs) : () => STEADY_LEVEL;
    muscles.push({ id, role, timed: ts.length > 1, level: (t) => Math.max(0, Math.min(1, track(t))) });
  }
  return muscles.length ? { seconds: entry.seconds, muscles } : undefined;
}

/**
 * How strongly a muscle is tinted at time t (0 to 1): as in the library player it rises with effort (there 0.3 at rest
 * to 1), here REST_SHARE at rest to 1, times the role strength, so a helping muscle at full effort stays weaker than a
 * main one at rest.
 */
export function strengthAt(muscle: PlanMuscle, t: number): number {
  return ROLE_STRENGTH[muscle.role] * (REST_SHARE + (1 - REST_SHARE) * muscle.level(t));
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_INDEX = new Map([...B64].map((c, i) => [c, i]));

/** Plain base64 to bytes (no atob, so it runs the same on every phone engine and in Node). */
export function fromBase64(text: string): Uint8Array {
  const clean = text.replace(/=+$/, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let bits = 0;
  let value = 0;
  let o = 0;
  for (const c of clean) {
    const v = B64_INDEX.get(c);
    if (v === undefined) throw new Error('Bad base64 in the muscle masks.');
    value = (value << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[o++] = (value >> bits) & 0xff;
    }
  }
  return out;
}

/** One muscle's mask: vertex numbers (u16, little endian) then weights (u8), as make-muscle-masks.mjs packs them. */
export function decodeMask(text: string): Mask {
  const bytes = fromBase64(text);
  const count = bytes.length / 3;
  const vertices = new Uint16Array(count);
  const weights = new Float32Array(count);
  for (let k = 0; k < count; k++) {
    vertices[k] = bytes[k * 2] | (bytes[k * 2 + 1] << 8);
    weights[k] = bytes[count * 2 + k] / 255;
  }
  return { vertices, weights };
}

/** The same few sums make-muscle-masks.mjs stores, from a body's positions in metres. */
export function fingerprintOf(position: ArrayLike<number>, nv: number): number[] {
  const sum = [0, 0, 0];
  for (let v = 0; v < nv; v += 97) for (let k = 0; k < 3; k++) sum[k] += position[v * 3 + k];
  return sum.map((s) => Math.round(s * 1e4) / 1e4);
}

/** True when a loaded body is the one the masks were made from (same vertex count and positions). */
export function bodyMatches(position: ArrayLike<number>, count: number, file: MaskFile): boolean {
  if (count !== file.nv || position.length < count * 3) return false;
  const mine = fingerprintOf(position, count);
  return mine.every((v, i) => Math.abs(v - file.fingerprint[i]) < 1e-3);
}

export type Tinter = {
  /** Re-tints for time t (seconds into the clip) with the highlight on or off. True when the colours changed. */
  update: (t: number, on: boolean) => boolean;
  /** How many vertices the plan can tint (0 means nothing to show). */
  vertexCount: number;
  /** The tint of each vertex at the last update (0 to 1), for tests. */
  tint: Float32Array;
};

/**
 * Builds the tinter for one model. `base` is the body's own colours (r, g, b per vertex, never changed), `out` the
 * colours drawn (changed in place), `color` the highlight colour in the same colour space, `stride` the numbers per
 * vertex in both arrays (3 or 4).
 */
export function makeTinter(plan: Plan, file: MaskFile, base: ArrayLike<number>, out: { [i: number]: number }, color: readonly [number, number, number], stride = 3): Tinter {
  const masks = plan.muscles.map((muscle) => (file.masks[muscle.id] ? decodeMask(file.masks[muscle.id]) : null));
  const touched = new Set<number>();
  for (const mask of masks) if (mask) for (const v of mask.vertices) touched.add(v);
  const vertices = [...touched].sort((a, b) => a - b);
  const tint = new Float32Array(file.nv);
  let last: string | null = null;
  return {
    vertexCount: vertices.length,
    tint,
    update(t, on) {
      const levels = plan.muscles.map((muscle, i) => (on && masks[i] ? Math.round(strengthAt(muscle, t) / STEP) * STEP : 0));
      const key = levels.join(',');
      if (key === last) return false;
      last = key;
      for (const v of vertices) tint[v] = 0;
      levels.forEach((level, i) => {
        const mask = masks[i];
        if (!mask || level <= 0) return;
        for (let k = 0; k < mask.vertices.length; k++) {
          const v = mask.vertices[k];
          const w = Math.min(1, mask.weights[k] * MASK_BOOST) * level;
          if (w > tint[v]) tint[v] = w;
        }
      });
      for (const v of vertices) {
        const k = Math.min(1, tint[v]) * MAX_TINT;
        const o = v * stride;
        for (let c = 0; c < 3; c++) out[o + c] = base[o + c] * (1 - k) + color[c] * k;
      }
      return true;
    },
  };
}
