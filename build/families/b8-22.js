// Package b8-22 helpers. Arm keys set straight from shoulder / elbow / wrist channels (mirrored to the left), phase-time
// lookups from the meta timeline, and a measure fit reused from b7-18.js.
//   armCh(pose, {plane, elev, axial, flex, pron, sc}, sides)  sets the arm channels on a clone of pose
//   ph(meta)                                                   phase id -> {start, end}
//   fit(ex, name, pad)                                         checks.measure around the loop peak (b7-18 measureFit)
const L = require('../lib');
const { r1, clone } = L;
const K = require('./b7-18');

function armCh(pose, a, sides = ['r', 'l']) {
  const p = clone(pose);
  for (const s of sides) {
    p.ch[`shoulder_${s}`] = { plane: r1(a.plane), elev: r1(a.elev), axial: r1(a.axial) };
    p.ch[`elbow_${s}`] = { flex: r1(a.flex) };
    p.ch[`wrist_${s}`] = { pron: r1(a.pron ?? 90), flex: r1(a.wflex ?? 0), dev: 0 };
    if (a.sc) p.ch[`sc_${s}`] = clone(a.sc);
  }
  return p;
}
const lerp = (a, b, f) => a + (b - a) * f;
const mixArm = (A, B, f) => { const o = {}; for (const k of ['plane', 'elev', 'axial', 'flex', 'pron', 'wflex']) if (A[k] != null || B[k] != null) o[k] = lerp(A[k] ?? 0, B[k] ?? 0, f); if (A.sc || B.sc) o.sc = { protract: r1(lerp(A.sc?.protract ?? 2, B.sc?.protract ?? 2, f)), elevate: r1(lerp(A.sc?.elevate ?? 0, B.sc?.elevate ?? 0, f)) }; return o; };
const ph = (meta) => Object.fromEntries(meta.timeline.phases.map((p) => [p.id, p]));
const fit = (ex, name, pad = 5) => K.measureFit(ex, name, pad);
const fail = (id, fails) => K.report(id, fails);

module.exports = { armCh, mixArm, lerp, ph, fit, fail };

// Standing knee lift: the `side` leg leaves the floor (ik weight 0) with the thigh about level, the pelvis shifts a few cm
// over the stance foot. Returns a new pose (the stance leg stays contact-driven on its planted target).
function kneeUp(pose, side = 'r', { hip = 88, knee = 92, dorsi = -8, shift = 3, f = 1 } = {}) {
  const p = clone(pose), sg = side === 'r' ? 1 : -1;
  p.ik[`leg_${side}`] = Object.assign({}, p.ik[`leg_${side}`], { weight: f > 0 ? 0 : 1 });
  p.ch[`hip_${side}`] = { flex: r1(hip * f + (pose.ch[`hip_${side}`].flex) * (1 - f)), abd: r1(pose.ch[`hip_${side}`].abd * (1 - f)), rot: r1(pose.ch[`hip_${side}`].rot * (1 - f)) };
  p.ch[`knee_${side}`] = { flex: r1(knee * f + pose.ch[`knee_${side}`].flex * (1 - f)) };
  p.ch[`ankle_${side}`] = { dorsi: r1(dorsi * f + pose.ch[`ankle_${side}`].dorsi * (1 - f)) };
  p.root.pos = [p.root.pos[0], p.root.pos[1], r1(p.root.pos[2] - sg * shift * f)];
  return p;
}
module.exports.kneeUp = kneeUp;
// Copy both arms (shoulder, elbow, wrist, shoulder blade channels) of `a` onto a clone of `p`
function withArms(p, a, sides = ['r', 'l']) { const q = clone(p); for (const j of ['shoulder', 'elbow', 'wrist', 'sc']) for (const s of sides) if (a.ch[`${j}_${s}`]) q.ch[`${j}_${s}`] = clone(a.ch[`${j}_${s}`]); delete q.__err; delete q.__armCost; return q; }
module.exports.withArms = withArms;

/* ---------------- heel-cradle bridge, one leg (b7-18.js heelBridge with only the right heel in its cradle) ---------------- */
// The left leg is free: hip flexed `freeHip` degrees (straight up toward the ceiling at about 80-90) with the knee `freeKnee`.
function heelBridge1({ hc = 38, dx = -12, barY = 215, ankle = 12, handZ = 46, handX = -22, freeHip = 82, freeKnee = 4 } = {}) {
  const K7 = require('./b7-18'), EQ = require('./equip'), H = require('./hips'), FP = require('./b4-floorpush'), X = require('./gear-g3-bars');
  const { V } = L, heelPoint = K7.heelPoint;
  const base = clone(L.POSES.supine({ kneeFlex: 0 }).pose); delete base.ik;
  for (const j of ['spine_l5', 'spine_t12', 'spine_t6']) base.ch[j] = K7.zs();
  const backLow = (W) => Math.min(H.bottomOf(W, 'traps_r'), H.bottomOf(W, 'traps_l'), H.bottomOf(W, 'chest'));
  const headLow = (W) => Math.min(H.bottomOf(W, 'head'), H.bottomOf(W, 'hair'));
  const setLegs = (p, hip, knee, fh = freeHip) => { p.ch.hip_r = { flex: r1(hip), abd: 1, rot: 0 }; p.ch.knee_r = { flex: r1(knee) }; p.ch.ankle_r = { dorsi: ankle }; p.ch.hip_l = { flex: r1(fh), abd: 1, rot: 0 }; p.ch.knee_l = { flex: freeKnee }; p.ch.ankle_l = { dorsi: 0 }; return p; };
  const paths = ['root.pos.0', 'root.pos.1', 'root.rot.pitch', 'ch.neck_c7.flex', 'ch.head_c1.flex'];
  const neckReg = (W, q) => [(q.ch.neck_c7.flex - 4) * 0.02, (q.ch.head_c1.flex - 0.7 * q.ch.neck_c7.flex) * 0.5, Math.max(0, q.ch.neck_c7.flex - 38) * 2, Math.max(0, q.ch.head_c1.flex - 28) * 2];
  const SX = -43;
  const p0 = setLegs(clone(base), 0, 0); p0.root.rot.pitch = 75; p0.root.pos = [0, 25, 0];
  const s0 = L.solvePose(p0, paths, [(W) => [backLow(W) * 4], (W) => [(W.shoulder_r.p[0] - SX) * 2], (W) => [(heelPoint(W, 'r')[1] - hc) * 3], (W) => [(headLow(W) - 0.6) * 3], neckReg], { iters: 600 });
  const W0 = L.fk(s0.pose), C0 = heelPoint(W0, 'r');
  const anchor = [r1(C0[0] + dx), barY - 1.6, r1(C0[2])];
  const Ls = V.len(V.sub(C0, anchor));
  const HT = { r: [r1(W0.hip_r.p[0] + handX), 2.6, handZ], l: [r1(W0.hip_r.p[0] + handX), 2.6, -handZ] };
  const contacts = ['r', 'l'].map((s) => Object.assign(L.handContact(s), { label: `${s === 'r' ? 'Right' : 'Left'} hand (floor)`, pole: [0, 1, s === 'r' ? 0.6 : -0.6] }));
  const sphere = (W) => [(V.len(V.sub(heelPoint(W, 'r'), anchor)) - Ls) * 3];
  function bridgeKey(hip, knee, guess, extra = {}) {
    const p = setLegs(clone(guess || s0.pose), hip, knee, extra.freeHip ?? freeHip); delete p.ik;
    if (extra.sc) { p.ch.sc_r = clone(extra.sc); p.ch.sc_l = clone(extra.sc); }
    const floorObj = extra.floor ? [(W) => [Math.min(0, Math.min(H.bottomOf(W, 'buttock_r'), H.bottomOf(W, 'buttock_l'), H.bottomOf(W, 'pelvis'))) * 4]] : [];
    const s = L.solvePose(p, paths, [(W) => [backLow(W) * 4], (W) => [(W.shoulder_r.p[0] - SX) * 2], sphere, (W) => [Math.min(0, headLow(W) - 0.6) * 3, (headLow(W) - 0.6) * 0.15], neckReg, ...floorObj], { iters: 600 });
    let q = s.pose; q.ik = { arm_r: { target: HT.r.slice(), weight: 1 }, arm_l: { target: HT.l.slice(), weight: 1 } };
    for (const sd of ['r', 'l']) q = FP.matchArm(q, sd, contacts);
    q.ch.neck_c7.flex = r1(q.ch.neck_c7.flex); q.ch.head_c1.flex = r1(q.ch.head_c1.flex); q.__cost = s.cost; return q;
  }
  const cradles = () => [X.cradleProps({ r: anchor, l: anchor }, K7.HEEL_OFF)[0]];
  function loop(Ws) {
    const out = { len: [1e9, -1e9], clear: { d: 1e9 } };
    Ws.forEach((W, i) => { const c = heelPoint(W, 'r'), l = V.len(V.sub(c, anchor)); out.len = [Math.min(out.len[0], l), Math.max(out.len[1], l)]; const cl = EQ.segmentClear(W, anchor, c, 1.2, { skip: /^(foot|toe|shank|calf)_r/, n: 16 }); if (cl.d < out.clear.d) out.clear = { d: r1(cl.d), id: cl.id, i }; });
    out.len = out.len.map(r1); return out;
  }
  return { base, contacts, anchors: { r: anchor }, Ls, HT, C0, start: s0, bridgeKey, cradles, loop, heelPoint, backLow, headLow, SX };
}
module.exports.heelBridge1 = heelBridge1;

/* ---------------- kneeling strap / ring rollout (fallout from the knees, anchor behind and above) ---------------- */
// opt: { style 'ring' | 'handle', A0, A1 thigh tilt (deg forward), HF0 hip flexion at the start, el elbow (deg),
//   E0, E1 arm angle from the trunk line at the start / far point, barY, z (hand half-width), out (anchor wider) }
function kneelRollout(meta, opt = {}) {
  const o = Object.assign({ style: 'ring', A0: 6, A1: 48, HF0: 28, el: 6, E0: 70, E1: 165, barY: 215, z: 18, out: 8, FS: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] }, opt);
  const B7 = require('./b7-16'), G = require('./gear-bars'), EQ = require('./equip'), H = require('./hips'), K7 = require('./b7-18');
  const { V } = L, D2R = Math.PI / 180;
  const KB = B7.kneelBase();
  const bodyAt = (f) => {
    const e = K7.ease(f), p = KB.body(o.A0 + (o.A1 - o.A0) * e, o.HF0 * (1 - e), 3 * (1 - e));
    p.ch.sc_r = { protract: r1(8 - 2 * e), elevate: r1(4 + 12 * e) }; p.ch.sc_l = clone(p.ch.sc_r);
    p.ch.neck_c7 = { rot: 0, flex: r1(-4 - 8 * e) }; p.ch.head_c1 = { rot: 0, flex: r1(-4 - 8 * e) };
    return p;
  };
  const reach = L.reach(o.el) + 7.2;
  // straight-arm hand point at angle E (deg) from the trunk line (toward the head), in the sagittal plane, z = o.z
  const handAt = (W, E) => { const u = V.norm(V.sub(W.neck_c7.p, W.pelvis.p)), n = V.norm(V.cross(u, [0, 0, 1])); const S = W.shoulder_r.p; const d = V.add(V.scale(u, -Math.cos(E * D2R)), V.scale(n, Math.sin(E * D2R))); const dz = o.z - S[2], ls = Math.sqrt(Math.max(1, reach * reach - dz * dz)); const dd = V.norm([d[0], d[1], 0]); return [S[0] + dd[0] * ls, S[1] + dd[1] * ls, o.z]; };
  const W0 = L.fk(bodyAt(0), KB.contacts), W1 = L.fk(bodyAt(1), KB.contacts);
  const H0 = handAt(W0, o.E0), H1 = handAt(W1, o.E1);
  // anchor on the bar line (y = barY - 1.6, z = o.z + out): x so that both hands are the same distance away
  const AY = o.barY - 1.6, AZ = o.z + o.out, dist = (x, Hp) => V.len(V.sub([x, AY, AZ], Hp));
  // |H0 - A| = |H1 - A| with A = (ax, AY, AZ): linear in ax
  const rhs = (AY - H0[1]) ** 2 - (AY - H1[1]) ** 2, ax = -((rhs / (H1[0] - H0[0]) - H1[0] - H0[0]) / 2);
  const anchor = [r1(ax), AY, AZ], Ls = dist(anchor[0], H0);
  const poses = {}; let guess = null, worst = 0;
  o.FS.forEach((f, i) => {
    const p = bodyAt(f), W = L.fk(p, KB.contacts), u = V.norm(V.sub(W.neck_c7.p, W.pelvis.p)), n = V.norm(V.cross(u, [0, 0, 1]));
    const E = o.E0 + (o.E1 - o.E0) * K7.ease(f), hint = V.add(V.scale(u, -Math.cos(E * D2R)), V.scale(n, Math.sin(E * D2R)));
    const g = G.onSphere(anchor, Ls, W.shoulder_r.p, reach, hint);
    const q = G.armTo(p, g, { grip: 'handle', thumb: u, palm: [0, 0, -1], wDir: 0.4, guesses: guess || [[90, 70, 0, 8, 0], [90, 150, 0, 8, 0], [70, 120, 20, 20, 0]], mirror: true, contacts: KB.contacts });
    worst = Math.max(worst, q.__err); delete q.__err; delete q.__cost; guess = [G.guessOf(q)];
    poses[`k${i}`] = q;
  });
  K7.wrapAll(poses);
  const N = o.FS.length - 1, ph = Object.fromEntries(meta.timeline.phases.map((x) => [x.id, x]));
  const kf = [{ t: 0, pose: 'k0' }, { t: ph.out.start, pose: 'k0' }];
  o.FS.slice(1).forEach((f, i) => kf.push({ t: +(ph.out.start + (ph.out.end - ph.out.start) * f).toFixed(3), pose: `k${i + 1}` }));
  kf.push({ t: ph.hold.end, pose: `k${N}` });
  o.FS.slice(0, -1).reverse().forEach((f, i) => kf.push({ t: +(ph.back.start + (ph.back.end - ph.back.start) * (1 - f)).toFixed(3), pose: `k${N - 1 - i}` }));
  kf.push({ t: ph.reset.end, pose: 'k0' });
  const ex = H.module_(meta, KB.contacts, poses, kf);
  const anchors = { r: anchor, l: [anchor[0], anchor[1], -anchor[2]] };
  const tl = L.R.buildTimeline(ex), Ws = []; for (let i = 0; i <= 160; i++) Ws.push(L.R.evalPose(L.rig, tl.pose((i / 160) * ex.timeline.duration), KB.contacts));
  const tilt = { r: G.ringTiltFit(Ws, 'r', anchors.r), l: G.ringTiltFit(Ws, 'l', anchors.l) };
  const bar = EQ.pullupBar({ x: anchor[0], height: o.barY, width: Math.max(120, 2 * anchor[2] + 50) });
  const rings = G.ringProps({ anchors, style: o.style, tilt: { r: tilt.r.tilt, l: tilt.l.tilt } }); rings.forEach((r) => { r.params.swivel = true; });
  ex.props = [bar.prop, ...rings, { id: 'ring_swivel', kind: 'rings', center: [0, 0, 0], size: [1, 1, 1], params: { role: 'swivel' } }];
  let lens = [1e9, -1e9], clear = { d: 1e9 }, elMax = 0;
  for (const W of Ws) for (const s of ['r', 'l']) {
    const l = V.len(V.sub(EQ.gripPoint(W, s, 'handle').p, anchors[s])); lens = [Math.min(lens[0], l), Math.max(lens[1], l)];
    const c = G.strapClear(W, s, anchors[s], { skip: new RegExp(`^(hand|thumb|forearm|upperarm|biceps|deltoid)_${s}`) }); if (c.d < clear.d) clear = { d: r1(c.d), id: c.id };
  }
  for (const W of Ws) elMax = Math.max(elMax, 180 - V.angle(V.sub(W.shoulder_r.p, W.elbow_r.p), V.sub(W.wrist_r.p, W.elbow_r.p)));
  return { ex, KB, poses, anchor, Ls, worst, lens: lens.map(r1), clear, elMax: r1(elMax), N, H0, H1, W0, W1 };
}
module.exports.kneelRollout = kneelRollout;
