// Package b8-48 helpers (suspension straps and rings). Units: cm, world axes (+X forward, +Y up, +Z the figure's right).
// Builds on b7-18.js (K: hands planted on rings / handles, keyframe helpers), gear-bars.js (G: ring props, strap spheres)
// and b4-floorpush.js (B: arm / leg channel fits).
//
// API:
//   strapDip(meta, cfg)   self-assisted dip between two suspension handles: hands planted on the handles beside the hips
//                         (neutral grip), feet flat and planted on the floor; each key solves root x / y / pitch for a
//                         shoulder height, a shoulder x and a trunk lean, then the arms and legs are fitted to their IK.
//                         cfg: { WR (right wrist), feet: { x, z }, base(p) body channels, lean: [top, bottom], dx: [top,
//                         bottom] shoulder x ahead of the wrists, drop (cm the shoulders sink), barY, out }
const L = require('../lib');
const { V, R, r1, clone } = L;
const H = require('./hips');
const B = require('./b4-floorpush');
const G = require('./gear-bars');
const K = require('./b7-18');

const trunkLean = (W) => V.angle(V.sub(W.neck_c7.p, W.pelvis.p), [0, 1, 0]) * Math.sign(W.neck_c7.p[0] - W.pelvis.p[0]);
function strapDip(meta, cfg) {
  const S = K.support({ WR: cfg.WR, pole: cfg.pole });
  const FT = { r: [cfg.feet.x, L.ANKLE_H, cfg.feet.z], l: [cfg.feet.x, L.ANKLE_H, -cfg.feet.z] };
  S.feet.v = FT;
  for (const s of ['r', 'l']) S.contacts.push(Object.assign(L.legContact(s), { pole: [1, 0.1, s === 'r' ? 0.2 : -0.2] }));
  const base = clone(L.POSES.standing().pose); delete base.ik;
  for (const j of ['spine_l5', 'spine_t12', 'spine_t6']) base.ch[j] = K.zs();
  base.ch.sc_r = { protract: 2, elevate: -4 }; base.ch.sc_l = clone(base.ch.sc_r);
  if (cfg.base) cfg.base(base);
  const reach = L.reach(5);
  const dist = (W) => V.len(V.sub(W.shoulder_r.p, cfg.WR));
  // top: arms straight; shoulder height from the reach
  const objs = (f, shY) => [(W) => [(W.shoulder_r.p[0] - cfg.WR[0] - (cfg.dx[0] + (cfg.dx[1] - cfg.dx[0]) * f)) * 2], (W) => [(trunkLean(W) - (cfg.lean[0] + (cfg.lean[1] - cfg.lean[0]) * f)) * 0.5], shY == null ? (W) => [(dist(W) - reach) * 4] : (W) => [(W.shoulder_r.p[1] - shY) * 3]];
  const top = S.solveKey(clone(base), objs(0, null));
  const shTop = L.fk(top, S.contacts).shoulder_r.p[1];
  const FS = cfg.FS || [0, 0.25, 0.5, 0.75, 1], poses = {};
  let prev = top;
  FS.forEach((f, i) => {
    const e = f * f * (3 - 2 * f);
    const p = clone(prev); if (cfg.bodyAt) cfg.bodyAt(p, e);
    const q = i === 0 ? top : S.solveKey(p, objs(e, shTop - cfg.drop * e));
    poses[`p${i}`] = q; prev = q;
  });
  const costs = Object.values(poses).map((p) => +(p.__cost || 0).toFixed(4)); Object.values(poses).forEach((p) => { delete p.__cost; });
  K.wrapAll(poses);
  const kf = K.downUp(meta, FS, cfg.phaseIds || ['lower', 'bottom', 'press']);
  const ex = H.module_(meta, S.contacts, poses, kf.keyframes);
  // handles: one strap per handle from an anchor straight above the grip, `out` cm wider
  const tl = R.buildTimeline(ex), Ws = [];
  for (let i = 0; i <= 120; i++) Ws.push(R.evalPose(L.rig, tl.pose((i / 120) * kf.D), S.contacts));
  const EQ = require('./equip');
  const g = EQ.gripPoint(Ws[0], 'r', 'handle').p;
  const anchors = { r: [r1(g[0]), cfg.barY - 1.6, r1(g[2] + (cfg.out ?? 6))], l: [r1(g[0]), cfg.barY - 1.6, r1(-g[2] - (cfg.out ?? 6))] };
  const tilt = { r: G.ringTiltFit(Ws, 'r', anchors.r), l: G.ringTiltFit(Ws, 'l', anchors.l) };
  const bar = EQ.pullupBar({ x: anchors.r[0], height: cfg.barY, width: Math.max(120, 2 * anchors.r[2] + 50) });
  ex.props = [bar.prop, ...G.ringProps({ anchors, style: cfg.style || 'handle', tilt: { r: tilt.r.tilt, l: tilt.l.tilt } })];
  const clear = K.strapsClear(Ws, anchors);
  const rep = H.loopReport(ex, { planted: ['arm_r', 'arm_l', 'leg_r', 'leg_l'] });
  const fails = [];
  if (rep.slide > 0.05) fails.push(`planted contacts slide ${rep.slide}`);
  if (rep.floor < -0.5) fails.push(`below the floor ${JSON.stringify(rep.floorAt)}`);
  if (clear.d < 0) fails.push(`strap through the body ${JSON.stringify(clear)}`);
  if (Math.max(...costs) > 0.5) fails.push(`keys not solved ${costs}`);
  const N = FS.length - 1, Wt = L.fk(poses.p0, S.contacts), Wb = L.fk(poses[`p${N}`], S.contacts);
  return { ex, S, poses, anchors, tilt, clear, rep, costs, fails, Wt, Wb, kf, shTop, trunkLean };
}
const elbowDeg = (W, s = 'r') => Math.round(180 - V.angle(V.sub(W[`shoulder_${s}`].p, W[`elbow_${s}`].p), V.sub(W[`wrist_${s}`].p, W[`elbow_${s}`].p)));
module.exports = { strapDip, trunkLean, elbowDeg };

/* ---------------- supine, heels in foot cradles: one leg at a time ---------------- */
// b7-18 heelBridge with a per-leg key: legKey({ r: { hip, knee }, l: { hip, knee } }, guess, { sides, free }) solves root
// x / y / pitch and the neck (upper back on the floor at x = SX, head on the mat) with the cradles of `sides` on their
// strap spheres; `free` names a leg whose hip flexion is also solved (needed when both cradles are kept on their spheres
// with the legs doing different things), pulled weakly toward its given value.
function heelCurl(opt = {}) {
  const HB = K.heelBridge(opt);
  const paths0 = ['root.pos.0', 'root.pos.1', 'root.rot.pitch', 'ch.neck_c7.flex', 'ch.head_c1.flex'];
  const neckReg = (W, q) => [(q.ch.neck_c7.flex - 4) * 0.02, (q.ch.head_c1.flex - 0.7 * q.ch.neck_c7.flex) * 0.5, Math.max(0, q.ch.neck_c7.flex - 38) * 2, Math.max(0, q.ch.head_c1.flex - 28) * 2];
  const ankle = opt.ankle ?? 12;
  function legKey(lg, guess, { sides = ['r', 'l'], free = null, sc = { protract: 2, elevate: 0 } } = {}) {
    const p = clone(guess || HB.start.pose); delete p.ik;
    for (const s of ['r', 'l']) { p.ch[`hip_${s}`] = { flex: r1(lg[s].hip), abd: lg[s].abd ?? 1, rot: 0 }; p.ch[`knee_${s}`] = { flex: r1(lg[s].knee) }; p.ch[`ankle_${s}`] = { dorsi: lg[s].ankle ?? ankle }; }
    p.ch.sc_r = clone(sc); p.ch.sc_l = clone(sc);
    const paths = free ? [...paths0, `ch.hip_${free}.flex`, `ch.knee_${free}.flex`] : paths0;
    const sphere = (W) => sides.map((s) => (V.len(V.sub(HB.heelPoint(W, s), HB.anchors[s])) - HB.Ls) * 3);
    const objs = [(W) => [HB.backLow(W) * 4], (W) => [(W.shoulder_r.p[0] - HB.SX) * 2], sphere, (W) => [Math.min(0, HB.headLow(W) - 0.6) * 3, (HB.headLow(W) - 0.6) * 0.15], neckReg];
    if (free) objs.push((W, q) => [(q.ch[`hip_${free}`].flex - lg[free].hip) * 0.005, (q.ch[`knee_${free}`].flex - lg[free].knee) * 0.01, Math.min(0, q.ch[`hip_${free}`].flex + 16) * 3, Math.min(0, q.ch[`knee_${free}`].flex) * 3]);
    const s = L.solvePose(p, paths, objs, { iters: 700 });
    let q = s.pose; q.ik = { arm_r: { target: HB.HT.r.slice(), weight: 1 }, arm_l: { target: HB.HT.l.slice(), weight: 1 } };
    for (const sd of ['r', 'l']) q = B.matchArm(q, sd, HB.contacts);
    q.ch.neck_c7.flex = r1(q.ch.neck_c7.flex); q.ch.head_c1.flex = r1(q.ch.head_c1.flex); if (free) { q.ch[`hip_${free}`].flex = r1(q.ch[`hip_${free}`].flex); q.ch[`knee_${free}`].flex = r1(q.ch[`knee_${free}`].flex); }
    q.__cost = s.cost; return q;
  }
  // strap length and clearance over rig states for the listed cradles
  function loop(Ws, sides = ['r', 'l']) {
    const EQ = require('./equip'), out = { len: [1e9, -1e9], clear: { d: 1e9 } };
    Ws.forEach((W, i) => { for (const s of sides) { const c = HB.heelPoint(W, s), l = V.len(V.sub(c, HB.anchors[s])); out.len = [Math.min(out.len[0], l), Math.max(out.len[1], l)]; const cl = EQ.segmentClear(W, HB.anchors[s], c, 1.2, { skip: /^(foot|toe|shank|calf)_/, n: 16 }); if (cl.d < out.clear.d) out.clear = { d: r1(cl.d), id: cl.id, i }; } });
    out.len = out.len.map(r1); return out;
  }
  return Object.assign({}, HB, { legKey, loop2: loop });
}
module.exports.heelCurl = heelCurl;

/* ---------------- standing lunges holding two suspension handles ---------------- */
// strapLunge(meta, { LF, specs, FS, phaseIds, AD, AZ, barY, reachFlex, planted }) where LF is a lunge family
// (lunge.js makeFamily) and specs(f) -> the lunge spec at depth f (0 top .. 1 bottom). Each hand is solved onto its own
// strap sphere (right with gear-bars armTo, left with gear-g3-bars armToL; anchors at +-AZ, AD cm in front of the bottom
// shoulders, barY up) at a nearly straight arm's reach; the strap length is set so the bottom pose just reaches.
function strapLunge(meta, o) {
  const GB = require('./gear-g3-bars'), EQ = require('./equip');
  const LF = o.LF, contacts = LF.contacts, FS = o.FS || [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 1];
  const bodies = FS.map((f) => { const p = LF.pose(o.specs(f)); p.ch.sc_r = { protract: 6, elevate: 2 }; p.ch.sc_l = clone(p.ch.sc_r); return p; });
  const reach = L.reach(o.reachFlex ?? 14) + 7.2;
  const Wb = L.fk(bodies[bodies.length - 1], contacts);
  const A = { r: [r1((Wb.shoulder_r.p[0] + Wb.shoulder_l.p[0]) / 2 + o.AD), o.barY - 1.6, o.AZ], l: [r1((Wb.shoulder_r.p[0] + Wb.shoulder_l.p[0]) / 2 + o.AD), o.barY - 1.6, -o.AZ] };
  // strap length: every key must reach (|S - A| <= Ls + reach); take the longest need, a little slack
  let need = 0; for (const p of bodies) { const W = L.fk(p, contacts); for (const s of ['r', 'l']) need = Math.max(need, V.len(V.sub(W[`shoulder_${s}`].p, A[s])) - reach + 0.8); }
  const Ls = r1(need);
  const poses = {}; let gR = [[90, 90, 0, 12, 90], [80, 100, 0, 12, 0]], gL = null, worst = 0, axR = null, prR = null, axL = null, prL = null;
  bodies.forEach((p0, i) => {
    let p = p0; const W = L.fk(p, contacts);
    const hint = [0, -1, 0];
    const tR = G.onSphere(A.r, Ls, W.shoulder_r.p, reach, hint), tL = G.onSphere(A.l, Ls, W.shoulder_l.p, reach, hint);
    p = G.armTo(p, tR, { grip: 'handle', thumb: [0, 1, 0], wDir: 0.4, guesses: gR, contacts, extra: [(Wx, q) => [(q.ch.elbow_r.flex - 12) * 0.1, axR == null ? 0 : L.wrap(q.ch.shoulder_r.axial - axR) * 0.05, axR == null ? 0 : L.wrap(q.ch.wrist_r.pron - prR) * 0.05]] });
    worst = Math.max(worst, p.__err); delete p.__err; delete p.__cost; gR = [G.guessOf(p)]; axR = p.ch.shoulder_r.axial; prR = p.ch.wrist_r.pron;
    p = GB.armToL(p, tL, { grip: 'handle', thumb: [0, 1, 0], wDir: 0.4, guesses: gL ? [gL] : undefined, contacts, extra: [(Wx, q) => [(q.ch.elbow_l.flex - 12) * 0.1, axL == null ? 0 : L.wrap(q.ch.shoulder_l.axial - axL) * 0.05, axL == null ? 0 : L.wrap(q.ch.wrist_l.pron - prL) * 0.05]] });
    worst = Math.max(worst, p.__err); delete p.__err; delete p.__cost; gL = GB.guessOfL(p); axL = p.ch.shoulder_l.axial; prL = p.ch.wrist_l.pron;
    poses[`p${i}`] = p;
  });
  K.wrapAll(poses); K.unwrapSeq(poses, FS.map((f, i) => `p${i}`));
  const kf = K.downUp(meta, FS, o.phaseIds || ['lower', 'bottom', 'rise']);
  const ex = H.module_(meta, contacts, poses, kf.keyframes);
  const tl = R.buildTimeline(ex), Ws = []; for (let i = 0; i <= 160; i++) Ws.push(R.evalPose(L.rig, tl.pose((i / 160) * kf.D), contacts));
  const tilt = { r: G.ringTiltFit(Ws, 'r', A.r), l: G.ringTiltFit(Ws, 'l', A.l) };
  const PB = EQ.pullupBar({ x: A.r[0], height: o.barY, width: Math.max(120, 2 * o.AZ + 60) });
  const rings = G.ringProps({ anchors: A, style: 'handle', tilt: { r: tilt.r.tilt, l: tilt.l.tilt } }); rings.forEach((r) => { r.params.swivel = true; });
  ex.props = [PB.prop, ...rings, { id: 'ring_swivel', kind: 'rings', center: [0, 0, 0], size: [1, 1, 1], params: { role: 'swivel' } }];
  const lp = { strap: [1e9, -1e9], clear: { d: 1e9 } };
  Ws.forEach((W, i) => { for (const s of ['r', 'l']) { const st = G.strap(W, s, A[s]); lp.strap = [Math.min(lp.strap[0], st.len), Math.max(lp.strap[1], st.len)]; const c = G.strapClear(W, s, A[s]); if (c.d < lp.clear.d) lp.clear = { d: r1(c.d), id: c.id, i }; } });
  lp.strap = lp.strap.map(r1);
  const rep = LF.report(ex);
  const fails = [];
  if (worst > 0.8) fails.push(`hands off their targets ${worst}`);
  if (lp.strap[1] - lp.strap[0] > 1.5) fails.push(`straps change length ${lp.strap}`);
  if (lp.clear.d < 0) fails.push(`strap through the body ${lp.clear.id}`);
  if (rep.slide > 0.05) fails.push(`feet slide ${rep.slide}`);
  if (rep.floor < -0.5) fails.push(`through the floor ${JSON.stringify(rep.floorAt)}`);
  const N = FS.length - 1;
  return { ex, poses, A, Ls, lp, rep, fails, worst, kf, Wt: L.fk(poses.p0, contacts), Wb: L.fk(poses[`p${N}`], contacts) };
}
module.exports.strapLunge = strapLunge;
