// b7-19: standing calf raise from a deficit on a step box (after author-single-leg-calf-raise-off-step.js): the ball of
// the foot on the step edge, the heel lowering below the step into a stretch and rising onto the ball of the foot, the foot
// pivoting about a fixed point under the ball (b4-calvesglutes.js ballPivot). Options:
//   legs: 'both' (both feet on the edge) or 'right' (left knee bent, foot lifted behind)
//   support: 'none' (arms hang at the sides) or 'chair' (both hands on the top of a chair backrest in front, planted hand
//   contacts; the backrest height is set from the solved hands so the palms rest on it)
const L = require('../lib');
const { V, r1, clone } = L;
const H = require('./hips');
const B3 = require('./b3-legs');
const F = require('./b4-calvesglutes');
const Y = require('./b7-19');

function stepCalf(meta, { legs = 'both', support = 'none', LEAN = 4, STEP = 20, PITCH_TOP = 30, PITCH_LOW = -20, HALF = 9.5, TOE = 5, handFwd = 36, handDrop = 26 }) {
  const id = meta.exercise.id, both = legs === 'both';
  const st = L.POSES.standing({ stance: HALF, toeOut: TOE }).pose;
  const legC = ['r', 'l'].map((s) => H.legC(s, { rot: H.footQ(0, s === 'r' ? -TOE : TOE) }));
  const chairH = support === 'chair';
  const handC = chairH ? [Object.assign(L.handContact('r'), { pole: [-0.3, -1, 0.6] }), Object.assign(L.handContact('l'), { pole: [-0.3, -1, -0.6] })] : [];
  const contacts = [legC[0], ...(both ? [legC[1]] : []), ...handC];
  const legsOnly = contacts.filter((c) => c.id.startsWith('leg_'));
  const ROOT_Z = both ? 0 : 5.5;
  const balls = { r: F.ballPivot([0, L.ANKLE_H + STEP, HALF], -TOE), l: F.ballPivot([0, L.ANKLE_H + STEP, -HALF], TOE) };
  let HAND = null;
  function poseAt(pitch) {
    const p = clone(st), f = pitch / PITCH_TOP;
    p.ik = { leg_r: { target: balls.r.ankleFor(pitch), weight: 1, handRot: balls.r.rotFor(pitch) } };
    if (both) p.ik.leg_l = { target: balls.l.ankleFor(pitch), weight: 1, handRot: balls.l.rotFor(pitch) };
    const lean = chairH ? LEAN : 0;
    const dx = p.ik.leg_r.target[0] + 2.5 * Math.max(0, f) + 1.5 * Math.min(0, f) - lean * 0.6;
    p.root.pos = [r1(dx * 10) / 10, 110, ROOT_Z]; p.root.rot = { pitch: r1(-1.5 * f - lean), roll: 0 };
    Object.assign(p.ch, { spine_l5: { rot: 0, flex: 0, latFlex: 0 }, spine_t12: { rot: 0, flex: 0, latFlex: 0 }, spine_t6: { rot: 0, flex: 0, latFlex: 0 } });
    p.ch.neck_c7 = { rot: 0, flex: r1(0.6 * f) }; p.ch.head_c1 = { rot: 0, flex: r1(0.7 * f) };
    if (!both) { p.ch.hip_l = { flex: 6, abd: -2, rot: 0 }; p.ch.knee_l = { flex: 75 }; p.ch.ankle_l = { dorsi: -25 }; }
    let a = 80, b = 130;
    for (let i = 0; i < 50; i++) { const y = (a + b) / 2; p.root.pos[1] = y; if (H.kneeOf(L.fk(p, legsOnly), 'r') > 4) a = y; else b = y; }
    p.root.pos[1] = +((a + b) / 2).toFixed(2);
    let q = H.fitLeg(p, 'r', legC[0], p.ik.leg_r.target, { handRot: p.ik.leg_r.handRot, rot: -TOE });
    if (both) q = H.fitLeg(q, 'l', legC[1], p.ik.leg_l.target, { handRot: p.ik.leg_l.handRot, rot: -TOE });
    const keep = both ? null : { hip_l: clone(q.ch.hip_l), knee_l: clone(q.ch.knee_l), ankle_l: clone(q.ch.ankle_l) };
    q = B3.armsHang(q, { out: 9 }); delete q.__armCost;
    if (keep) Object.assign(q.ch, keep);
    if (HAND) {
      q.ch.sc_l = { protract: 8, elevate: 0 }; q.ch.sc_r = { protract: 8, elevate: 0 };
      const G = [{ shoulder_r: { plane: 80, elev: 45, axial: 0 }, elbow_r: { flex: 25 }, wrist_r: { pron: 170, flex: -30, dev: 0 } }];
      const GL = [{ shoulder_l: { plane: 80, elev: 45, axial: 0 }, elbow_l: { flex: 25 }, wrist_l: { pron: 170, flex: -30, dev: 0 } }];
      q = H.fitArm(q, 'r', handC[0], HAND.r, G); delete q.__cost; q.ik.arm_r = { target: HAND.r.slice(), weight: 1 };
      q = H.fitArm(q, 'l', handC[1], HAND.l, GL); delete q.__cost; q.ik.arm_l = { target: HAND.l.slice(), weight: 1 };
    }
    return q;
  }
  if (chairH) {
    const W = L.fk(poseAt(0), legsOnly), S = W.shoulder_r.p;
    HAND = { r: [r1(S[0] + handFwd), r1(S[1] - handDrop), r1(S[2] - 2)] }; HAND.l = [HAND.r[0], HAND.r[1], -HAND.r[2]];
  }
  const DOWN = [0, -5, -10, -15, -20], UP = [-15, -10, -5, 0, 6, 12, 18, 24, 30];
  const nm = (pt) => (pt < 0 ? `m${-pt}` : `p${pt}`);
  const poses = {};
  for (const pt of [...new Set([...DOWN, ...UP])]) poses[nm(pt)] = poseAt(pt);
  poses.low2 = poseAt(PITCH_LOW - 0.5); poses.top2 = poseAt(PITCH_TOP + 0.6);
  const kfs = [[0, 'p0'], [0.6, 'p0']];
  DOWN.slice(1).forEach((pt, i) => kfs.push([r1(100 * (0.6 + 1.2 * F.invEase((i + 1) / 4))) / 100, nm(pt)]));
  kfs.push([2.2, 'low2']);
  UP.forEach((pt, i) => kfs.push([r1(100 * (2.4 + 1.3 * F.invEase((i + 1) / UP.length))) / 100, nm(pt)]));
  kfs.push([4.3, 'top2'], [4.6, 'p30']);
  [24, 18, 12, 6, 0].forEach((pt, i) => kfs.push([r1(100 * (4.6 + 1.3 * F.invEase((i + 1) / 5))) / 100, nm(pt)]));
  kfs.push([6.4, 'p0']);
  F.wrapAll(poses);
  const ex = H.module_(meta, contacts, poses, Y.keysFrom(kfs));
  // step: top edge 1 cm behind the pivot under the ball of the foot; the heel hangs past it
  const EDGE = r1(balls.r.B[0] - 1);
  const props = [];
  let chairInfo = null;
  if (chairH) {
    const W = L.fk(poses.p0, contacts), handBot = Math.min(H.bottomOf(W, 'hand_r'), H.bottomOf(W, 'hand_l'));
    const hc = V.add(W.wrist_r.p, L.Q.rot(W.wrist_r.q, L.rig.shapes.find((x) => x.id === 'hand_r').c)), backX = r1(hc[0]), top = r1(handBot);
    const SEAT = 46, depth = 42, width = 44;
    props.push({ id: 'chair_back', kind: 'box', center: [backX, SEAT, 0], size: [3, r1(top - SEAT), width] });
    props.push({ id: 'chair_seat', kind: 'box', center: [r1(backX - 1.5 + depth / 2), 0, 0], size: [depth, SEAT, width] });
    chairInfo = { backX, top };
  }
  const BOXL = r1(Math.min(40, chairInfo ? chairInfo.backX - 1.5 - EDGE - 3 : 40));
  props.unshift({ id: 'step', kind: 'box', center: [r1(EDGE + BOXL / 2), 0, both ? 0 : 4], size: [BOXL, STEP, both ? 60 : 50] });
  ex.props = props;
  let ballDrift = 0, heel = [1e9, -1e9], boxPen = 0;
  const heel0 = balls.r.heelY(L.fk(poses.p0, contacts), 'r');
  const sides = both ? ['r', 'l'] : ['r'];
  const footShapes = Object.fromEntries(sides.map((s) => [s, L.rig.shapes.find((x) => x.id === `foot_${s}`)]));
  const rep = Y.armScan(ex, { planted: chairH ? ['arm_l', 'arm_r'] : [], sides: ['r', 'l'], gap: false, probe: (W) => {
    for (const s of sides) ballDrift = Math.max(ballDrift, balls[s].drift(W, s));
    const h = balls.r.heelY(W, 'r') - heel0; heel = [Math.min(heel[0], h), Math.max(heel[1], h)];
    for (const s of sides) { const g = L.R.shapeWorld(W, footShapes[s]); for (let k = -10; k <= 10; k++) { const u = k / 10, pnt = V.add(g.c, V.add(V.scale(g.axes[0], u), V.scale(g.axes[1], -Math.sqrt(1 - u * u)))); if (pnt[0] > EDGE) boxPen = Math.max(boxPen, STEP - pnt[1]); } }
  } });
  const W0 = L.fk(poses.p0, contacts), Wt = L.fk(poses.p30, contacts), Wl = L.fk(poses.m20, contacts);
  const travel = V.len(V.sub(Wt.pelvis.p, Wl.pelvis.p));
  ex.checks.measure = { name: 'rootTravel', min: 0, max: Math.ceil(travel + 2) };
  ex.checks.plantedContacts = chairH ? ['arm_l', 'arm_r'] : [];
  const info = { W0, Wt, Wl, heel, STEP, chairInfo, both };
  return { ex, rep, info, check: () => {
    console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify({ floor: rep.floor, slide: rep.slide, clear: rep.clear, dorsiR: rep.dorsiR, kneeR: rep.kneeR })} ballDrift ${ballDrift.toFixed(3)} heel ${heel.map(r1)} boxPen ${r1(boxPen)} travel ${r1(travel)} chair ${JSON.stringify(chairInfo)} step ${JSON.stringify(props[0])}`);
    Y.fail(id, [rep.slide > 0.05 && 'planted hand slides', ballDrift > 0.05 && 'ball of the foot slides', boxPen > 0.6 && 'foot sinks into the step', rep.dorsiR[1] > 35 && 'ankle past its limit', BOXL < 20 && 'no room for the step', rep.floor < -0.5 && 'below the floor', rep.clear.d < -0.5 && `arm into the body ${JSON.stringify(rep.clear)}`, chairInfo && (chairInfo.top < 78 || chairInfo.top > 105) && `odd chair back height ${chairInfo.top}`, ...Y.limits(poses)]);
  } };
}
module.exports = { stepCalf };
