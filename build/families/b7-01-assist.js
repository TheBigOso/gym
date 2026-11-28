
/* ---------------- assisted pull-up machine with neutral (parallel) handles ---------------- */
// A copy of gear-g3m.js assisted() with the overhead bar swapped for two parallel handles (gear-pack dip_station with the
// bars at pull-up height, as in g3-benches.js cagePullup) and the hands set palms facing each other; everything else
// (kneeling on the counterweighted lever pad, root height solved per key, the pad lever fitted to the knees) is unchanged.
const L = require('../lib');
const { V, Q, r1, clone } = L;
const H = require('./hips');
const C = require('./eq-cable');
const EQ = require('./equip');
const GL = require('./gear-lever');
const { rangeOf, restHandOnThigh } = require('./gear-g3m');
function assistedNeutral(meta, opt = {}) {
  const { R: RR, Q, rig } = L;
  const BAR_H = opt.BAR_H ?? 218, GZ = opt.GZ ?? 26, TILT = opt.TILT ?? 6, CLEAR = opt.CLEAR ?? 3, one = !!opt.oneArm;
  const GB = require('./gear-benches');
  const ds = GB.dipStation({ x: 0, params: { barH: BAR_H, gap: 2 * GZ, barLen: opt.barLen ?? 60 } }), D2R = Math.PI / 180;
  const bar = { c: [0, BAR_H, 0], r: ds.points.bars.r.r };
  const fl = [0, Math.cos(TILT * D2R), -Math.sin(TILT * D2R)];
  const cT = Math.cos(TILT * D2R), sT = Math.sin(TILT * D2R), rotR = Q.fromBasis([0, sT, -cT], [0, -cT, -sT], [-1, 0, 0]), rotL = Q.mirrorZ(rotR); // palms facing each other (g3-benches cagePullup)
  const qA = (q) => q.map((v) => +v.toFixed(6)), POLE = opt.POLE || [0.6, -0.3, 0.8];
  const sides = one ? ['r'] : ['r', 'l'];
  const contacts = sides.map((s) => Object.assign(L.handContact(s), { pole: [POLE[0], POLE[1], s === 'r' ? POLE[2] : -POLE[2]], handRot: qA(s === 'r' ? rotR : rotL) }));
  const grip = { r: [bar.c[0], BAR_H, GZ], l: [bar.c[0], BAR_H, -GZ] };
  const wristT = (s) => V.sub(grip[s], Q.rot(s === 'r' ? rotR : rotL, [2.2 + bar.r * 0.3, -7.2, 0])).map((v) => +v.toFixed(2));
  const WT = { r: wristT('r'), l: wristT('l') };
  const KEY = {
    hang: { flex: 8, sc: { protract: 4, elevate: 24 }, pitch: 0, spine: [0, 0, 0], neck: [0, 0] },
    scap: { flex: 10, sc: { protract: 0, elevate: 8 }, pitch: 2, spine: [-1, -2, -2], neck: [-2, -2] },
    m1: { flex: 55, sc: { protract: -6, elevate: 2 }, pitch: 3, spine: [-2, -3, -3], neck: [-3, -3] },
    m2: { flex: 95, sc: { protract: -12, elevate: -2 }, pitch: 4, spine: [-2, -4, -5], neck: [-4, -4] },
    m3: { flex: 118, sc: { protract: -14, elevate: -6 }, pitch: 5, spine: [-2, -5, -6], neck: [-3, -3] },
    top: { flex: opt.topFlex ?? 140, sc: { protract: -16, elevate: -10 }, pitch: 5, spine: [-2, -5, -6], neck: [-3, -3] },
  };
  const st = L.POSES.standing();
  let restL = null;
  function bodyPose(k, x, y) {
    const p = clone(st.pose); delete p.ik;
    p.root.pos = [x, y, one ? r1(GZ * 0.55) : 0]; p.root.rot = { pitch: k.pitch };
    ['spine_l5', 'spine_t12', 'spine_t6'].forEach((j, i) => { p.ch[j] = { rot: 0, latFlex: one ? [1, 3, 3][i] : 0, flex: k.spine[i] }; });
    p.ch.neck_c7 = { rot: 0, flex: k.neck[0] }; p.ch.head_c1 = { rot: 0, flex: k.neck[1] };
    p.ch.sc_r = clone(k.sc); p.ch.sc_l = one ? { protract: 2, elevate: 0 } : clone(k.sc);
    for (const s of ['r', 'l']) { p.ch[`hip_${s}`] = { flex: 4, abd: 2, rot: 0 }; p.ch[`knee_${s}`] = { flex: 92 }; p.ch[`ankle_${s}`] = { dorsi: -30 }; }
    p.ch.shoulder_r = { plane: opt.plane ?? 20, elev: 160, axial: 0 }; p.ch.elbow_r = { flex: k.flex };
    if (one) { if (restL) for (const j of ['shoulder', 'elbow', 'wrist']) p.ch[`${j}_l`] = clone(restL.ch[`${j}_l`]); else { p.ch.shoulder_l = { plane: 20, elev: 20, axial: 0 }; p.ch.elbow_l = { flex: 60 }; } }
    else { p.ch.shoulder_l = clone(p.ch.shoulder_r); p.ch.elbow_l = { flex: k.flex }; }
    return p;
  }
  function rootY(k, x) {
    const want = L.reach(k.flex); let a = 40, b = 220;
    for (let i = 0; i < 40; i++) { const y = (a + b) / 2, S = L.fk(bodyPose(k, x, y)).shoulder_r.p; if (S[1] < WT.r[1] && V.len(V.sub(S, WT.r)) > want) a = y; else b = y; }
    return r1(((a + b) / 2) * 10) / 10;
  }
  const half = (opt.barLen ?? 60) / 2, segs = [GZ, -GZ].map((z) => [[-half, BAR_H, z], [half, BAR_H, z]]);
  const barClear = (W, skip = /^(hand|thumb)_/) => segs.map(([A, B]) => EQ.segmentClear(W, A, B, bar.r, { skip, n: 24 })).reduce((x, y) => (y.d < x.d ? y : x));
  const TRUNK = /^(hand|thumb|forearm|upperarm|biceps|deltoid)_/;
  const pl = opt.plane ?? 20;
  const guessArm = (k) => [pl, pl + 25].map((p) => ({ shoulder_r: { plane: p, elev: 180 - k.flex * 0.8, axial: 0 }, elbow_r: { flex: k.flex }, shoulder_l: { plane: p, elev: 180 - k.flex * 0.8, axial: 0 }, elbow_l: { flex: k.flex } }));
  function solveKey(k, x) {
    let p = bodyPose(k, x, rootY(k, x));
    p.ik = {}; for (const s of sides) p.ik[`arm_${s}`] = { target: WT[s], weight: 1 };
    for (const s of sides) { const c = contacts.find((cc) => cc.id === `arm_${s}`); const g = guessArm(k).map((o) => ({ [`shoulder_${s}`]: o[`shoulder_${s}`], [`elbow_${s}`]: o[`elbow_${s}`] })); p = H.fitArm(p, s, c, WT[s], g); delete p.__cost; }
    return p;
  }
  function placeX(k) { let x = -3; for (let i = 0; i < 40; i++) { const W = L.fk(bodyPose(k, x, rootY(k, x))); if (barClear(W, TRUNK).d >= CLEAR) break; x -= 0.5; } return x; }
  if (one) { const h = bodyPose(KEY.hang, -3, rootY(KEY.hang, -3)); restL = restHandOnThigh(h); }
  const X = {}, poses = {};
  for (const n of Object.keys(KEY)) { X[n] = placeX(KEY[n]); poses[n] = solveKey(KEY[n], X[n]); }
  const keyframes = [['hang', 0], ['hang', 0.5], ['scap', 0.65], ['m1', 0.95], ['m2', 1.25], ['m3', 1.55], ['top', 1.8], ['top', 2.2], ['m3', 2.5], ['m2', 2.9], ['m1', 3.4], ['scap', 3.9], ['hang', 4.2], ['hang', 4.7]].map(([pose, t]) => ({ t, pose }));
  const ex = H.module_(meta, contacts, poses, keyframes);
  for (const p of Object.values(ex.poses)) { p.ik = {}; for (const s of sides) p.ik[`arm_${s}`] = { target: WT[s], weight: 1 }; }
  // knee pad lever: pad under the shins just below the knees; pivot on the circle through the pad points at hang and top
  const Wh = L.fk(poses.hang, contacts), Wtop = L.fk(poses.top, contacts), T = 0.15;
  const sp = (W) => V.add(W.knee_r.p, V.scale(V.sub(W.ankle_r.p, W.knee_r.p), T));
  const shin = 20 - EQ.pointShape(Wh, V.add(sp(Wh), [0, -20, 0]), 'shank_r'), off = r1(shin + 3 + 0.3);
  const padAt = (W) => { const a = W.knee_r.p, b = W.ankle_r.p, d = V.norm([b[0] - a[0], b[1] - a[1], 0]); return V.add(sp(W), [-d[1] * off, d[0] * off, 0]); };
  const P0 = padAt(Wh), P1 = padAt(Wtop), M0 = GL.machine('leg_press', {});
  const Pm = padAt(L.fk(poses.m2, contacts));
  const circ = (() => { const [ax, ay] = P0, [bx, by] = Pm, [cx, cy] = P1, dd = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)); if (Math.abs(dd) < 1e-6) return null; const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / dd, uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / dd; return [ux, uy]; })();
  const cr = circ && Math.hypot(circ[0] - P0[0], circ[1] - P0[1]);
  const pv = circ && cr > 50 && cr < 220 && circ[0] < P0[0] ? { pivot: [r1(circ[0]), r1(circ[1]), 0] } : GL.pivotThrough(M0, P0, P1, opt.radius ?? 140, (P1[1] - P0[1]) > 0 ? 1 : -1);
  const follow = { joints: ['knee_r', 'ankle_r'], t: T, off };
  const zMid = r1((Wh.knee_r.p[2] + Wh.knee_l.p[2]) / 2);
  const mk = (range) => GL.machine('leg_press', { pivot: pv.pivot, end: [r1(P0[0]), r1(P0[1]), zMid], armZ: 30, endKind: 'pad', endSize: [22, 6, 46], endRot: [0, 0, 0], follow, range, seat: null, back: null, load: 'stack', stack: { x: r1(pv.pivot[0] - 18), z: 0, h: 130 }, pads: [], columns: [[r1(pv.pivot[0] - 4), 32]] });
  const A1 = r1(GL.angleOf(mk([-179, 179]), Wtop, 'arm'));
  const M = mk(rangeOf(0, A1, 4));
  ex.props = [ds.prop, M.prop];
  const rep = GL.track(ex, M, { skip: /^(hand|thumb|foot|toe)_/ });
  GL.gate(meta.exercise.id, rep, { maxOffArc: opt.maxOffArc ?? 4, minClear: -1.5 }); // the off-arc error is along the shins (the pad slides a few cm on them, as real knee pads do); the vertical gap stays under 0.5 cm
  C.limits(ex.poses);
  // hands planted, bar clearance, chin over the bar
  const tl = RR.buildTimeline(ex); let slide = 0, barMin = 1e9;
  for (let i = 0; i <= 600; i++) { const W = RR.evalPose(rig, tl.pose((i / 600) * tl.duration), ex.contacts); for (const s of sides) slide = Math.max(slide, V.len(V.sub(W[`wrist_${s}`].p, WT[s]))); barMin = Math.min(barMin, barClear(W).d); }
  const chin = H.bottomOf(Wtop, 'jaw') - BAR_H;
  if (slide > 0.05) { console.error(`FAIL ${meta.exercise.id}: hands slide ${slide}`); process.exitCode = 1; }
  if (barMin < 0.5) { console.error(`FAIL ${meta.exercise.id}: body through the bar ${barMin}`); process.exitCode = 1; }
  if (chin < -2) { console.error(`FAIL ${meta.exercise.id}: chin ${chin.toFixed(1)} cm below the bar`); process.exitCode = 1; }
  return { ex, M, ds, rep, poses, KEY, GZ, BAR_H, Wh, Wt: Wtop, chin, slide, barMin, A1, travel: V.len(V.sub(Wtop.pelvis.p, Wh.pelvis.p)), set: H.setKin(ex) };
}
module.exports = { assistedNeutral };
