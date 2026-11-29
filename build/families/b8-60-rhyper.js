// Batch 8, package b8-60: inclineReverseHyperX(), a copy of b7-27.inclineReverseHyper() with two options: opt.angle
// (bench back-pad incline, default 25) and opt.single (only the right leg rises; the left keeps hanging). Copied, not
// edited, so the shared family stays untouched.
const L = require('../lib');
const { R, V, Q, rig, r1, clone } = L;
const H = require('./hips');
const X = require('./b6-14');
const { kf, finish, dg } = require('./b7-27');
function inclineReverseHyperX(meta, opt = {}) {
  const id = meta.exercise.id, GB = require('./gear-benches'), DBH = require('./dumbbell'), CB = require('./core-b');
  const A = opt.angle ?? 25, BACK = 80, BENCH = DBH.bench({ x: 0, seat: 30, height: 45, width: 30, angle: A, back: BACK });
  const a = A * R.DEG, HG = BENCH.hinge, u = [-Math.cos(a), Math.sin(a), 0], nrm = [Math.sin(a), Math.cos(a), 0];
  const plane = { o: HG, n: nrm };
  const along = (p) => V.dot(V.sub(p, HG), u);
  const zero = () => ({ rot: 0, flex: 0, latFlex: 0 });
  let p = { root: { pos: [-40, 90, 0], rot: { pitch: -90 - A } }, ch: { spine_l5: { ...zero(), flex: -2 }, spine_t12: zero(), spine_t6: zero(), neck_c7: { rot: 0, flex: -14 }, head_c1: { rot: 0, flex: -14 },
    sc_r: { protract: 6, elevate: 0 }, sc_l: { protract: 6, elevate: 0 }, hip_r: { flex: 0, abd: 0, rot: 0 }, hip_l: { flex: 0, abd: 0, rot: 0 }, knee_r: { flex: 2 }, knee_l: { flex: 2 }, ankle_r: { dorsi: -30 }, ankle_l: { dorsi: -30 },
    shoulder_r: { plane: 60, elev: 60, axial: 0 }, shoulder_l: { plane: 60, elev: 60, axial: 0 }, elbow_r: { flex: 60 }, elbow_l: { flex: 60 }, wrist_r: { pron: 0, flex: 0, dev: 0 }, wrist_l: { pron: 0, flex: 0, dev: 0 } } };
  const front = (W) => Math.min(...['chest', 'pecs_r', 'pecs_l'].map((sh) => GB.shapePlane(W, sh, plane)));
  p = L.solvePose(p, ['root.pos.0', 'root.pos.1', 'root.rot.pitch'], [(W) => [(front(W) - 0.3) * 3, (GB.shapePlane(W, 'pelvis', plane) - 0.3) * 3, Math.min(0, GB.shapePlane(W, 'abdomen', plane) - 0.3) * 4, (along(W.hip_r.p) - (BACK + (opt.over ?? 11))) * 2]]).pose;
  let W = L.fk(p);
  // hands hold the pad edges beside the head (wrists just under the top surface, outside the pad)
  const S = W.shoulder_r.p, HT = V.add(V.add([S[0], S[1], 0], V.scale(u, -(along(S) - along(S) + 22))), [0, 0, 17.5]);
  const onPad = V.sub(HT, V.scale(nrm, V.dot(V.sub(HT, HG), nrm) + 3));
  const HAND = [r1(onPad[0]), r1(onPad[1]), 17.5];
  p = L.armToTarget(p, HAND, { wrist: { pron: -60, flex: 20, dev: 0 }, guess: [60, 70, 0] });
  p = CB.mirrorArm(p);
  const base = p; W = L.fk(base);
  const legsAt = (hip, knee, dorsi = -30) => { const q = clone(base); for (const sd of ['r', 'l']) { q.ch[`hip_${sd}`] = { flex: r1(hip), abd: 0, rot: 0 }; q.ch[`knee_${sd}`] = { flex: r1(knee) }; q.ch[`ankle_${sd}`] = { dorsi }; } return q; };
  // hanging: thighs about vertical (hip flexion = 90 + incline, the trunk pitches head-down), knees a little bent, toes clear of the floor
  let HB = 90 + A - (opt.hbOff ?? 14), KB = 22;
  { let q = legsAt(HB, KB, -20); while (Math.min(H.bottomOf(L.fk(q), 'foot_r'), H.bottomOf(L.fk(q), 'shank_r')) < 3 && KB < 90) { KB += 2; q = legsAt(HB, KB, -20); } }
  const TOP = -8;
  const poses = { bottom: legsAt(HB, KB, -20), r1: legsAt(HB * 0.65, KB * 0.7, -24), r2: legsAt(HB * 0.3, KB * 0.35, -28), top: legsAt(TOP, 2, -32), topHold: legsAt(TOP - 1, 2, -32), d1: legsAt(HB * 0.3, KB * 0.35, -28), d2: legsAt(HB * 0.65, KB * 0.7, -24) };
  if (opt.single) for (const k in poses) for (const j of ['hip_l', 'knee_l', 'ankle_l']) poses[k].ch[j] = clone(poses.bottom.ch[j]); // single leg: the left leg keeps hanging
  const keyframes = kf(meta, [['bottom', 'setup', 0], ['bottom', 'setup', 1], ['r1', 'raise', 0.35], ['r2', 'raise', 0.7], ['top', 'raise', 1], ['topHold', 'hold', 1], ['d1', 'lower', 0.35], ['d2', 'lower', 0.7], ['bottom', 'lower', 1], ['bottom', 'end']]);
  X.wrapPoses(poses);
  const ex = H.module_(meta, [], poses, keyframes); ex.props = [BENCH.prop];
  // leg clearance from the pad end: thigh / shank axis points past the tip must stay above the pad plane or off the end corner
  const TIP = BENCH.tip, BOT = V.sub(TIP, V.scale(nrm, 6));
  const legPad = (Wx) => { let best = 1e9; for (const id2 of ['thigh_r', 'thigh_l', 'shank_r', 'shank_l']) { const g = R.shapeWorld(Wx, rig.shapes.find((x) => x.id === id2)); for (let k = 1; k <= 10; k++) { const t = k / 10, pt = V.add(g.a, V.scale(V.sub(g.b, g.a), t)), rr = g.r[0] + (g.r[1] - g.r[0]) * t, al = along(pt), h = V.dot(V.sub(pt, HG), nrm);
    if (al <= BACK) best = Math.min(best, h - rr > -6 - rr && h < 0 ? h - rr : Math.max(h - rr, -6 - h - rr)); else best = Math.min(best, Math.hypot(al - BACK, Math.max(0, h, -6 - h)) - rr); } } return best; };
  let lp = 1e9, toe = 1e9, bodyPad = 1e9;
  const rep = H.loopReport(ex, { probe: (Wx) => { lp = Math.min(lp, legPad(Wx)); toe = Math.min(toe, H.bottomOf(Wx, 'foot_r')); } });
  const Wb = L.fk(poses.bottom), Wt = L.fk(poses.topHold);
  for (const sh of ['chest', 'pecs_r', 'abdomen', 'pelvis', 'ribcage']) bodyPad = Math.min(bodyPad, GB.shapePlane(Wb, sh, plane));
  const handErr = V.len(V.sub(Wb.wrist_r.p, HAND));
  const legDeg = (Wx) => { const dd = V.sub(Wx.ankle_r.p, Wx.hip_r.p); return Math.atan2(dd[1], -dd[0]) / R.DEG; };
  const set = H.setKin(ex);
  set('Hip extension', 'setup', `Hip flexed ${dg(HB)} (legs hanging off the top of the pad)`); set('Hip extension', 'peak', `${opt.single ? 'Right hip' : 'Hip'} ${dg(poses.topHold.ch.hip_r.flex)}${opt.single ? ' (left leg stays hanging)' : ''}; legs ${dg(legDeg(Wt))} above horizontal, in line with the ${A}° trunk`);
  set('Knee', 'setup', `Bent ${dg(KB)}`); set('Knee', 'peak', 'Straight (2°)');
  set('Trunk', 'setup', `Chest and belly on the ${A}° pad, head down toward the seat, hands on the pad edges`); set('Trunk', 'peak', 'Unchanged');
  set('Bench', 'setup', `Back pad at ${A}°, top end ${r1(TIP[1])} cm high; hip joints ${r1(along(Wb.hip_r.p) - BACK)} cm past it`); set('Bench', 'peak', 'Unchanged');
  set('Tempo', 'setup', 'Legs hanging 0.6 s'); set('Tempo', 'peak', '1.2 s up, 0.6 s pause, 1.6 s down');
  const m = X.fitMeasure(ex, 'hipFlexion', 3);
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify(rep)} HB ${HB} KB ${KB} legPad ${r1(lp)} toe ${r1(toe)} bodyPad ${r1(bodyPad)} handErr ${r1(handErr)} pitch ${base.root.rot.pitch} m ${r1(m)}`);
  finish(ex, id, rep, [[lp > -0.8, `legs into the pad ${r1(lp)}`], [toe > 1, `toes on the floor ${r1(toe)}`], [bodyPad > -1.5, `body into the pad ${r1(bodyPad)}`], [handErr < 1.5, `hands off the pad ${r1(handErr)}`]]);
  return ex;
}

module.exports = { inclineReverseHyperX };
