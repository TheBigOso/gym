// b8-24: feet-assisted chin-ups on a low pull-up bar (underhand grip). Built from author-ring-self-assisted-pull-up.js
// (body keys: a shoulder point and a trunk lean, the root solved with the legs on IK to planted feet, arms fitted to the
// planted hands) with the bar and underhand hand frames of author-chin-up.js. Feet either flat (squat under the bar) or
// on the heels with the toes up (legs out in front).
//   lowBarChin(meta, { GH, GZ, feet: 'flat' | 'heels', FX, HALF, TOE, heelPitch, keys: { name: { sx, sy | rise, lean, sc,
//     spine, neck } }, keyframes: [[name, t], ...], topClear })
const L = require('../lib');
const { R, V, Q, rig, r1, clone } = L;
const H = require('./hips');
const EQ = require('./equip');
const X14 = require('./b6-14');

function lowBarChin(meta, { GH = 125, GZ = 17, TILT = 2, feet = 'flat', FX = 12, HALF = 13, TOE = 8, heelPitch = -70, keys, keyframes, legPole = null, neutral = false, BAR_DX = 20 }) {
  // neutral: parallel handles hooked over the bar and reaching back from it (src/gear/g3-bars.js vbar, style 'parallel'),
  // palms facing each other; otherwise the bar itself, underhand
  const PB = EQ.pullupBar({ x: neutral ? BAR_DX : 0, height: GH, width: 120 }), bar = Object.assign({}, PB.bar, { c: neutral ? [0, GH, 0] : PB.bar.c });
  const D2R = Math.PI / 180;
  const fl = [0, Math.cos(TILT * D2R), -Math.sin(TILT * D2R)];
  const XL = neutral ? [0, 0, 1] : [-1, 0, 0], YL = neutral ? [0, -1, 0] : V.scale(fl, -1), ZL = V.cross(XL, YL);
  const rotL = Q.fromBasis(XL, YL, ZL), rotR = Q.mirrorZ(rotL);
  const armC = ['r', 'l'].map((s) => Object.assign(L.handContact(s), { pole: neutral ? [1, -0.35, s === 'r' ? 0.4 : -0.4] : [1, -0.3, s === 'r' ? 0.45 : -0.45], handRot: H.qArr(s === 'r' ? rotR : rotL) }));
  const footRot = (s) => (feet === 'heels' ? H.footQ(heelPitch, s === 'r' ? -TOE : TOE) : H.footQ(0, s === 'r' ? -TOE : TOE));
  const legC = ['r', 'l'].map((s) => H.legC(s, { rot: footRot(s), pole: legPole ? [legPole[0], legPole[1], s === 'r' ? legPole[2] : -legPole[2]] : [1, 0.2, s === 'r' ? 0.35 : -0.35] }));
  const contacts = [...armC, ...legC];
  const grip = { r: [bar.c[0], GH, GZ], l: [bar.c[0], GH, -GZ] };
  const WT = { r: V.sub(grip.r, Q.rot(rotR, [2.2, -7.2, 0])).map((v) => +v.toFixed(2)), l: V.sub(grip.l, Q.rot(rotL, [2.2, -7.2, 0])).map((v) => +v.toFixed(2)) };
  // ankle height that puts the lowest point of the foot on the floor in its planted orientation
  const probe = (() => { const p = clone(L.POSES.standing().pose); delete p.ik; return p; })();
  let ankY = L.ANKLE_H;
  if (feet === 'heels') {
    const ax = L.fk(probe).ankle_r.p; const W0 = L.fk(Object.assign(clone(probe), { ik: { leg_r: { target: [ax[0], 30, ax[2]], weight: 1 } } }), [legC[0]]);
    ankY = r1(30 - (H.bottomOf(W0, 'foot_r') - 0.2));
  }
  const FT = { r: [FX, ankY, HALF], l: [FX, ankY, -HALF] };
  const lean = (W) => V.angle(V.sub(W.neck_c7.p, W.pelvis.p), [0, 1, 0]) * Math.sign(W.pelvis.p[0] - W.neck_c7.p[0]);
  function bodyKey(k, seed) {
    const p = clone(seed || probe);
    ['spine_l5', 'spine_t12', 'spine_t6'].forEach((j) => { p.ch[j] = { rot: 0, latFlex: 0, flex: k.spine ?? 0 }; });
    p.ch.neck_c7 = { rot: 0, flex: k.neck ?? 0 }; p.ch.head_c1 = { rot: 0, flex: k.neck ?? 0 };
    p.ch.sc_r = clone(k.sc); p.ch.sc_l = clone(k.sc);
    p.ch.shoulder_r = { plane: 20, elev: 150, axial: 0 }; p.ch.shoulder_l = clone(p.ch.shoulder_r); p.ch.elbow_r = { flex: 30 }; p.ch.elbow_l = { flex: 30 };
    p.root.rot = { yaw: 0, pitch: p.root.rot.pitch || 0, roll: 0 };
    p.ik = { leg_r: { target: FT.r, weight: 1 }, leg_l: { target: FT.l, weight: 1 } };
    const TH = V.len(rig.byId.knee_r.offset), SHK = V.len(rig.byId.ankle_r.offset), legLen = (kf) => Math.sqrt(TH * TH + SHK * SHK + 2 * TH * SHK * Math.cos(kf * R.DEG));
    const third = k.legKnee != null ? (W) => [(V.len(V.sub(W.hip_r.p, FT.r)) - legLen(k.legKnee)) * 2] : (W) => [(lean(W) - k.lean) * 0.5];
    const s = L.solvePose(p, ['root.pos.0', 'root.pos.1', 'root.rot.pitch'], [(W) => [(W.shoulder_r.p[0] - k.sx) * (k.legKnee != null ? 0.2 : 3), (W.shoulder_r.p[1] - k.sy) * 3], third], { iters: 500, contacts: legC });
    let q = s.pose;
    q.ik = { arm_r: { target: WT.r, weight: 1 }, arm_l: { target: WT.l, weight: 1 }, leg_r: { target: FT.r, weight: 1 }, leg_l: { target: FT.l, weight: 1 } };
    for (const sd of ['r', 'l']) {
      q = H.fitLeg(q, sd, legC[sd === 'r' ? 0 : 1], FT[sd], { rot: sd === 'r' ? -TOE : TOE }); delete q.__cost;
      q = H.fitArm(q, sd, armC[sd === 'r' ? 0 : 1], WT[sd], [{ [`shoulder_${sd}`]: { plane: 45, elev: 160, axial: 0 }, [`elbow_${sd}`]: { flex: 20 } }, { [`shoulder_${sd}`]: { plane: 50, elev: 100, axial: 0 }, [`elbow_${sd}`]: { flex: 110 } }]); delete q.__cost;
    }
    return q;
  }
  const poses = {}; let seed = null;
  for (const [n, k] of Object.entries(keys)) { poses[n] = bodyKey(k, seed); seed = poses[n]; }
  X14.wrapPoses(poses);
  const ex = H.module_(meta, contacts, poses, keyframes.map(([pose, t]) => ({ t, pose })));
  ex.props = [PB.prop];
  if (neutral) ex.props.push(require('./gear-g3-bars').parallelHandlesProp({ width: 2 * GZ, barDX: BAR_DX, barDY: 0 }));
  // loop scan: grip on the bar, bar clearance (face, chest, trunk, legs), elbow range
  const segs = [[V.sub(PB.bar.c, [0, 0, 60]), V.add(PB.bar.c, [0, 0, 60]), PB.bar.r]];
  if (neutral) for (const z of [GZ, -GZ]) { segs.push([[-7, GH, z], [7, GH, z], 1.6]); segs.push([[-9, GH, z + Math.sign(z) * 3], [BAR_DX, GH + 3.2, z + Math.sign(z) * 3], 1.4]); }
  const tl = R.buildTimeline(ex), out = { gripErr: 0, bar: { d: 1e9 }, slide: 0 };
  for (let i = 0; i <= 600; i++) {
    const t = (i / 600) * ex.timeline.duration, W = R.evalPose(rig, tl.pose(t), contacts);
    for (const s of ['r', 'l']) out.gripErr = Math.max(out.gripErr, V.len(V.sub(EQ.gripPoint(W, s).p, grip[s])));
    for (const [a, b, r] of segs) { const c = EQ.segmentClear(W, a, b, r, { skip: /^(hand|thumb|forearm)_/, n: 24 }); if (c.d < out.bar.d) out.bar = { d: +c.d.toFixed(2), id: c.id, t: +t.toFixed(2) }; }
  }
  return { ex, poses, contacts, grip, WT, FT, bar, lean, out, GH };
}
const elbowOf = (W, s = 'r') => 180 - V.angle(V.sub(W[`shoulder_${s}`].p, W[`elbow_${s}`].p), V.sub(W[`wrist_${s}`].p, W[`elbow_${s}`].p));
module.exports = { lowBarChin, elbowOf };
