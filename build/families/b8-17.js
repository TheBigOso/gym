// Batch 8, package b8-17: remix helpers. Most exercises of this package are alternating, one-arm or regripped versions of
// modules already in the library, so they are built from a source module's poses (arms re-combined channel by channel,
// the body kept), never by editing the source:
//  - alt:      alternating arms. The right arm runs the source rep while the left holds the rest pose, then the left runs
//              it (right-arm channels mirrored onto the left, as b4-shoulders2.combine). Body from the rest pose.
//  - one:      one arm works (right), the left arm is set to a fixed free-arm pose (placeLeft) and drops its dumbbell.
//  - pronAdd:  regrip by turning the forearm (wrist pron channel: 0 palm up/forward, 90 thumb up, 175 palm down).
//  - timeline / activation / guides for the alternating loop are derived from the source module.
//  - scan:     whole-loop report (floor, dumbbell floor, dumbbell-to-body clearance, channel jumps, planted slide).
const fs = require('fs');
const path = require('path');
const L = require('../lib');
const { R, V, Q, r1, clone } = L;
const F = require('./b3-shoulders');
const S2 = require('./b4-shoulders2');
const D = require('./dumbbell');

const EXD = path.join(__dirname, '../../src/exercises'), MD = path.join(__dirname, '../meta');
const loadEx = (id) => JSON.parse(fs.readFileSync(`${EXD}/${id}.json`, 'utf8'));
const loadMeta = (id) => JSON.parse(fs.readFileSync(`${MD}/${id}.json`, 'utf8'));
const ARMJ = ['sc', 'shoulder', 'elbow', 'wrist'];
const mz = (v) => (v ? [v[0], v[1], -v[2]] : v);
const f3 = (t) => +t.toFixed(3);

// piecewise-linear value of an activation curve [[t, v], ...]
function curveAt(c, t) {
  if (!c || !c.length) return 0;
  if (t <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) if (t <= c[i][0]) { const [t0, v0] = c[i - 1], [t1, v1] = c[i]; return t1 > t0 ? v0 + ((v1 - v0) * (t - t0)) / (t1 - t0) : v1; }
  return c[c.length - 1][1];
}
// source keyframes in [ta, tb] (times relative to ta); the window must start and end on keyframes
function repKeys(src, ta, tb) {
  const k = src.keyframes.filter((x) => x.t >= ta - 1e-6 && x.t <= tb + 1e-6).map((x) => ({ t: f3(x.t - ta), name: x.pose }));
  if (!k.length || k[0].t > 1e-6 || Math.abs(k[k.length - 1].t - (tb - ta)) > 1e-6) throw new Error(`window ${ta}-${tb} not on keyframes: ${JSON.stringify(src.keyframes.map((x) => x.t))}`);
  return k;
}
const copyArm = (dst, src, from, to) => { for (const j of ARMJ) if (src.ch[`${j}_${from}`]) dst.ch[`${j}_${to}`] = clone(src.ch[`${j}_${from}`]); return dst; };
// angle continuity of a pose against a reference pose (all channels but shoulder elevation)
function unwrapTo(p, ref) {
  for (const j in p.ch) for (const c in p.ch[j]) { if (c === 'elev') continue; const v = p.ch[j][c], r = ref && ref.ch[j] && ref.ch[j][c]; if (typeof v === 'number' && typeof r === 'number') p.ch[j][c] = r1(v + 360 * Math.round((r - v) / 360)); }
  return p;
}

/* ---------------- alternating arms ---------------- */
// opt: { ta, tb, setup, gap, end, arm(pose, name) -> pose (regrip etc., right arm), restName }
function alt(src, opt) {
  const keys = repKeys(src, opt.ta, opt.tb), restName = opt.restName || keys[0].name;
  const A = (n) => (opt.arm ? opt.arm(clone(src.poses[n]), n) : clone(src.poses[n]));
  const body = opt.body ? opt.body(clone(src.poses[restName])) : clone(src.poses[restName]);
  const rest = A(restName), poses = { rest: S2.combine(body, rest, rest) };
  const names = [...new Set(keys.map((k) => k.name))].filter((n) => n !== restName);
  for (const n of names) { const a = A(n); poses[`R_${n}`] = S2.combine(body, a, rest); poses[`L_${n}`] = S2.combine(body, rest, a); }
  const w = f3(opt.tb - opt.ta), setup = opt.setup ?? 0.6, gap = opt.gap ?? 0.3, end = opt.end ?? 0.6;
  const tR = setup, tL = f3(setup + w + gap), Dur = f3(tL + w + end);
  const kf = [{ t: 0, pose: 'rest' }];
  for (const [s, t0] of [['R', tR], ['L', tL]]) for (const k of keys) kf.push({ t: f3(t0 + k.t), pose: k.name === restName ? 'rest' : `${s}_${k.name}` });
  kf.push({ t: Dur, pose: 'rest' });
  const keyframes = []; for (const k of kf) { if (keyframes.length && Math.abs(keyframes[keyframes.length - 1].t - k.t) < 1e-6) { keyframes[keyframes.length - 1] = k; continue; } keyframes.push(k); }
  return { poses, keyframes, D: Dur, tR, tL, w, ta: opt.ta, tb: opt.tb };
}
// alternating timeline from the source phases inside the window; cue texts from `cues` (keys: setup, switch, reset and the
// source phase ids; '{side}' and '{other}' are replaced by right/left)
function altTimeline(src, A, cues, labels = {}) {
  const phases = [], cueList = [];
  const add = (id, label, start, end, breath, text) => { const cid = `c${cueList.length + 1}`; phases.push({ id, label, start: f3(start), end: f3(end), breath, cue: cid }); cueList.push({ id: cid, phase: id, text }); };
  add('setup', labels.setup || 'Set up', 0, A.tR, 'natural', cues.setup);
  for (const [s, t0, side, other] of [['R', A.tR, 'right', 'left'], ['L', A.tL, 'left', 'right']]) {
    for (const p of src.timeline.phases) {
      const a = Math.max(p.start, A.ta), b = Math.min(p.end, A.tb); if (b - a < 0.05) continue;
      const txt = (cues[p.id] || p.label).replace(/\{side\}/g, side).replace(/\{other\}/g, other);
      add(`${p.id}${s}`, `${labels[p.id] || p.label} (${side})`, t0 + a - A.ta, t0 + b - A.ta, p.breath, txt);
    }
    if (s === 'R' && A.tL - (A.tR + A.w) > 0.05) add('switch', labels.switch || 'Switch arms', A.tR + A.w, A.tL, 'natural', cues.switch);
  }
  add('reset', labels.reset || 'Reset', A.tL + A.w, A.D, 'natural', cues.reset);
  // stretch the first and last phases onto the exact ends
  phases[0].start = 0; phases[phases.length - 1].end = A.D;
  return { timeline: { duration: A.D, fps: 60, loop: true, interpolation: src.timeline.interpolation || 'monotoneCubic', phases }, cues: cueList };
}
// alternating activation: sided muscles follow the source curve in their own window, baseline elsewhere
function altActivation(srcAct, A) {
  const act = {}, keys = new Set(Object.keys(srcAct));
  for (const m of [...keys]) if (/_r$/.test(m) && !keys.has(m.replace(/_r$/, '_l'))) srcAct[m.replace(/_r$/, '_l')] = srcAct[m];
  for (const [m, c] of Object.entries(srcAct)) {
    const side = /_r$/.test(m) ? 'r' : /_l$/.test(m) ? 'l' : null, b = curveAt(c, A.ta);
    const inner = c.filter(([t]) => t > A.ta + 1e-6 && t < A.tb - 1e-6).map(([t]) => t);
    const pts = [[0, b]];
    for (const [s, t0] of [['r', A.tR], ['l', A.tL]]) {
      const on = !side || side === s;
      for (const t of [A.ta, ...inner, A.tb]) pts.push([f3(t0 + t - A.ta), +(on ? curveAt(c, t) : b).toFixed(3)]);
    }
    pts.push([A.D, b]);
    const out = []; for (const p of pts) { if (out.length && Math.abs(out[out.length - 1][0] - p[0]) < 1e-6) { out[out.length - 1] = p; continue; } out.push(p); }
    act[m] = out;
  }
  return act;
}
const altGuides = (guides, A) => (guides || []).map((g) => { const o = clone(g); if (o.from != null) o.from = f3(A.tR + Math.max(0, o.from - A.ta)); if (o.to != null) o.to = f3(Math.min(A.tR + A.w, A.tR + Math.max(0, o.to - A.ta))); return o; });

/* ---------------- one arm, free left arm ---------------- */
// left hand placed at world targets on a body symmetric about z = 0 (solved as the right arm on mirrored targets, copied)
function placeLeft(pose, { wrist, palm, thumb, elbow, wElbow = 1, guess, wristFlex = 0 }) {
  const q = F.solveArm(pose, { wrist: mz(wrist), palm: mz(palm), thumb: mz(thumb), elbow: mz(elbow), wElbow, guess, wristFlex, wPalm: 3, wThumb: 3 });
  const err = q.__err; const p = copyArm(clone(pose), q, 'r', 'l'); p.__err = err; return p;
}
const setLeftFrom = (p, armPose) => copyArm(p, armPose, 'l', 'l');
// muscles: drop the left-side prime movers for a one-arm version (stabilizers kept)
function oneMuscles(m) {
  const o = clone(m); for (const k of ['target', 'synergist', 'lengthened']) if (o[k]) o[k] = o[k].filter((x) => !/_l$/.test(x));
  return o;
}
function oneActivation(act, muscles) {
  const keep = new Set([...(muscles.target || []), ...(muscles.synergist || []), ...(muscles.stabilizer || []), ...(muscles.lengthened || [])]);
  const o = {}; for (const [m, c] of Object.entries(act)) { if (/_l$/.test(m) && !keep.has(m)) continue; o[m] = c; }
  return o;
}

/* ---------------- grip ---------------- */
function pronAdd(p, d, sides = ['r', 'l']) { for (const s of sides) if (p.ch[`wrist_${s}`]) p.ch[`wrist_${s}`].pron = r1(Math.max(-15, Math.min(175, p.ch[`wrist_${s}`].pron + d))); return p; }
function pronSet(p, v, sides = ['r', 'l']) { for (const s of sides) if (p.ch[`wrist_${s}`]) p.ch[`wrist_${s}`].pron = r1(v); return p; }

/* ---------------- checks ---------------- */
const BODY = L.rig.shapes.filter((s) => !/^(eye|brow)/.test(s.id));
// whole loop: floor, dumbbell floor, dumbbell-body clearance (own hand/forearm/thumb skipped, `skip` regexp of shape ids
// skipped too), channel jumps between samples, planted slide
function scan(ex, { held = ['r', 'l'], skip = null, N = 240, size } = {}) {
  const tl = R.buildTimeline(ex), Dur = ex.timeline.duration, planted = (ex.checks && ex.checks.plantedContacts) || [];
  const out = { floor: { y: 1e9 }, dbFloor: { y: 1e9 }, clear: { d: 1e9 }, jump: { v: 0 }, slide: 0 };
  let prev = null;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * Dur, pz = tl.pose(t), W = R.evalPose(L.rig, pz, ex.contacts);
    const f = L.shapeMinY(W); if (f.y < out.floor.y) out.floor = { y: r1(f.y), id: f.id, t: f3(t) };
    for (const s of held) {
      const y = D.dumbbellMinY(W, s, 'handle', size); if (y < out.dbFloor.y) out.dbFloor = { y: r1(y), s, t: f3(t) };
      const pts = F.dbPoints(W, s);
      for (const sh of BODY) {
        if (new RegExp(`^(hand|thumb|forearm)_${s}$`).test(sh.id) || (skip && skip.test(sh.id))) continue;
        for (const p of pts) { const d = F.shapeDist(W, sh, p); if (d < out.clear.d) out.clear = { d: r1(d), what: `db${s}-${sh.id}`, t: f3(t) }; }
      }
    }
    for (const id of planted) { const k = pz.ik && pz.ik[id]; if (!k || (k.weight ?? 1) < 0.999) continue; const c = ex.contacts.find((x) => x.id === id); out.slide = Math.max(out.slide, V.len(V.sub(W[c.chain[2]].p, k.target))); }
    if (prev) for (const j in pz.ch) for (const c in pz.ch[j]) { const v = Math.abs(pz.ch[j][c] - ((prev.ch[j] || {})[c] ?? pz.ch[j][c])); if (v > out.jump.v) out.jump = { v: r1(v), k: `${j}.${c}`, t: f3(t) }; }
    prev = pz;
  }
  out.slide = +out.slide.toFixed(3);
  return out;
}
// measure range around the loop's peak for the module's measure (verify.mjs definitions)
function measurePeak(ex) {
  const tl = R.buildTimeline(ex), m = ex.checks.measure.name, W0 = R.evalPose(L.rig, tl.pose(0), ex.contacts); let peak = -1e9;
  for (let i = 0; i <= 400; i++) {
    const pz = tl.pose((i / 400) * ex.timeline.duration), W = R.evalPose(L.rig, pz, ex.contacts); let v;
    if (m === 'trunkFlexion') v = V.angle(V.sub(W.neck_c7.p, W.pelvis.p), [0, 1, 0]);
    else if (m === 'hipFlexion') v = Math.max(pz.ch.hip_r?.flex ?? 0, pz.ch.hip_l?.flex ?? 0);
    else if (m === 'kneeFlexion') v = Math.max(R.measures(W).knee, 180 - V.angle(V.sub(W.hip_l.p, W.knee_l.p), V.sub(W.ankle_l.p, W.knee_l.p)));
    else if (m === 'rootTravel') v = V.len(V.sub(W.pelvis.p, W0.pelvis.p));
    else if (m === 'shoulderLineIncl') v = R.measures(W).shoulderLineIncl;
    peak = Math.max(peak, v);
  }
  return peak;
}
function setMeasure(ex, margin = 4) { const p = measurePeak(ex); ex.checks.measure = Object.assign({}, ex.checks.measure, { min: Math.floor(p - margin), max: Math.ceil(p + margin) }); return r1(p); }
function gate(id, rep, { floor = -0.3, dbFloor = 0, clear = -0.5, jump = 25, slide = 0.05 } = {}) {
  const bad = [];
  if (rep.floor.y < floor) bad.push(`body below the floor ${JSON.stringify(rep.floor)}`);
  if (rep.dbFloor.y < dbFloor) bad.push(`dumbbell below the floor ${JSON.stringify(rep.dbFloor)}`);
  if (rep.clear.d < clear) bad.push(`dumbbell into the body ${JSON.stringify(rep.clear)}`);
  if (rep.jump.v > jump) bad.push(`channel jump ${JSON.stringify(rep.jump)}`);
  if (rep.slide > slide) bad.push(`planted slide ${rep.slide}`);
  if (bad.length) { console.error(`FAIL ${id}: ${bad.join('; ')}`); process.exitCode = 1; }
}

module.exports = { loadEx, loadMeta, curveAt, repKeys, copyArm, unwrapTo, alt, altTimeline, altActivation, altGuides, placeLeft, setLeftFrom, oneMuscles, oneActivation, pronAdd, pronSet, scan, measurePeak, setMeasure, gate, mz, f3, ARMJ };
