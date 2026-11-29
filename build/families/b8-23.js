// Batch 8, package b8-23: shared helpers for the b8-23 authors (plate raises held in both hands at the rim, one-hand plate
// geometry, small loop utilities). Built on build/families/b7-31.js (twoGrip, seqFrames, finish2) and gear-bars.js.
const L = require('../lib');
const { V, r1, clone } = L;
const B = require('./b7-31');

// Two-hand plate raise rig on a base { pose, contacts }: the plate centre travels on a circle about the mid-shoulder point
// in the sagittal plane (arm angle e from straight down), the plate in a frontal plane (rim at 3 and 9 o'clock), optionally
// turned like a steering wheel (psi) or tilted back about the grip line (tilt, deg).
function raiseRig(base, { D = 45, thick = 4, flex = 10, sc = true, regPlane = 80, regPron = 60, regAxial = -65 } = {}) {
  const GW = B.GB.plateGripWidth(D), HW = GW / 2, opt = { two: true, D, thick };
  const ref = clone(base.pose); ref.ch.shoulder_r = { plane: 88, elev: 90, axial: 0 }; ref.ch.elbow_r = { flex }; ref.ch.wrist_r = { pron: 90, flex: 0, dev: 0 };
  const Wr = L.fk(ref, base.contacts), S0 = Wr.shoulder_r.p, REACH = V.len(V.sub(B.EQ.gripPoint(Wr, 'r').p, S0));
  function key(e, prev, f, { psi = 0, tilt = 0, radAdj = -1.2, extra = [] } = {}) {
    const p = clone(base.pose);
    if (sc) { p.ch.sc_r = { protract: r1(2 + 6 * f), elevate: r1(6 * f * f) }; p.ch.sc_l = clone(p.ch.sc_r); }
    const S = L.fk(p, base.contacts).shoulder_r.p, Sm = [S[0], S[1], 0];
    const ps = psi * B.D2R, tl = tilt * B.D2R;
    const h = [0, -Math.sin(ps), Math.cos(ps)];
    const ax0 = [0, Math.cos(ps), Math.sin(ps)], ax = V.norm([-Math.sin(tl), ax0[1] * Math.cos(tl), ax0[2] * Math.cos(tl)]);
    const RAD = Math.sqrt(Math.max(1, REACH * REACH - (HW * Math.sin(ps)) ** 2 - (HW * Math.cos(ps) - S[2]) ** 2)) + radAdj;
    const a = e * B.D2R, c = V.add(Sm, [RAD * Math.sin(a), -RAD * Math.cos(a), 0]);
    const q = B.twoGrip(p, { r: { g: V.add(c, V.scale(h, HW)), axis: ax, palm: V.scale(h, -1) }, l: { g: V.sub(c, V.scale(h, HW)), axis: ax, palm: h } }, { guess: prev, extra: [...['r', 'l'].flatMap((sd) => [L.obj.reg(`ch.shoulder_${sd}.plane`, regPlane, 0.02), L.obj.reg(`ch.elbow_${sd}.flex`, flex, 0.03), L.obj.reg(`ch.wrist_${sd}.pron`, regPron, 0.03), L.obj.reg(`ch.shoulder_${sd}.axial`, regAxial, 0.015)]), ...extra], seeds: [[80, 20, -20, 10, 90], [70, 15, 0, 10, 60], [85, 25, 20, 10, 120]], contacts: base.contacts, wDir: 1 });
    return q;
  }
  // lowest arm angle with the plate about `gap` cm in front of the body
  function startE(k, gap = 2) {
    const clrAt = (e) => B.GB.plateClear(L.fk(k(e, null, 0), base.contacts), opt).d;
    let lo = 0, hi = 50; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (clrAt(m) < gap) lo = m; else hi = m; }
    return r1(hi);
  }
  return { key, startE, GW, HW, opt, REACH };
}

// Solve a list of key specs [name, fn(prev) -> pose] in order, stripping solver fields; returns { poses, err, order }
function solveSeq(list) {
  const poses = {}, err = {}, order = []; let prev = null;
  for (const [nm, fn] of list) { const q = fn(prev); err[nm] = q.__err; delete q.__err; delete q.__cost; poses[nm] = q; prev = q; order.push(nm); }
  B.unwrapKeys(poses, order);
  return { poses, err, order };
}

module.exports = { raiseRig, solveSeq };

// One-hand plates (pinched at the rim, one per listed side): geometry for finish2 and props
const onePlateOpt = (side, D = 28, thick = 3) => ({ two: false, side, D, thick });
const onePlates = (sides, D = 28, thick = 3) => sides.map((s) => B.GB.plateProp({ two: false, D, side: s, thick, id: `plate${s.toUpperCase()}` }));
const onePlateGeom = (sides, D = 28, thick = 3) => (W) => ({ caps: [], discs: sides.map((s) => B.GB.plateAt(W, onePlateOpt(s, D, thick))) });
module.exports.onePlateOpt = onePlateOpt; module.exports.onePlates = onePlates; module.exports.onePlateGeom = onePlateGeom;

// Plate hugged to the chest with both hands at 3 and 9 o'clock (as author-weighted-plate-lying-side-oblique-crunch.js):
// arms solved once on a sagittally symmetric pose in the T6 frame; copy them (G3.copyArm) to other poses so the plate
// rides with the chest. Returns { pose, err, Dp }.
function hugPlate(pose, { Dp = 30, fwd = 6, up = 2, elbowOut = 26, elbowDown = -12 } = {}) {
  const G3 = require('./g3-benches'), GBN = require('./gear-benches');
  const Wb = L.fk(pose), Tx = (v) => G3.dirIn(Wb, 'spine_t6', v), T6 = (o) => G3.inFrame(Wb, 'spine_t6', o);
  const chestF = -Math.min(...['pecs_r', 'pecs_l', 'chest', 'ribcage'].map((s) => GBN.shapePlane(Wb, s, { o: Wb.spine_t6.p, n: Tx([-1, 0, 0]) })));
  const gw = B.GB.plateGripWidth(Dp), c = T6([chestF + fwd, up, 0]), ax = Tx([0, 1, 0]);
  const arms = G3.armsAt(pose, { g: V.add(c, V.scale(Tx([0, 0, 1]), gw / 2)), palm: Tx([0, 0, -1]), axis: ax, elbow: T6([chestF + 1, elbowDown, elbowOut]), wElbow: 0.3 },
    { g: V.add(c, V.scale(Tx([0, 0, -1]), gw / 2)), palm: Tx([0, 0, 1]), axis: ax, elbow: T6([chestF + 1, elbowDown, -elbowOut]), wElbow: 0.3 });
  const err = arms.__err; delete arms.__err; delete arms.__cost;
  return { pose: arms, err, Dp };
}
const copyArms = (to, from) => { const G3 = require('./g3-benches'); for (const s of ['r', 'l']) G3.copyArm(to, from, s); return to; };
module.exports.hugPlate = hugPlate; module.exports.copyArms = copyArms;

/* ---------- Forearm side plank with the forearm on a raised surface (stool / box top `elev` cm high) ---------- */
// A copy of build/families/b7-35.js sidePlank (rights there) with the elbow and wrist heights raised by `elev`; the feet
// stay on the floor, so the body inclines (roll solved for the foot on the floor). Same keys and helpers.
const SP = (() => {
const P = require('./prone');
const { R, Q, rig } = L;
const r3 = (v) => Math.round(v * 1000) / 1000;
const limitPen = (paths, w = 2) => (W, pose) => paths.map((pth) => { const [, j, c] = pth.split('.'), lim = rig.byId[j].limits && rig.byId[j].limits[c], v = L.getPath(pose, pth) ?? 0; return lim ? (Math.max(0, lim[0] - v) + Math.max(0, v - lim[1])) * w : 0; });
function solveP(pose, paths, objs, contacts) {
  const set = (x) => { const q = clone(pose); paths.forEach((p, i) => L.setPathV(q, p, x[i])); return q; };
  const res = (x) => { const q = set(x), W = L.fk(q, contacts); return objs.flatMap((f) => f(W, q)); };
  const sol = R.solveLM(paths.map((p) => L.getPath(pose, p) ?? 0), res, { iters: 400 });
  return { pose: set(sol.x.map(r3)), cost: sol.cost };
}
function sidePlankElev({ elev = 45, topArm = { shoulder_l: { plane: 30, elev: 14, axial: 10 }, elbow_l: { flex: 12 }, wrist_l: { pron: 30, flex: 0, dev: 0 } }, SAG = -9, SETUP_KNEE = 12 } = {}) {
  const FEET_ABD = -3.5, WRIST_Y = P.PALM + elev, ELBOW_Y = P.ELBOW_Y + elev;
  const z0 = () => ({ rot: 0, flex: 0, latFlex: 0 });
  const base = { root: { pos: [0, 34, 0], rot: { yaw: -90, pitch: 0, roll: 75 } }, ch: Object.assign({
    spine_l5: z0(), spine_t12: z0(), spine_t6: z0(), neck_c7: { rot: 0, flex: 0 }, head_c1: { rot: 0, flex: 0 },
    hip_r: { flex: 0, abd: FEET_ABD, rot: 0 }, hip_l: { flex: 0, abd: FEET_ABD, rot: 0 }, knee_r: { flex: 9 }, knee_l: { flex: 9 }, ankle_r: { dorsi: 0 }, ankle_l: { dorsi: 0 },
    sc_r: { protract: 4, elevate: -4 }, sc_l: { protract: 0, elevate: 0 } }, clone(topArm)) };
  const hold0 = solveP(base, ['root.pos.1', 'root.rot.roll'], [L.obj.atY('shoulder_r', ELBOW_Y + P.UA, 3), (W) => [P.bottomOf(W, 'foot_r') * 3]]).pose;
  const W0 = L.fk(hold0), S0 = W0.shoulder_r.p;
  const E = [r3(S0[0]), ELBOW_Y, r3(S0[2])];
  const WT = [E[0], WRIST_Y, r3(E[2] + Math.sqrt(P.FA ** 2 - (WRIST_Y - ELBOW_Y) ** 2))];
  const AT = { r: W0.ankle_r.p.map(r3), l: W0.ankle_l.p.map(r3) };
  const hand = Q.fromBasis([0, -1, 0], [0, 0, -1], [1, 0, 0]);
  const contacts = [
    Object.assign(L.handContact('r'), { label: 'Right forearm', pole: [0.15, -1, 0], handRot: P.qArr(hand) }),
    Object.assign(L.legContact('r'), { label: 'Right foot (outer edge)', pole: [0, 0, 1], handRot: P.qArr(W0.ankle_r.q) }),
    Object.assign(L.legContact('l'), { label: 'Left foot (stacked)', pole: [0, 0, 1], handRot: P.qArr(W0.ankle_l.q) }),
  ];
  hold0.ik = { arm_r: { target: WT, weight: 1 }, leg_r: { target: AT.r, weight: 1 }, leg_l: { target: AT.l, weight: 1 } };
  const sphere = (W) => V.sub(W.elbow_r.p, E).map((v) => v * 25);
  const finish = (p) => P.fitAll(p, contacts);
  const setSag = (p, s) => { for (const j of ['spine_l5', 'spine_t12', 'spine_t6']) p.ch[j] = { rot: 0, flex: 0, latFlex: r3(s * (j === 'spine_t6' ? 0.6 : 1)) }; return p; };
  const TH = V.len(rig.byId.knee_r.offset), SH = V.len(rig.byId.ankle_r.offset);
  const legLen = (k) => Math.sqrt(TH * TH + SH * SH + 2 * TH * SH * Math.cos(k * R.DEG));
  const knee = (k) => (W) => ['r', 'l'].map((sd) => (V.len(V.sub(W[`hip_${sd}`].p, AT[sd])) - legLen(k)) * 0.6);
  const KNEE0 = P.kneeAngle(L.fk(hold0, contacts), 'r');
  const abdR = (W) => Math.asin(Math.max(-1, Math.min(1, V.dot(V.norm(V.sub(W.knee_r.p, W.hip_r.p)), Q.rot(W.pelvis.q, [0, 0, 1]))))) / R.DEG;
  const lowHip = (W) => Math.min(P.bottomOf(W, 'pelvis'), P.bottomOf(W, 'buttock_r'), P.bottomOf(W, 'thigh_r'));
  function place(pose, extra, { sag = false, sagRef = 0, sagW = 0.1, sagMin = -99 } = {}) {
    const r0 = pose.root, sc0 = base.ch.sc_r;
    const set = (x) => { const q = clone(pose); q.root = { pos: [x[0], x[1], x[2]], rot: { yaw: -90, pitch: 0, roll: x[3] } }; q.ch.sc_r = { protract: x[4], elevate: x[5] }; if (sag) setSag(q, x[6]); return q; };
    const res = (x) => { const W = L.fk(set(x), contacts); return [...sphere(W), ...extra(W), x[2] * 0.3, (x[4] - sc0.protract) * 0.05, (x[5] - sc0.elevate) * 0.05, Math.min(0, x[5] + 9.5) * 3, Math.min(0, x[4] + 22) * 3, Math.max(0, x[4] - 28) * 3].concat(sag ? [(x[6] - sagRef) * sagW, Math.min(0, x[6] - sagMin) * 5] : []); };
    const x0 = [r0.pos[0], r0.pos[1], r0.pos[2] || 0, r0.rot.roll, pose.ch.sc_r.protract, pose.ch.sc_r.elevate].concat(sag ? [pose.ch.spine_l5.latFlex] : []);
    return set(R.solveLM(x0, res, { iters: 800 }).x.map(r3));
  }
  const setup = place(Object.assign(setSag(clone(hold0), SAG), { root: { pos: [hold0.root.pos[0], hold0.root.pos[1] - 12, 0], rot: { yaw: -90, pitch: 0, roll: hold0.root.rot.roll + 8 } } }),
    (W) => [lowHip(W) * 3, ...knee(SETUP_KNEE)(W).map((v) => v * 8), (abdR(W) + 20) * 0.5], { sag: true, sagRef: SAG, sagW: 0.02, sagMin: -14.5 });
  const Ws = L.fk(setup, contacts);
  const KEY = { setup: { sag: setup.ch.spine_l5.latFlex, hip: lowHip(Ws), abd: abdR(Ws), knee: SETUP_KNEE, elbow: P.elbowAngle(Ws, 'r') }, hold: { sag: 0, hip: lowHip(W0), abd: abdR(W0), knee: KNEE0, elbow: P.elbowAngle(L.fk(hold0, contacts), 'r') } };
  function key(k, start) {
    const p = setSag(clone(start || hold0), k.sag);
    return finish(place(p, (W) => [(lowHip(W) - k.hip) * 3, (abdR(W) - k.abd) * 0.5, ...knee(k.knee)(W).map((v) => v * 6), (P.elbowAngle(W, 'r') - k.elbow) * 0.5]));
  }
  function between(u) {
    const mix = (f) => KEY.setup[f] + (KEY.hold[f] - KEY.setup[f]) * u, lerp = (a, b) => r3(a + (b - a) * u);
    const start = clone(hold0); start.root = { pos: setup.root.pos.map((v, i) => lerp(v, hold0.root.pos[i])), rot: { yaw: -90, pitch: 0, roll: lerp(setup.root.rot.roll, hold0.root.rot.roll) } };
    return key({ sag: mix('sag'), hip: mix('hip'), abd: mix('abd'), knee: mix('knee'), elbow: mix('elbow') }, start);
  }
  const hold = key(KEY.hold);
  return { ELBOW_Y, WRIST_Y, base, hold0, hold, setup: finish(setup), contacts, E, WT, AT, KEY, key, between, finish, place, setSag, lowHip, abdR, knee, KNEE0 };
}
return { sidePlankElev };
})();
module.exports.sidePlankElev = SP.sidePlankElev;

// Two-hand plate at the rim on any pose: centre on an arc about the mid-shoulder point at arm angle e (deg from straight
// down, toward the front) turned by az (deg about the vertical, + toward the athlete's left), radius = arm reach + radAdj
// (negative: elbows bent), plate tilted back about the grip line by tilt. Solved with b7-31 twoGrip.
function plateAt2(p, contacts, { e, az = 0, radAdj = -1.2, tilt = 0, D = 40, flex = 10, prev = null, extra = [], minElev = 10, keepAxial = 0 }) {
  const GW = B.GB.plateGripWidth(D), HW = GW / 2;
  const ref = clone(p); ref.ch.shoulder_r = { plane: 88, elev: 90, axial: 0 }; ref.ch.elbow_r = { flex }; ref.ch.wrist_r = { pron: 90, flex: 0, dev: 0 };
  const Wr = L.fk(ref, contacts), REACH = V.len(V.sub(B.EQ.gripPoint(Wr, 'r').p, Wr.shoulder_r.p));
  const W = L.fk(p, contacts), Sm = V.scale(V.add(W.shoulder_r.p, W.shoulder_l.p), 0.5), Sh = V.len(V.sub(W.shoulder_r.p, W.shoulder_l.p)) / 2;
  const qz = L.Q.axis([0, 1, 0], az), rot = (v) => L.Q.rot(qz, v), a = e * B.D2R, tl = tilt * B.D2R;
  const RAD = Math.sqrt(Math.max(1, REACH * REACH - (HW - Sh) ** 2)) + radAdj;
  const c = V.add(Sm, rot([RAD * Math.sin(a), -RAD * Math.cos(a), 0])), h = rot([0, 0, 1]), ax = rot([-Math.sin(tl), Math.cos(tl), 0]);
  // the upper arm is kept off straight down (minElev): plane and axial are singular there and interpolate badly
  const tg = { r: { g: V.add(c, V.scale(h, HW)), axis: ax, palm: V.scale(h, -1) }, l: { g: V.sub(c, V.scale(h, HW)), axis: ax, palm: h } };
  const o = { extra: [...['r', 'l'].flatMap((sd) => [L.obj.reg(`ch.elbow_${sd}.flex`, flex, 0.01), L.obj.reg(`ch.wrist_${sd}.pron`, 60, 0.02)]), (W, qq) => ['r', 'l'].map((sd) => Math.max(0, minElev - qq.ch[`shoulder_${sd}`].elev) * 2), ...extra], seeds: [[80, 20, -20, 10, 90], [70, 60, 0, 60, 60], [85, 90, 20, 30, 120]], contacts, wDir: 1 };
  const keep = prev && keepAxial ? ['r', 'l'].map((sd) => L.obj.reg(`ch.shoulder_${sd}.axial`, prev.ch[`shoulder_${sd}`].axial, keepAxial)) : [];
  let q = B.twoGrip(p, tg, Object.assign({}, o, { guess: prev, extra: [...o.extra, ...keep] }));
  if (prev && q.__err > 0.5) { const q2 = B.twoGrip(p, tg, o); if (q2.__err < q.__err) q = q2; }   // the previous key's branch could not reach: reseed
  return q;
}
module.exports.plateAt2 = plateAt2;
