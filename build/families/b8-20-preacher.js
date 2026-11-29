// b8-20 standing preacher builder: a copy of g3-benches.preacher (shared file, not edited) with a standing base added
// (opt.stand): the athlete stands behind the preacher pad with the trunk leaning onto it, feet planted; the preacher
// bench's seat is set down to a low floor plate (seatH) and moved behind the heels so it does not touch the legs, which
// leaves the sloped arm pad on its post as a standing preacher station. The seated / kneeling code paths are unchanged.
// Also returns the bench gear (pb) so authors can re-check items after changing the keys.
const L = require('../lib');
const { R, V, Q, r1, clone } = L;
const H = require('./hips');
const GB = require('./gear-benches');
const GBR = require('./gear-bars');
const EQ = require('./equip');
const D = require('./dumbbell');
const GA = require('./gear-attach');
const G3 = require('./g3-benches');
const { fail, armsAt, mz } = G3;
const M4 = require('./b4-core2');
const C3 = require('./b3-curls');
const K4 = require('./b4-curls2');
function preacher(meta, opt = {}) {
  const id = meta.exercise.id, item = opt.item, two = item === 'cable-bar' || item === 'band', gripKind = opt.grip || 'under', ball = opt.support === 'ball';
  const SEAT_H = opt.stand ? 0.5 : opt.kneel ? (ball ? 1 : 12) : 52, ANGLE = opt.angle ?? 45, STANCE = 16, FOOT_DX = 30;
  let contacts, base0;
  if (opt.kneel) {
    // kneeling: shins on a cushion (the preacher bench seat set low; on the mat for the ball), thighs leaning a little
    // forward, trunk leaning over the support; legs planted (ankle targets, world-locked feet)
    const z0 = () => ({ rot: 0, flex: 0, latFlex: 0 });
    let p = { root: { pos: [0, 70, 0], rot: { pitch: opt.pitch ?? -24 } }, ch: { spine_l5: { rot: 0, flex: 2, latFlex: 0 }, spine_t12: { rot: 0, flex: 6, latFlex: 0 }, spine_t6: { rot: 0, flex: 6, latFlex: 0 }, neck_c7: { rot: 0, flex: -6 }, head_c1: { rot: 0, flex: -4 },
      sc_r: { protract: 26, elevate: 0 }, sc_l: { protract: 26, elevate: 0 }, hip_r: { flex: opt.hip ?? 34, abd: 6, rot: 0 }, hip_l: { flex: opt.hip ?? 34, abd: 6, rot: 0 }, knee_r: { flex: opt.knee ?? 100 }, knee_l: { flex: opt.knee ?? 100 }, ankle_r: { dorsi: -60 }, ankle_l: { dorsi: -60 },
      shoulder_r: { plane: 0, elev: 10, axial: 0 }, shoulder_l: { plane: 0, elev: 10, axial: 0 }, elbow_r: { flex: 10 }, elbow_l: { flex: 10 }, wrist_r: { pron: 0, flex: 0, dev: 0 }, wrist_l: { pron: 0, flex: 0, dev: 0 } } };
    const shinLow = (W) => Math.min(...['shank_r', 'shank_l', 'calf_r', 'calf_l', 'foot_r', 'foot_l'].map((sid) => M4.bottomOf(W, sid)));
    p = L.solvePose(p, ['root.pos.1'], [(W) => [(shinLow(W) - SEAT_H - 0.2) * 3]]).pose;
    const Wk = L.fk(p); p.root.pos[0] = r1(p.root.pos[0] + (opt.kneeX ?? 16) - Wk.knee_r.p[0]);
    const Wk2 = L.fk(p);
    contacts = ['r', 'l'].map((sd) => Object.assign(L.legContact(sd), { label: `${sd === 'r' ? 'Right' : 'Left'} foot (kneeling)`, pole: [1, -0.3, sd === 'r' ? 0.1 : -0.1], handRot: Wk2[`ankle_${sd}`].q.map((v) => +v.toFixed(6)) }));
    p.ik = { leg_r: { target: Wk2.ankle_r.p.map(r1), weight: 1 }, leg_l: { target: Wk2.ankle_l.p.map(r1), weight: 1 } };
    base0 = p;
  } else if (opt.stand) {
    // standing behind the pad: feet planted hip width (leg IK, world targets), hips pushed back a little with soft knees,
    // trunk leaning forward over the pad (root pitch plus spine), chest against the pad's top edge
    const st = L.POSES.standing({ stance: 12, toeOut: 10 });
    contacts = st.contacts;
    const p = clone(st.pose), LEAN = opt.lean ?? 22;
    Object.assign(p.ch, { spine_l5: { rot: 0, flex: 2, latFlex: 0 }, spine_t12: { rot: 0, flex: 6, latFlex: 0 }, spine_t6: { rot: 0, flex: 6, latFlex: 0 },
      sc_r: { protract: 26, elevate: 0 }, sc_l: { protract: 26, elevate: 0 }, neck_c7: { rot: 0, flex: -10 }, head_c1: { rot: 0, flex: -6 },
      hip_r: { flex: LEAN, abd: 2, rot: -8 }, hip_l: { flex: LEAN, abd: 2, rot: -8 } });
    p.root.pos = [opt.hipBack ?? -7, 88.4, 0]; p.root.rot = { pitch: -LEAN };
    base0 = p;
  } else {
  const st = L.POSES.standing({ stance: STANCE, toeOut: 10 });
  contacts = st.contacts;
  let p = clone(st.pose); delete p.ik;
  Object.assign(p.ch, { spine_l5: { rot: 0, flex: 2, latFlex: 0 }, spine_t12: { rot: 0, flex: 6, latFlex: 0 }, spine_t6: { rot: 0, flex: 6, latFlex: 0 },
    hip_r: { flex: 88, abd: 6, rot: -4 }, hip_l: { flex: 88, abd: 6, rot: -4 }, knee_r: { flex: 90 }, knee_l: { flex: 90 }, sc_r: { protract: 26, elevate: 0 }, sc_l: { protract: 26, elevate: 0 },
    neck_c7: { rot: 0, flex: -6 }, head_c1: { rot: 0, flex: -4 } });
  p.root.pos = [-2, 60, 0]; p.root.rot = { pitch: -24 };
  const seatY = (W) => Math.min(...['buttock_r', 'buttock_l', 'pelvis'].map((sid) => C3.shapePlaneDist(W, sid, [0, SEAT_H, 0], [0, 1, 0])));
  p = L.solvePose(p, ['root.pos.1'], [(W) => [seatY(W) * 4]]).pose;
  const W0 = L.fk(p);
  p.ik = { leg_r: { target: [r1(W0.hip_r.p[0] + FOOT_DX), L.ANKLE_H, STANCE], weight: 1 }, leg_l: { target: [r1(W0.hip_l.p[0] + FOOT_DX), L.ANKLE_H, -STANCE], weight: 1 } };
  base0 = p;
  }
  const S = L.fk(base0, contacts).shoulder_r.p, UA = V.len(L.rig.byId.elbow_r.offset);
  const EZ = opt.ez ?? (two ? 16 : 18), dz = EZ - S[2], cc = Math.sqrt(UA * UA - dz * dz), UAA = (ANGLE + 7) * R.DEG;
  const E = [r1(S[0] + cc * Math.cos(UAA)), r1(S[1] - cc * Math.sin(UAA)), EZ];
  const TRUNK = /^(chest|ribcage|abdomen|pecs_[rl]|pelvis|traps_[rl]|lats_[rl]|neck|head)/, NOT_TRUNK = new RegExp(`^(?!${TRUNK.source.slice(2, -1)})`);
  const Wbase = L.fk(base0, contacts);
  const X0 = opt.stand ? r1(Math.min(...['ankle_r', 'ankle_l'].map((j) => L.fk(base0, contacts)[j].p[0])) - 22) : 0;
  const benchAt = (armpit) => GB.preacherBench({ x: X0, params: Object.assign({ seatH: SEAT_H }, opt.kneel ? { seatD: 50, seatW: 44 } : {}, opt.stand ? { seatD: 12, seatW: 12 } : {}, GB.preacherFit(S, E, { x0: X0, angle: ANGLE, armpit, gap: 4.8 })) });
  let pb, ballInfo = null;
  if (ball) {
    // stability ball whose surface is the 'pad' plane at the elbow: centre below the elbow along the pad normal, resting on
    // the floor (radius from that condition); the ball is one sphere part for the clearance helpers
    const a = ANGLE * R.DEG, n = [Math.sin(a), Math.cos(a), 0], g = 4.8, Rb = (E[1] - g * Math.cos(a)) / (1 + Math.cos(a));
    const C = V.sub(E, V.scale(n, Rb + g)), bp = GA.stabilityBall({ x: r1(C[0]), d: r1(2 * Rb), squash: 0 });
    pb = { prop: bp.prop, parts: [{ id: 'ball', kind: 'cyl', a: bp.c, b: bp.c, r: bp.r }], surfaces: { pad: { o: V.sub(E, V.scale(n, g)), u: [Math.cos(a), -Math.sin(a), 0], n } }, points: { padLow: V.sub(E, V.scale(n, g)) }, ball: bp };
    ballInfo = { d: bp.prop.size[0], x: bp.prop.center[0] };
  } else {
    let lo = -24, hi = 6; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (GB.bodyClear(Wbase, benchAt(m), { skip: NOT_TRUNK, parts: /^(?!pad0$)/ }).d >= -0.8) lo = m; else hi = m; }
    pb = benchAt(r1(lo - 0.05));
  }
  const pad = pb.surfaces.pad;
  // left hand resting on the pad (one-hand versions)
  let base = base0;
  if (!two) {
    const g = ball ? V.add(pb.ball.c, V.scale(V.norm([Math.sin(ANGLE * R.DEG), Math.cos(ANGLE * R.DEG) * 0.8, -0.55]), pb.ball.r + 3.2)) : GB.padPoint(pad, 18, 3.2, -14);
    const ql = armsAt(base0, { g: mz(g), palm: mz(V.scale(pad.n, -1)), elbow: mz([E[0], E[1], -EZ]), wElbow: 1.5 }, null);
    base = clone(base0); for (const j of ['shoulder', 'elbow', 'wrist']) base.ch[`${j}_l`] = clone(ql.ch[`${j}_r`]);
  }
  // reach from the elbow to the handle point with a straight wrist
  const GRIP = 'handle';
  const reachOf = (pron) => { const q = clone(base); C3.setArm(q, 'r', { plane: 0, elev: 0.01, axial: 0, flex: 0, pron }); const W = L.fk(q); return V.len(V.sub(EQ.gripPoint(W, 'r', GRIP).p, W.elbow_r.p)); };
  const PRON = { under: 0, over: 175, neutral: 90 }[gripKind];
  const GZ = two ? (opt.gw ?? 42) / 2 : EZ;
  const rr = Math.sqrt(reachOf(PRON) ** 2 - (GZ - E[2]) ** 2);
  const wish = (a) => { const v = [Math.cos(a * R.DEG), Math.sin(a * R.DEG), 0]; return gripKind === 'under' ? { palm: v, thumb: [0, 0, 1] } : gripKind === 'over' ? { palm: V.scale(v, -1), thumb: [0, 0, -1] } : { palm: [0, 0, -1], thumb: v }; };
  let guesses = null;
  const solve = (a) => {
    const g = [E[0] + rr * Math.sin(a * R.DEG), E[1] - rr * Math.cos(a * R.DEG), GZ], w = wish(a);
    const q = GBR.armTo(base, g, { grip: GRIP, palm: w.palm, thumb: w.thumb, elbow: E, wElbow: 2.5, wDir: 1.2, mirror: two, guesses: guesses || undefined, contacts });
    return q;
  };
  // item clearance vs the pad (and the forearm vs the pad) for the start angle
  const DBS = { length: 30, diameter: 11 };
  const itemPad = (W) => {
    if (item === 'dumbbell') { const d = D.dumbbellAt(W, 'r', 'handle', DBS); return GB.segClear(d.ends[1], d.ends[0], d.r, pb); }
    if (item === 'cable-bar') { const b = EQ.barAt(W, GRIP); return GB.segClear(V.sub(b.c, V.scale(b.ax, 25)), V.add(b.c, V.scale(b.ax, 25)), 1.6, pb); }
    return GB.segClear(EQ.gripPoint(W, 'r', GRIP).p, V.add(EQ.gripPoint(W, 'r', GRIP).p, [0, 0, 6]), 1.8, pb);
  };
  const forearm = (W) => GB.bodyClear(W, pb, { skip: /^(?!forearm_r|hand_r|thumb_r)/ }).d;
  let a0 = opt.a0 || 0;
  if (!a0) { let l2 = ANGLE, h2 = ANGLE + 60; for (let i = 0; i < 14; i++) { const m = (l2 + h2) / 2, W = L.fk(solve(m), contacts); if (itemPad(W) >= 0.8 && forearm(W) >= -0.6) h2 = m; else l2 = m; } a0 = r1(h2 + 0.1); }
  const A1 = opt.a1 ?? 168;
  const FS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1], poses = {}, names = [];
  let err = 0;
  FS.forEach((f, i) => { const q = solve(a0 + (A1 - a0) * f); err = Math.max(err, q.__err); guesses = [GBR.guessOf(q)]; delete q.__err; delete q.__cost; if (i) K4.unwrapTo(q, poses[names[i - 1]]); poses[`c${i}`] = q; names.push(`c${i}`); });
  poses.squeeze = clone(poses[names[names.length - 1]]); poses.squeeze.ch.wrist_r.flex = r1(poses.squeeze.ch.wrist_r.flex + 3); if (two) poses.squeeze.ch.wrist_l.flex = poses.squeeze.ch.wrist_r.flex;
  const ph = (pid) => C3.phase(meta, pid);
  const keyframes = K4.keys(names, FS, { t0: ph('lift').start, t1: ph('lift').end, t2: ph('top').end, t3: ph('lower').end, D: meta.timeline.duration, squeeze: 'squeeze' });
  const ex = H.module_(meta, contacts, poses, keyframes);
  // cable: low pulley on the pad plane extended past its low end, a little above it
  const props = [pb.prop];
  let anchor = null;
  if (item === 'band') {
    // band from the floor in front of the bench (looped round the front foot, or a block bandDx cm further out), two strands
    const col = pb.points.padLow[0] + 12;
    anchor = [r1(col + (opt.bandDx ?? 0)), 4, 0];
    props.push({ id: 'band', kind: 'band', color: '#d9534f', anchor, attach: { joint: 'wrist_r', with: 'wrist_l', grip: 'handle' } });
    if (opt.bandDx) props.push({ id: 'block', kind: 'box', center: [anchor[0], 0, 0], size: [14, 8, 30] }); // heavy block on the floor the band is looped round
  } else if (item !== 'dumbbell') {
    const lowEnd = pb.points.padLow, a = V.add(V.add(lowEnd, V.scale(pad.u, opt.pulleyAlong ?? 42)), V.scale(pad.n, opt.pulleyUp ?? 9));
    anchor = [r1(a[0]), r1(Math.max(12, a[1])), two ? 0 : r1(GZ)];
    props.push(EQ.cableTower(anchor, { offset: [12, 0] }));
    props.push(two ? { id: 'bar', kind: 'cable', attachment: 'bar', size: [50, 3, 3], anchor, attach: { joint: 'wrist_r', with: 'wrist_l' } } : { id: 'handle', kind: 'cable', attachment: 'handle', size: [13, 3, 3], anchor, attach: { joint: 'wrist_r', grip: 'handle' } });
  } else props.push({ id: 'db', kind: 'dumbbell', size: [DBS.length, DBS.diameter, DBS.diameter], attach: { joint: 'wrist_r', grip: 'handle' } });
  ex.props = props;
  // loop checks
  const pr = { item: 1e9, arms: { d: 1e9 }, body: { d: 1e9 }, elbow: 0, line: { d: 1e9 }, linePad: 1e9, w: [1e9, -1e9], floor: 1e9 };
  const ARMS = /^(?!upperarm_r|biceps_r|triceps_r|forearm_r|deltoid_r)/;
  const rep = H.loopReport(ex, { planted: ['leg_r', 'leg_l'], probe: (W, pz, tt) => {
    pr.item = Math.min(pr.item, itemPad(W));
    const ar = GB.bodyClear(W, pb, { skip: ARMS }); if (ar.d < pr.arms.d) pr.arms = Object.assign(ar, { t: +tt.toFixed(2) });
    const bo = GB.bodyClear(W, pb, { skip: /^(upperarm|biceps|triceps|forearm|elbow|deltoid|hand|thumb|thigh|buttock|pelvis)/ }); if (bo.d < pr.body.d) pr.body = Object.assign(bo, { t: +tt.toFixed(2) });
    pr.elbow = Math.max(pr.elbow, V.len(V.sub(W.elbow_r.p, E)));
    if (anchor) { const ends = item === 'band' ? [EQ.gripPoint(W, 'r', GRIP).p, EQ.gripPoint(W, 'l', GRIP).p] : [two ? EQ.barAt(W, GRIP).c : EQ.gripPoint(W, 'r', GRIP).p]; for (const end of ends) { const lc = EQ.lineClear(W, anchor, end, 0.5); if (lc.d < pr.line.d) pr.line = Object.assign(lc, { t: +tt.toFixed(2) }); pr.linePad = Math.min(pr.linePad, GB.segClear(anchor, V.add(anchor, V.scale(V.sub(end, anchor), 0.85)), 0.4, pb)); } }
    if (two && item !== 'band') { const w = EQ.barAt(W, GRIP).width; pr.w = [Math.min(pr.w[0], w), Math.max(pr.w[1], w)]; }
    if (item === 'dumbbell') pr.floor = Math.min(pr.floor, D.dumbbellMinY(W, 'r', 'handle', DBS));
  } });
  const Wb = L.fk(poses.c0, contacts), Wt = L.fk(poses.squeeze, contacts);
  C3.fillCurlKin(ex, Wb, Wt, poses.c0, poses.squeeze, 'r', ['Arm nearly straight on the pad 0.6 s', '1.2 s up, 0.3 s squeeze, 2.4 s down, 0.9 s at the bottom']);
  const set = H.setKin(ex), gapE = (W) => r1(V.dot(V.sub(W.elbow_r.p, pad.o), pad.n));
  set('Upper arm on the pad', 'setup', ball ? `Upper arm draped over a ${ballInfo.d} cm ball; elbow ${gapE(Wb)} cm off its surface` : `Pad ${ANGLE}° (top edge ${r1(pad.o[1])} cm high); elbow ${gapE(Wb)} cm off the pad surface (upper-arm radius)`);
  set('Upper arm on the pad', 'peak', `Elbow stays on the pad (drift ≤${r1(pr.elbow)} cm)`);
  const trunk = (W) => V.angle(V.sub(W.neck_c7.p, W.pelvis.p), [0, 1, 0]);
  ex.checks.measure = { name: 'trunkFlexion', min: Math.floor(trunk(Wb) - 2), max: Math.ceil(trunk(Wb) + 2) };
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify({ a0, a1: A1, err: r1(err), elbow: [r1(C3.elbowFlex(Wb, 'r')), r1(C3.elbowFlex(Wt, 'r'))], pron: [poses.c0.ch.wrist_r.pron, poses.squeeze.ch.wrist_r.pron], item: r1(pr.item), arms: pr.arms, body: pr.body, drift: r1(pr.elbow), ballInfo, line: pr.line.d < 1e8 ? { d: r1(pr.line.d), id: pr.line.id, t: pr.line.t } : null, linePad: r1(pr.linePad), w: pr.w.map(r1), floor: r1(pr.floor), slide: rep.slide, anchor })}`);
  fail(id, [[err < 0.6, `hand off the arc ${err}`], [pr.item > -0.5, 'item into the bench'], [pr.arms.d > -1.0, 'arm sinks into the pad'], [pr.body.d > -1.0, `body into the bench ${JSON.stringify(pr.body)}`], [pr.elbow < 2.5, 'elbow leaves the pad'],
    [!anchor || pr.line.d > -0.5, `cable into the body ${JSON.stringify(pr.line)}`], [!anchor || pr.linePad > -0.3, `cable through the pad ${pr.linePad}`], [!two || item === 'band' || pr.w[1] - pr.w[0] < 1.2, `grip width ${pr.w}`], [pr.floor > 0, 'dumbbell below the floor'], [rep.slide <= 0.05, 'feet slide']]);
  ex.__pb = pb;
  return ex;
}
module.exports = { preacher };
