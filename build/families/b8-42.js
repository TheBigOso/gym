// Batch 8 package b8-42 helpers (barbell and dumbbell variants). Most exercises on this list are close variants of modules
// already in the library: another bar position (front rack, back rack, overhead), a pause, a different grip, one arm at a
// time, another bench. The source author is run with L.write intercepted (b7-09 capture), the captured module is edited
// (arms re-solved onto the new bar position, keys added or retimed) and re-checked (floor, planted contacts, joint limits,
// bar grip width and clearance, measure range), then written under the new id. Nothing in the source authors or their
// families is changed.
const L = require('../lib');
const { R, V, Q, rig, r1, clone } = L;
const D = require('./b7-09');
const S5 = require('./b5-bbsquat');
const BB = require('./barbell');
const X = require('./b5-extra');
const EQ = require('./equip');

// Arms on a high-bar back squat bar (b5-bbsquat backBar): same arm channels in every pose, the bar rides with the trunk
function backBarAll(ex, cfg = S5.HIGH_BAR) {
  const a = S5.backBar(cfg);
  for (const n of Object.keys(ex.poses)) ex.poses[n] = a.armsFn(clone(ex.poses[n]));
  ex.props = [...(ex.props || []).filter((p) => !p.attach || !/^wrist_/.test(p.attach.joint)), BB.barbellProp()];
  return a;
}
// Arms in the front rack (b5-extra frontRack), solved once on pose `from`
function frontRackAll(ex, from, opt = {}) {
  const rack = X.frontRack(ex.poses[from], Object.assign({ gw: 66, contacts: ex.contacts }, opt));
  for (const n of Object.keys(ex.poses)) ex.poses[n] = rack.apply(ex.poses[n]);
  ex.props = [...(ex.props || []).filter((p) => !p.attach || !/^wrist_/.test(p.attach.joint)), rack.prop()];
  return rack;
}
// Barbell loop gate added to a D.check report
function barGate(ex, rep, { grip = BB.GRIP, skip = /^(hand|thumb|forearm)_/, widthMax = 1.0, rest, restMin = -1.5, n = 400 } = {}) {
  const sw = X.barSweep(ex, { grip, skip, planted: [], n });
  rep.bar = { width: sw.width, floor: sw.barFloor, body: sw.barBody, at: sw.barBodyAt };
  if (sw.widthRange > widthMax) rep.bad.push(`bar grip width varies ${sw.width}`);
  if (sw.barFloor < 0) rep.bad.push(`plates through the floor ${sw.barFloor}`);
  if (sw.barBody < 0) rep.bad.push(`bar into the body ${sw.barBody} ${JSON.stringify(sw.barBodyAt)}`);
  if (rest) { const r = X.barSweep(ex, { grip, skip: rest, planted: [], n: 150 }).barBody; rep.bar.rest = r; if (r < restMin) rep.bad.push(`bar sinks into the body ${r}`); }
  return sw;
}
// Shift every time after t0 by dt (keyframes, phases, activation, guides); the loop duration stays the same, so the
// times past the end of the moving part are squeezed into the final rest.
function shiftAfter(ex, t0, dt, tEnd) {
  const Dd = ex.timeline.duration, end = tEnd ?? Dd;
  const f = (t) => (t <= t0 + 1e-9 ? t : t >= end - 1e-9 ? t : +Math.min(t + dt, end - 0.05).toFixed(3));
  for (const k of ex.keyframes) k.t = f(k.t);
  for (const p of ex.timeline.phases) { p.start = f(p.start); p.end = f(p.end); }
  for (const id of Object.keys(ex.activation)) ex.activation[id] = ex.activation[id].map(([t, v]) => [f(t), v]);
  for (const g of ex.guides || []) { if (g.from != null) g.from = f(g.from); if (g.to != null) g.to = f(g.to); }
  // drop keyframes / activation points that now coincide
  const dedupe = (arr, key) => arr.filter((x, i) => i === 0 || key(x) > key(arr[i - 1]) + 1e-6);
  ex.keyframes = dedupe(ex.keyframes, (k) => k.t);
  for (const id of Object.keys(ex.activation)) ex.activation[id] = dedupe(ex.activation[id], (a) => a[0]);
}
// Copy channels of a list of joints from one pose into another
const copyCh = (dst, src, joints) => { for (const j of joints) if (src.ch[j]) dst.ch[j] = clone(src.ch[j]); return dst; };
const ARMJ = (s) => [`sc_${s}`, `shoulder_${s}`, `elbow_${s}`, `wrist_${s}`];
// Blend the channels of two poses (same channel set), f in [0, 1]
function mixPose(a, b, f) {
  const q = clone(a);
  for (const j of Object.keys(a.ch)) if (b.ch[j]) for (const c of Object.keys(a.ch[j])) if (typeof b.ch[j][c] === 'number') q.ch[j][c] = r1(a.ch[j][c] + (b.ch[j][c] - a.ch[j][c]) * f);
  q.root.pos = a.root.pos.map((v, i) => r1(v + (b.root.pos[i] - v) * f));
  for (const k of Object.keys(a.root.rot || {})) if (b.root.rot && typeof b.root.rot[k] === 'number') q.root.rot[k] = r1(a.root.rot[k] + (b.root.rot[k] - a.root.rot[k]) * f);
  if (a.ik && b.ik) for (const id of Object.keys(a.ik)) if (b.ik[id]) { q.ik[id].target = a.ik[id].target.map((v, i) => r1(v + (b.ik[id].target[i] - v) * f)); if (a.ik[id].weight != null || b.ik[id].weight != null) q.ik[id].weight = +((a.ik[id].weight ?? 1) + ((b.ik[id].weight ?? 1) - (a.ik[id].weight ?? 1)) * f).toFixed(3); }
  return q;
}
const deg = (v) => `≈${Math.round(v)}°`;

module.exports = Object.assign({}, D, { D, S5, BB, X, EQ, backBarAll, frontRackAll, barGate, shiftAfter, copyCh, ARMJ, mixPose, deg });

// Activation curves from per-key levels: times [t0, t1, ...] and spec { muscle: [v0, v1, ...] } (one level per time)
function actCurves(times, spec) {
  const out = {};
  for (const [id, vs] of Object.entries(spec)) out[id] = times.map((t, i) => [t, vs[i]]);
  return out;
}
// Fresh timeline from [id, label, end, breath] rows (cue ids c1.. by order unless given)
function timeline(rows, { cueOf } = {}) {
  let t = 0;
  const phases = rows.map(([id, label, end, breath, cue], i) => { const p = { id, label, start: t, end, breath: breath || 'natural', cue: cue || (cueOf ? cueOf(i) : `c${i + 1}`) }; t = end; return p; });
  return { duration: t, fps: 60, loop: true, interpolation: 'monotoneCubic', phases };
}
module.exports.actCurves = actCurves;
module.exports.timeline = timeline;

// Re-time a meta (same phase count) onto new phase ends; activation keys and guides mapped piecewise-linearly by phase
function retime(m, ends, labels) {
  const a = m.timeline.phases; if (a.length !== ends.length) throw new Error('retime: phase count differs');
  const A = [0, ...a.map((p) => p.end)], B = [0, ...ends];
  const map = (t) => { for (let i = 0; i + 1 < A.length; i++) if (t <= A[i + 1] + 1e-9) { const f = A[i + 1] > A[i] ? (t - A[i]) / (A[i + 1] - A[i]) : 0; return +(B[i] + f * (B[i + 1] - B[i])).toFixed(3); } return B[B.length - 1]; };
  for (const id of Object.keys(m.activation)) m.activation[id] = m.activation[id].map(([t, v]) => [map(t), v]);
  a.forEach((p, i) => { p.start = B[i]; p.end = B[i + 1]; if (labels && labels[i]) p.label = labels[i]; });
  m.timeline.duration = B[B.length - 1];
  for (const g of m.guides || []) { if (g.from != null) g.from = map(g.from); if (g.to != null) g.to = map(g.to); }
  return m;
}
module.exports.retime = retime;

/* ---------------- standing alternate curls (after author-dumbbell-alternate-biceps-curl.js) ---------------- */
// BOT / TOP / SQZ: one arm's channels { plane, elev, flex, pron } (b3-curls setArm); g(f): forearm turn progress for a
// curl fraction f; idle: the resting arm. Uses the alternate curl meta's phase layout (rightUp ... leftDown, reset).
function altCurl(meta, { BOT, TOP, SQZ, turn = (f) => f, extra = {} }) {
  const C = require('./b3-curls');
  const up = (f, g) => { const m = C.mixArm(BOT, TOP, f); m.pron = BOT.pron + (TOP.pron - BOT.pron) * g; return m; };
  const P = { bottom: { r: BOT, l: BOT } };
  const ph = (id) => C.phase(meta, id);
  const kf = [{ t: 0, pose: 'bottom' }];
  for (const [s, o, u, tp, dn] of [['r', 'l', 'rightUp', 'rightTop', 'rightDown'], ['l', 'r', 'leftUp', 'leftTop', 'leftDown']]) {
    const set = (name, a) => { P[name] = { [s]: a, [o]: BOT }; return name; };
    const t0 = ph(u).start, t1 = ph(tp).start, t2 = ph(tp).end, t3 = ph(dn).end;
    kf.push({ t: t0, pose: 'bottom' }, { t: +(t0 + (t1 - t0) * 0.5).toFixed(2), pose: set(`${s}Up50`, up(0.5, turn(0.5))) }, { t: t1, pose: set(`${s}Top`, TOP) }, { t: t2, pose: set(`${s}Squeeze`, SQZ) },
      { t: +(t2 + (t3 - t2) * 0.4).toFixed(2), pose: set(`${s}Down60`, up(0.6, turn(0.6))) }, { t: +(t2 + (t3 - t2) * 0.75).toFixed(2), pose: set(`${s}Down25`, up(0.25, turn(0.25))) }, { t: t3, pose: 'bottom' });
  }
  kf.push({ t: meta.timeline.duration, pose: 'bottom' });
  const { contacts, poses } = C.standing(P);
  const ex = C.assemble(meta, Object.assign({ contacts, poses, keyframes: kf }, extra));
  return { ex, C, contacts, poses };
}
module.exports.altCurl = altCurl;

/* ---------------- standing barbell press (front or behind the neck) ---------------- */
// Standing base (b3-shoulders standing, feet planted) with both hands solved onto a barbell (barbell.js armsOnBar, constant
// grip width) along a press path f = 0 (bottom) ... 1 (top). opt: { GW, bottom(W) -> bar centre at the bottom, front
// (true: the bar starts in front of the throat and moves back over the head once past the face; false: behind the neck),
// topFlex, topDX (bar over the shoulder joints + dx at the top), elbowFwd (bottom elbow offset along X from under the bar),
// n (keys) }. Keys are solved from the top down (a straight-arm overhead start seeds the chain), then re-ordered.
function barPress(opt) {
  const F3 = require('./b3-shoulders');
  const B5 = require('./b5-bbpress');
  const base = F3.standing({ stance: 13, knee: 4 });
  base.pose.ch.spine_l5 = { rot: 0, flex: 1, latFlex: 0 };
  const p0 = clone(base.pose), W0 = L.fk(p0, base.contacts), S = W0.shoulder_r.p, GW = opt.GW;
  const cb = opt.bottom(W0, p0), Rg = BB.reachG(p0, opt.topFlex ?? 6);
  const dx1 = opt.topDX ?? 0, ct = [S[0] + dx1, S[1] + Math.sqrt(Math.max(1, Rg * Rg - dx1 * dx1 - (GW / 2 - S[2]) ** 2)), 0];
  const headTop = Math.max(...['head', 'hair'].map((id) => { const g = R.shapeWorld(W0, rig.shapes.find((s) => s.id === id)); return g.c[1] + Math.hypot(...g.axes.map((a) => a[1])); }));
  const sm = (u) => { const t = Math.max(0, Math.min(1, u)); return t * t * (3 - 2 * t); };
  const at = (f) => {
    const y = cb[1] + (ct[1] - cb[1]) * f;
    // front: the bar stays forward until it is past the top of the head, then drifts back over the shoulders
    const g = sm((y - (headTop + (opt.pastHead ?? 1))) / 12); // the bar clears the head before it moves over the shoulders
    return [cb[0] + (ct[0] - cb[0]) * g, y, 0];
  };
  const palmAt = (f) => V.norm(opt.front ? V.lerp([1, 0.35, 0], [0.25, 1, 0], sm(f)) : V.lerp([0.4, 1, 0], [0.2, 1, 0], f));
  const SEEDS = [[20, 160, 0, 8, 90], [40, 170, -30, 6, 120], [0, 150, 30, 10, 60], [60, 165, 0, 8, 160]];
  const n = opt.n ?? 12, keys = [], st = { worst: 0, head: 1e9 };
  let prev = null;
  const near = (v, r) => v + 360 * Math.round((r - v) / 360);
  for (let i = n; i >= 0; i--) {
    const f = i / n, c = at(f), grips = EQ.barGrips(c, BB.AX, GW);
    const E = f < 0.75 ? V.add(V.sub(grips.r, [0, L.FA * 0.92, 0]), [opt.elbowFwd ?? 3, 0, 3]) : null;
    const q = BB.armsOnBar(p0, grips.r, { palm: palmAt(f), thumb: [0, 0, -1], dirW: 0.5, wristW: 0.02, elbow: E, elbowW: 0.6 * (1 - f), guesses: prev ? [prev] : SEEDS,
      extra: [(Wx, qq) => [Math.max(0, qq.ch.shoulder_r.elev - 200) * 3, Math.max(0, qq.ch.wrist_r.flex - 60) * 2, ...(prev ? [(qq.ch.wrist_r.pron - prev[4]) * 0.04, (qq.ch.shoulder_r.axial - prev[2]) * 0.03, (qq.ch.shoulder_r.plane - prev[0]) * 0.02] : [])]] });
    st.worst = Math.max(st.worst, BB.gripErr(L.fk(q, base.contacts), grips)); delete q.__cost;
    if (prev) for (const s of ['r', 'l']) { q.ch[`shoulder_${s}`].axial = r1(near(q.ch[`shoulder_${s}`].axial, prev[2])); q.ch[`wrist_${s}`].pron = r1(near(q.ch[`wrist_${s}`].pron, prev[4])); q.ch[`shoulder_${s}`].plane = r1(near(q.ch[`shoulder_${s}`].plane, prev[0])); }
    prev = [q.ch.shoulder_r.plane, q.ch.shoulder_r.elev, q.ch.shoulder_r.axial, q.ch.elbow_r.flex, q.ch.wrist_r.pron, q.ch.wrist_r.flex, q.ch.wrist_r.dev];
    st.head = Math.min(st.head, B5.clearHead(L.fk(q, base.contacts)).d);
    keys.unshift({ f, pose: q, c });
  }
  return { base, keys, cb, ct, S, st, at };
}
module.exports.barPress = barPress;

// Where the grip width drifts between two keys (channel interpolation of a two-hand bar), add a key at the midpoint: the
// interpolated pose with both hands re-solved onto the midpoint of the two keys' bar centres (palm and thumb averaged).
function refineBar(ex, { GW, grip = BB.GRIP, tol = 0.45, passes = 3, extra = [] } = {}) {
  const seedOf = (q) => [q.ch.shoulder_r.plane, q.ch.shoulder_r.elev, q.ch.shoulder_r.axial, q.ch.elbow_r.flex, q.ch.wrist_r.pron, q.ch.wrist_r.flex, q.ch.wrist_r.dev];
  const near = (v, r) => v + 360 * Math.round((r - v) / 360);
  let added = 0;
  for (let pass = 0; pass < passes; pass++) {
    const tl = R.buildTimeline(ex), add = [];
    for (let i = 0; i + 1 < ex.keyframes.length; i++) {
      const a = ex.keyframes[i], b = ex.keyframes[i + 1]; if (b.t - a.t < 0.02 || a.pose === b.pose) continue;
      let bad = 0; for (let k = 1; k < 6; k++) { const W = R.evalPose(rig, tl.pose(a.t + ((b.t - a.t) * k) / 6), ex.contacts); bad = Math.max(bad, Math.abs(EQ.barAt(W, grip).width - GW)); }
      if (bad > tol) add.push([a, b]);
    }
    if (!add.length) break;
    for (const [a, b] of add) {
      const tm = +((a.t + b.t) / 2).toFixed(3), nm = `m${pass}_${String(tm).replace('.', '_')}`, p = clone(tl.pose(tm));
      const Wa = L.fk(ex.poses[a.pose], ex.contacts), Wb = L.fk(ex.poses[b.pose], ex.contacts);
      const c = V.scale(V.add(EQ.barAt(Wa, grip).c, EQ.barAt(Wb, grip).c), 0.5);
      const palm = V.norm(V.add(Q.rot(Wa.wrist_r.q, [1, 0, 0]), Q.rot(Wb.wrist_r.q, [1, 0, 0])));
      const prev = seedOf(ex.poses[a.pose]);
      const q = BB.armsOnBar(p, EQ.barGrips(c, BB.AX, GW).r, { palm, thumb: [0, 0, -1], dirW: 0.6, wristW: 0.02, guesses: [prev, seedOf(ex.poses[b.pose])], extra: [(Wx, qq) => [(qq.ch.wrist_r.pron - prev[4]) * 0.02, (qq.ch.shoulder_r.axial - prev[2]) * 0.02], ...extra] });
      delete q.__cost;
      for (const s of ['r', 'l']) { q.ch[`shoulder_${s}`].axial = r1(near(q.ch[`shoulder_${s}`].axial, prev[2])); q.ch[`wrist_${s}`].pron = r1(near(q.ch[`wrist_${s}`].pron, prev[4])); q.ch[`shoulder_${s}`].plane = r1(near(q.ch[`shoulder_${s}`].plane, prev[0])); }
      ex.poses[nm] = q; ex.keyframes.push({ t: tm, pose: nm }); added++;
    }
    ex.keyframes.sort((x, y) => x.t - y.t);
  }
  return added;
}
module.exports.refineBar = refineBar;
