// Package b8-27 helpers (batch 8). Builds on the existing families without changing them:
//   plankTaps(meta, opt)  high plank on the toes (b4-floorpush makePushG top key) with alternating one-hand actions: the
//                         body shifts onto the support hand, the free arm is released (b7-25 pushLift: FK arm fitted to the
//                         planted look, lifted, then sent to a target) and comes back; the left side is the exact mirror.
//   kf(meta, list)        keyframes from [pose, phaseId, fraction] triples on the meta phase table.
//   done(ex, id, extra)   joint-limit / leg-limit / section checks (b6-14 finishChecks) plus extra [ok, message] pairs.
const L = require('../lib');
const { V, r1, clone } = L;
const H = require('./hips');
const X = require('./b6-14');
const B = require('./b4-floorpush');
const S = require('./b7-25');
const F20 = require('./b6-20');

function kf(meta, list) {
  const ph = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, p]));
  const out = list.map(([pose, id, f]) => ({ t: id === 'end' ? meta.timeline.duration : +(ph[id].start + (ph[id].end - ph[id].start) * f).toFixed(3), pose }));
  for (let i = 1; i < out.length; i++) if (out[i].t <= out[i - 1].t) throw new Error(`kf: time not increasing at ${i} (${out[i].pose} ${out[i].t})`);
  return out;
}
// Arm channels (shoulder plane / axial, wrist pron) unwrapped key to key in keyframe order so they interpolate the short
// way (the schema allows -360..360); legs stay wrapped into (-180, 180].
function unwrapKeys(ex) {
  const seen = new Set(); let prev = null;
  const AX = [['shoulder', 'plane'], ['shoulder', 'axial'], ['wrist', 'pron']];
  for (const k of ex.keyframes) {
    const p = ex.poses[k.pose];
    if (prev && !seen.has(k.pose)) for (const s of ['r', 'l']) for (const [j, c] of AX) {
      const a = p.ch[`${j}_${s}`], b = prev.ch[`${j}_${s}`];
      if (a && b && typeof a[c] === 'number' && typeof b[c] === 'number') { a[c] = r1(a[c] + 360 * Math.round((b[c] - a[c]) / 360)); if (Math.abs(a[c]) > 360) a[c] = r1(a[c] - 360 * Math.sign(a[c])); }
    }
    seen.add(k.pose); prev = p;
  }
}
function done(ex, id, sw, extra = []) {
  X.finishChecks(ex, id, sw);
  const bad = extra.filter(([ok]) => !ok).map(([, m]) => m);
  if (bad.length) { console.error(`FAIL ${id}: ${bad.join('; ')}`); process.exitCode = 1; }
}
const BODY = ['head', 'jaw', 'neck', 'chest', 'pecs_l', 'pecs_r', 'abdomen', 'pelvis', 'buttock_r', 'buttock_l'];

// opt: { handX, handZ, shift, roll, drop, up, act(W, liftPose) -> pushLift act spec, phases: [setupId, rId, lId, resetId],
//        hold (s at the target), gapSkip: shapes the free hand may touch }
function plankTaps(meta, opt) {
  const HAND_X = opt.handX ?? 46, HAND_Z = opt.handZ ?? 22;
  const F = B.makePushG({ handY: 0, handZ: HAND_Z, ankleZ: opt.ankleZ ?? 11, footTilt: -8, flarePole: [-1, 0.4, 0.45] });
  const top = F.topKey(HAND_X, { topElbow: opt.topElbow ?? 8 }).pose;
  const skip = opt.gapSkip || [];
  const clear = (W) => [Math.min(0, F20.shapeGap(W, ['forearm_r', 'hand_r', 'elbow_r'].filter((x) => L.rig.shapes.some((s) => s.id === x)), BODY.filter((b) => !skip.includes(b))).d - 1) * 3];
  const act = (W, q) => { const sp = opt.act(W, q); if (!sp.noClear) { const ex0 = sp.extra; sp.extra = (Wx) => clear(Wx).concat(ex0 ? ex0(Wx) : []); } return sp; };
  const lift = S.pushLift(F, top, { shift: opt.shift ?? 1.2, roll: opt.roll ?? -1.2, drop: opt.drop ?? 0.4, up: opt.up ?? 10, act });
  const poses = { top };
  const ks = ['shift', 'rel', 'lift', 'act'];
  if (opt.via) {   // waypoint between the lift and the target (same arm solve as the target, from the lift pose)
    const lp = lift.lift, sp = act(L.fk(lp, F.contacts), lp), a0 = top.ch.shoulder_r;
    const vs = opt.via(L.fk(lp, F.contacts));
    const vp = vs.att ? L.armToTarget(lp, vs.at, { wrist: vs.wrist || sp.wrist, axial: a0.axial, axialW: 0.01, guess: vs.guess || [a0.plane, a0.elev + 10, a0.axial], extra: sp.extra })
      : S.armR(lp, Object.assign({ prev: { shoulder_r: clone(lp.ch.shoulder_r), elbow_r: clone(lp.ch.elbow_r), wrist_r: clone(lp.ch.wrist_r) }, iters: 600, extra: sp.extra }, vs), F.contacts);
    delete vp.__err;
    vp.ik.arm_r = Object.assign({}, vp.ik.arm_r, { weight: 0 });
    lift.via = vp; ks.push('via');
  }
  // keep the free arm inside its joint limits (the target solve is unconstrained): refit shoulder + elbow on the same wrist
  const CA = require('./core-a');
  const AP = ['ch.shoulder_r.plane', 'ch.shoulder_r.elev', 'ch.shoulder_r.axial', 'ch.elbow_r.flex'];
  const inLim = (q) => AP.every((pth) => { const [j, c] = pth.slice(3).split('.'), lim = L.rig.byId[j].limits[c]; if (!lim) return true; const v = L.getPath(q, pth); return v >= lim[0] && v <= lim[1]; });
  for (const k of ['act', 'via']) {
    const q = lift[k]; if (!q || inLim(q)) continue;
    const W0 = L.fk(q, F.contacts), wp = W0.wrist_r.p, ep = W0.elbow_r.p;
    const sh = q.ch.shoulder_r; const seed = clone(q);
    const lim = L.rig.byId.shoulder_r.limits.plane; seed.ch.shoulder_r = Object.assign({}, sh, { plane: Math.max(lim[0] + 5, Math.min(lim[1] - 5, L.wrap(sh.plane))) });
    const r = L.solvePose(seed, AP, [L.obj.at('wrist_r', wp, 4), L.obj.at('elbow_r', ep, 0.3), CA.limitPen(AP, 10)].concat(opt.refineExtra ? [opt.refineExtra] : []), { iters: 500 });
    for (const pth of AP) L.setPathV(r.pose, pth, r1(L.getPath(r.pose, pth)));
    r.pose.ik.arm_r = Object.assign({}, q.ik.arm_r, { weight: 0 });
    lift[k] = r.pose;
  }
  for (const k of ks) { poses[`${k}R`] = lift[k]; poses[`${k}L`] = S.mirrorPose(lift[k]); }
  for (const p of Object.values(poses)) { delete p.__e; delete p.__err; }
  const [p0, pr, pl, pz] = opt.phases || meta.timeline.phases.map((p) => p.id);
  const seq = (ph, s) => (opt.via
    ? [['top', ph, 0], [`shift${s}`, ph, 0.1], [`rel${s}`, ph, 0.17], [`lift${s}`, ph, 0.28], [`via${s}`, ph, 0.39], [`act${s}`, ph, 0.5], [`act${s}`, ph, 0.6], [`via${s}`, ph, 0.7], [`lift${s}`, ph, 0.8], [`rel${s}`, ph, 0.87], [`shift${s}`, ph, 0.93]]
    : [['top', ph, 0], [`shift${s}`, ph, 0.12], [`rel${s}`, ph, 0.2], [`lift${s}`, ph, 0.34], [`act${s}`, ph, 0.5], [`act${s}`, ph, 0.62], [`lift${s}`, ph, 0.76], [`rel${s}`, ph, 0.86], [`shift${s}`, ph, 0.93]]);
  const list = [['top', p0, 0], ...seq(pr, 'R'), ...seq(pl, 'L'), ['top', pz, 0], ['top', 'end']];
  const keyframes = kf(meta, list);
  for (const p of Object.values(poses)) for (const j in p.ch) if (/^(hip|knee|ankle)_/.test(j)) for (const c in p.ch[j]) p.ch[j][c] = r1(L.wrap(p.ch[j][c]));
  const ex = H.module_(meta, F.contacts, poses, dedupe(keyframes));
  unwrapKeys(ex);
  ex.props = [{ id: 'mat', kind: 'mat', center: [-10, 0, 0], size: [183, 0.6, 61] }];
  // loop scan: planted contacts, floor, free hand vs body
  let gap = 99;
  const sw = F.sweep(ex);
  const tl = L.R.buildTimeline(ex);
  for (let i = 0; i <= 400; i++) {
    const t = (i / 400) * ex.timeline.duration, pz2 = tl.pose(t), W = L.R.evalPose(L.rig, pz2, F.contacts);
    for (const s of ['r', 'l']) if ((pz2.ik[`arm_${s}`].weight ?? 1) < 0.5) gap = Math.min(gap, F20.shapeGap(W, [`forearm_${s}`, `hand_${s}`], BODY.filter((b) => !(opt.gapSkip || []).includes(b))).d);
  }
  ex.checks.plantedContacts = ['leg_r', 'leg_l'];
  const pk = X.fitMeasure(ex, 'trunkFlexion');
  return { ex, F, poses, sw, gap: r1(gap), pk, top, lift };
}
function dedupe(k) { return k.filter((x, i) => i === 0 || x.t > k[i - 1].t + 1e-6); }


/* ---------------- squat + single-leg action (alternating) ---------------- */
// Two-foot squat keys and right-leg actions on the left leg (gear-g3attach standLeg, hands on the hips); the left-leg
// actions are mirrors (core-b mirror). Feet `half` cm from the midline, toes out `toe`. Both feet are leg contacts; a
// moving leg hands over to FK on a release key whose channels match its planted IK.
// opt: { toe, half, legs: {key: {hip, knee, ankle}}, hinge: {key: deg}, lean, squat: {name: [knee, hinge, backX]}, arms(p) }
function squatLeg(opt) {
  const G = require('./gear-g3attach'), CB = require('./core-b');
  const TOE = opt.toe ?? 6, HALF = opt.half ?? 11;
  const Sx = G.standLeg({ leg: (k) => opt.legs[k], hinge: (k) => (opt.hinge || {})[k] || 0, lean: opt.lean ?? 3, lift: 2, toe: TOE, half: HALF, shiftZ: opt.shiftZ ?? -3.5, kneeL: (k) => ((opt.kneeL || {})[k] ?? 5) });
  const legR = H.legC('r', { rot: H.footQ(0, -TOE) });
  const contacts = [legR, Sx.contacts[0]];
  const FOOT = { r: [0, L.ANKLE_H, HALF], l: Sx.FOOT_L.slice() };
  const armsOf = (p) => { if (opt.arms) return opt.arms(p); const ph = H.handsOnHips(p); for (const k of ['shoulder', 'elbow', 'wrist', 'sc']) for (const sd of ['r', 'l']) p.ch[`${k}_${sd}`] = ph.ch[`${k}_${sd}`]; return p; };
  // both feet planted; knee flexion `knee`, trunk hinge (deg), pelvis back `bx` cm
  function two(knee, hinge = 0, bx = 0) {
    let p = clone(Sx.poseAt(Object.keys(opt.legs)[0], { arms: false }));
    p.root.pos = [bx, 90, 0]; p.root.rot = { pitch: r1(-hinge), roll: 0 };
    const sp = Math.min(8, hinge * 0.15);
    Object.assign(p.ch, { spine_l5: { rot: 0, flex: r1(-sp * 0.5), latFlex: 0 }, spine_t12: { rot: 0, flex: r1(-sp * 0.3), latFlex: 0 }, spine_t6: { rot: 0, flex: 0, latFlex: 0 } });
    const look = Math.min(30, hinge * 0.5); p.ch.neck_c7 = { rot: 0, flex: r1(-look * 0.45) }; p.ch.head_c1 = { rot: 0, flex: r1(-look * 0.55) };
    p.ik = { leg_r: { target: FOOT.r.slice(), weight: 1 }, leg_l: { target: FOOT.l.slice(), weight: 1 } };
    let a = 30, b = 100; for (let i = 0; i < 50; i++) { const y = (a + b) / 2; p.root.pos[1] = y; if (H.kneeOf(L.fk(p, contacts), 'l') > knee) a = y; else b = y; } p.root.pos[1] = r1((a + b) / 2);
    p = H.fitLeg(p, 'r', legR, FOOT.r, { rot: TOE }); p = H.fitLeg(p, 'l', contacts[1], FOOT.l, { rot: -TOE });
    delete p.__cost;
    return armsOf(p);
  }
  const P = {};
  P.mid = two(5, 0, 0);
  for (const [n, [k, h, bx]] of Object.entries(opt.squat || {})) P[n] = two(k, h, bx);
  P.relR = clone(P.mid); P.relR.ik.leg_r.weight = 0;
  P.relL = clone(P.mid); P.relL.ik.leg_l.weight = 0;
  for (const k of Object.keys(opt.legs)) {
    const q = Sx.poseAt(k, { arms: false }); armsOf(q); delete q.__cost; q.ik.leg_r = { target: FOOT.r.slice(), weight: 0 };
    P[`r_${k}`] = q; const m = CB.mirror(q); m.ik = { leg_r: { target: FOOT.r.slice(), weight: 1 }, leg_l: { target: FOOT.l.slice(), weight: 0 } }; P[`l_${k}`] = m;
  }
  for (const q of Object.values(P)) { delete q.__cost; for (const j in q.ch) if (/^(hip|knee|ankle)_/.test(j)) for (const c in q.ch[j]) q.ch[j][c] = r1(L.wrap(q.ch[j][c])); }
  return { P, contacts, FOOT, two, Sx, TOE, HALF };
}
function footScan(ex) {
  const CA = require('./core-a');
  return CA.scan(ex, { footR: (W, q) => (q.ik.leg_r.weight < 0.5 ? H.bottomOf(W, 'foot_r') : 9), footL: (W, q) => (q.ik.leg_l.weight < 0.5 ? H.bottomOf(W, 'foot_l') : 9), kneeL: (W) => H.kneeOf(W, 'l'), dorsiR: (W) => H.dorsiOf(W, 'r') });
}

module.exports = { kf, done, plankTaps, dedupe, BODY, unwrapKeys, squatLeg, footScan };
