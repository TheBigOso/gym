// Batch 8 package b8-18: high plank on two hex dumbbells with a one-arm front raise (and optionally the opposite leg lift),
// alternating sides. Plank, hand-on-handle contacts and the arm solve come from author-dumbbell-lateral-raise-plank.js
// (families push.js, b3-back.js, b4-hinges.js, b7-15.js); the leg lift (contact weight 0, channels fitted to the IK
// solution) follows b6-18.js liftLeg as in author-front-plank-with-arm-and-leg-lift-push-up-position.js.
const L = require('../lib');
const { V, r1, clone } = L;
const { makePush } = require('./push');
const B = require('./b3-back');
const HG = require('./b4-hinges');
const H = require('./b7-15');
const HP = require('./hips');
const S6 = require('./b6-18');

function plankRaise(m, { legLift = false, raiseTo = 80, legUp = 12 } = {}) {
  const DIAM = 20, SIZE = [30, DIAM, DIAM], DSZ = { length: SIZE[0], diameter: SIZE[1] }, HANDLE_Y = DIAM / 2;
  const ROLL = -25 * L.R.DEG;
  const palm = [0, Math.sin(ROLL), -Math.cos(ROLL)], thumb = [1, 0, 0];
  const WOFF = B.wristFromHandle([0, HANDLE_Y, 0], palm, thumb);
  const HZ = 17;
  const P = makePush({ handY: r1(WOFF[1] - 2.6), handZ: r1(HZ + WOFF[2]), ankleZ: legLift ? 14 : 19, flarePole: [-1, 0.2, 0.5] });
  let handX = r1(L.fk(P.base).wrist_r.p[0]), plank;
  for (let i = 0; i < 6; i++) { plank = P.key(handX, { armD: L.reach(6), u: 0 }).pose; const e = L.fk(plank, P.contacts).shoulder_r.p[0] - handX - 2; if (Math.abs(e) < 0.2) break; handX = r1(handX + e); }
  const legs = P.contacts.filter((c) => c.id.startsWith('leg_'));
  const qR = HG.handQ(palm, thumb);
  const holds = ['r', 'l'].map((s) => Object.assign(L.handContact(s), { id: `hold_${s}`, label: `${s === 'r' ? 'Right' : 'Left'} hand on its dumbbell`, pole: [-1, 0.2, s === 'r' ? 0.5 : -0.5], handRot: HG.qArr(s === 'r' ? qR : HG.mirrorQ(qR)) }));
  const contacts = legs.concat(holds);
  let base = clone(plank);
  base.ik = { leg_r: plank.ik.leg_r, leg_l: plank.ik.leg_l, hold_r: { target: plank.ik.arm_r.target, weight: 1 }, hold_l: { target: plank.ik.arm_l.target, weight: 1 } };
  base = HG.fitArm(base, 'r', contacts, 'hold_r'); base = HG.fitArm(base, 'l', contacts, 'hold_l'); delete base.__fit;
  if (legLift) for (const s of ['r', 'l']) { base = HP.fitLeg(base, s, legs.find((c) => c.id === `leg_${s}`), base.ik[`leg_${s}`].target); delete base.__cost; delete base.__fit; }
  const W0b = L.fk(base, contacts), Sb = W0b.shoulder_r.p, wb = W0b.wrist_r.p;
  const SX = Math.sign(Sb[0] - W0b.ankle_r.p[0]); // toward the head
  const A0 = Math.atan2(SX * (wb[0] - Sb[0]), Sb[1] - wb[1]) / L.R.DEG, LEN0 = V.len(V.sub(wb, Sb)), LEN1 = L.reach(14);
  let gr = H.guessOf(base), armErr = 0, prevQ = null;
  const ez = (f) => f * f * (3 - 2 * f);
  // raise: the wrist lifts off, then swings forward on a shoulder-centred arc in the sagittal plane to about shoulder height;
  // neutral grip (palm toward the midline), thumb turning from forward to up
  const row = (f) => {
    const u = ez(f), a = (A0 + (raiseTo - A0) * u) * L.R.DEG, len = LEN0 + (LEN1 - LEN0) * Math.min(1, f / 0.3);
    const p = clone(base); p.ch.sc_r = { protract: r1(6 - 4 * u), elevate: r1(4 * u) };
    const Sh = L.fk(p, contacts).shoulder_r.p, lift = 9 * Math.min(1, f / 0.3) * (1 - u);
    const wrist = V.add(Sh, [SX * Math.sin(a) * len, -Math.cos(a) * len + lift, 1.5 * u]);
    const k = Math.min(1, f / 0.45), pm = V.norm(V.add(V.scale(palm, 1 - k), V.scale([0, 0, -1], k)));
    const th = [SX * Math.cos(a), Math.sin(a), 0];
    const q = H.armTo(p, { wrist, palm: pm, thumb: th }, gr);
    armErr = Math.max(armErr, q.__err.wrist);
    const w = B.wrapPose(q);
    // keep the free rotations on one branch from key to key (no 360-degree wrap between neighbours)
    if (prevQ) for (const [j, c] of [['shoulder_r', 'axial'], ['shoulder_r', 'plane'], ['wrist_r', 'pron']]) { const a = prevQ.ch[j][c]; let v = w.ch[j][c]; while (v - a > 180) v -= 360; while (v - a < -180) v += 360; w.ch[j][c] = r1(v); }
    prevQ = w; gr = H.guessOf(w);
    return w;
  };
  const FS = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 1], N = FS.length - 1;
  const poses = HG.alternate(base, contacts, row, FS);
  if (legLift) {
    const legOpt = (s) => ({ hipTop: S6.r3(base.ch[`hip_${s}`].flex - legUp), knee0: base.ch[`knee_${s}`].flex, ankle0: base.ch[`ankle_${s}`].dorsi, kneeTop: 2, ankleTop: -28 });
    FS.forEach((f, i) => {
      if (i === 0) return;
      const lf = Math.min(1, ez(f) * 1.05);
      for (const [side, leg] of [['R', 'l'], ['L', 'r']]) { const q = S6.liftLeg(poses[`${side}${i}`], leg, lf, legOpt(leg)); poses[`${side}${i}`] = q; }
    });
  }
  const T = HG.phaseT(m), D = m.timeline.duration;
  const keyframes = [{ t: 0, pose: 'R0' }, { t: T.setup[1], pose: 'R0' },
    ...HG.easedKeys('R', FS, T.rowR[0], T.rowR[1]), { t: T.topR[1], pose: `R${N}` }, ...HG.easedKeys('R', FS, T.lowerR[0], T.lowerR[1], true),
    { t: T.switch[1], pose: 'L0' }, ...HG.easedKeys('L', FS, T.rowL[0], T.rowL[1]), { t: T.topL[1], pose: `L${N}` }, ...HG.easedKeys('L', FS, T.lowerL[0], T.lowerL[1], true), { t: D, pose: 'R0' }];
  const props = [B.heldProp('r', 'handle', SIZE), B.heldProp('l', 'handle', SIZE)];
  const ex = HG.makeEx(m, { poses, keyframes, props, contacts });
  const held = ['r', 'l'].map((side) => ({ side, grip: 'handle', size: DSZ }));
  const rep = B.sweep(ex, { held, fixed: ['pelvis'] });
  let footMin = 1e9;
  if (legLift) { const tl = L.R.buildTimeline(ex); for (let i = 0; i <= 300; i++) { const pz = tl.pose((i / 300) * D), W = L.R.evalPose(L.rig, pz, contacts); for (const s of ['r', 'l']) if (pz.ik[`leg_${s}`].weight < 0.999) footMin = Math.min(footMin, HP.bottomOf(W, `foot_${s}`)); } }
  const W0 = L.fk(poses.R0, contacts), W1 = L.fk(poses[`R${N}`], contacts), st = P.stats(plank);
  const line = r1(180 - V.angle(V.sub(W0.neck_c7.p, W0.pelvis.p), V.sub(W0.ankle_l.p, W0.pelvis.p)));
  const flexDeg = (W) => Math.round(V.angle(V.sub(W.elbow_r.p, W.shoulder_r.p), [0, -1, 0]));
  return { ex, rep, W0, W1, st, line, flexDeg, P, HZ, N, poses, contacts, keyframes, props, armErr, footMin, legLift };
}
module.exports = { plankRaise };
