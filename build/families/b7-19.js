// Batch 7 package b7-19 (mostly chair exercises): helpers shared by the package's authors. Builds on b5-cablepull.js
// (seatedBox / leanTo: seated on a box with the feet flat), hips.js (module_, loopReport, fitLeg / fitArm), g3-meta.js
// (meta generator), b4-calvesglutes.js (heel raise about the ball of the foot) and equip.js (segment clearance) without
// changing them. Adds:
//   - meta(spec): writes build/meta/<id>.json with g3-meta and returns it (the specs live in each author)
//   - chairBase() / chairProps(): sitting tall near the front of a chair (seat box + thin backrest box)
//   - armSet(): sets the right arm channels and copies them to the left (symmetric, the rig mirrors the left side)
//   - armScan(): per-frame clearance of the arms from the body and between the two arms, floor, planted-foot slide
//   - seatedArms(): the whole author for a symmetric seated arm move from key arm channel sets
//   - keysFrom(): keyframes from [t, pose] pairs
const fs = require('fs');
const path = require('path');
const L = require('../lib');
const { R, V, Q, rig, r1, clone } = L;
const H = require('./hips');
const B = require('./b5-cablepull');
const EQ = require('./equip');
const M = require('./g3-meta');

const META = path.join(__dirname, '../meta');
function meta(spec) { M.write(spec); return JSON.parse(fs.readFileSync(path.join(META, `${spec.id}.json`), 'utf8')); }

// Sitting tall near the front of a chair, feet flat a little wider than the hips (planted leg contacts).
const chairBase = (o = {}) => B.seatedBox({ feet: 'floor', seatH: 46, stance: 20, footAhead: 8, hipAbd: 10, ...o });
// Chair: the seat box from the base (its depth extended backward by `extra` cm, the front edge kept) and a 3 cm backrest
// rising backH cm above the seat at the back edge.
function chairProps(base, { extra = 8, backH = 44 } = {}) {
  const s = clone(base.seat); s.id = 'chair_seat';
  const front = s.center[0] + s.size[0] / 2; s.size[0] += extra; s.center[0] = r1(front - s.size[0] / 2);
  const back = { id: 'chair_back', kind: 'box', center: [r1(s.center[0] - s.size[0] / 2 + 1.5), s.size[1], 0], size: [3, backH, s.size[2]] };
  return [s, back];
}

// Right arm channels { sh: {plane, elev, axial}, el, wr: {pron, flex, dev}, sc: {protract, elevate} } copied to the left
function armSet(pose, a) {
  const p = clone(pose);
  for (const s of ['r', 'l']) {
    p.ch[`shoulder_${s}`] = { plane: r1(a.sh.plane), elev: r1(a.sh.elev), axial: r1(a.sh.axial ?? 0) };
    p.ch[`elbow_${s}`] = { flex: r1(a.el) };
    p.ch[`wrist_${s}`] = { pron: r1(a.wr?.pron ?? 90), flex: r1(a.wr?.flex ?? 0), dev: r1(a.wr?.dev ?? 0) };
    if (a.sc) p.ch[`sc_${s}`] = { protract: r1(a.sc.protract ?? 0), elevate: r1(a.sc.elevate ?? 0) };
  }
  return p;
}
const lerpArm = (a, b, f) => {
  const m = (x, y) => (x ?? 0) + ((y ?? 0) - (x ?? 0)) * f;
  return { sh: { plane: m(a.sh.plane, b.sh.plane), elev: m(a.sh.elev, b.sh.elev), axial: m(a.sh.axial, b.sh.axial) }, el: m(a.el, b.el),
    wr: { pron: m(a.wr?.pron ?? 90, b.wr?.pron ?? 90), flex: m(a.wr?.flex, b.wr?.flex), dev: m(a.wr?.dev, b.wr?.dev) },
    sc: { protract: m(a.sc?.protract, b.sc?.protract), elevate: m(a.sc?.elevate, b.sc?.elevate) } };
};

// Arm clearance at one frame (cm; < 0 = into): the right forearm / hand / upper arm from the trunk, head and legs (arm shapes
// skipped), and the gap between the two arms (2 x the right arm's distance from the midline, for symmetric moves).
const ARMS = /^(deltoid|upperarm|biceps|forearm|hand|thumb)_[rl]$/;
const NEAR_SH = /^(deltoid|upperarm|biceps|forearm|hand|thumb)_[rl]$|^(traps|pecs)_[rl]$|^(chest|ribcage)$/;
function armClear(W, { sides = ['r'], legs = true } = {}) {
  let best = { d: 1e9 };
  const skipLegs = legs ? null : /^(thigh|quad|shank|calf|foot|buttock)_/;
  for (const s of sides) {
    const segs = [[W[`elbow_${s}`].p, W[`wrist_${s}`].p, 3.2, ARMS, 'forearm'], [W[`wrist_${s}`].p, V.add(W[`wrist_${s}`].p, Q.rot(W[`wrist_${s}`].q, [1, -12, 0])), 2.2, ARMS, 'hand'],
      [V.add(W[`shoulder_${s}`].p, V.scale(V.sub(W[`elbow_${s}`].p, W[`shoulder_${s}`].p), 0.45)), W[`elbow_${s}`].p, 4.2, NEAR_SH, 'upperarm']];
    for (const [a, b, rr, skip, what] of segs) {
      const re = skipLegs ? new RegExp(`${skip.source}|${skipLegs.source}`) : skip;
      const c = EQ.segmentClear(W, a, b, rr, { skip: re, n: 10 });
      if (c.d < best.d) best = { d: +c.d.toFixed(2), id: c.id, what: `${what}_${s}` };
    }
  }
  return best;
}
function armGap(W) { // symmetric: the right arm's closest approach to the midline (surface), times 2
  const pts = [[W.elbow_r.p, 4], [V.scale(V.add(W.elbow_r.p, W.wrist_r.p), 0.5), 3.3], [W.wrist_r.p, 2.6], [V.add(W.wrist_r.p, Q.rot(W.wrist_r.q, [1, -9, 0])), 2.4]];
  return +(2 * Math.min(...pts.map(([p, r]) => p[2] - r))).toFixed(2);
}

// Whole-loop scan: floor, planted slide, arm clearance (min, with where / when), arm gap, channel jumps.
function armScan(ex, { planted = ['leg_r', 'leg_l'], sides = ['r'], legs = true, gap = true, probe = null } = {}) {
  let clr = { d: 1e9 }, g = 1e9, jump = { v: 0 }, prev = null;
  const rep = H.loopReport(ex, { planted, probe: (W, pz, t, out) => {
    const c = armClear(W, { sides, legs }); if (c.d < clr.d) clr = { ...c, t: +t.toFixed(2) };
    if (gap) g = Math.min(g, armGap(W));
    const cc = {}; for (const j of ['shoulder_r', 'elbow_r', 'wrist_r', 'shoulder_l', 'elbow_l', 'wrist_l']) for (const k in pz.ch[j] || {}) cc[`${j}.${k}`] = pz.ch[j][k];
    if (prev) for (const k in cc) { const d = Math.abs(cc[k] - (prev[k] ?? cc[k])); if (d > jump.v) jump = { v: +d.toFixed(2), k, t: +t.toFixed(2) }; }
    prev = cc;
    if (probe) probe(W, pz, t, out);
  } });
  return { ...rep, clear: clr, gap: +g.toFixed(2), jump };
}
function limits(poses) {
  const viol = [];
  for (const [name, p] of Object.entries(poses)) for (const j in p.ch) { const lim = rig.byId[j] && rig.byId[j].limits; if (!lim) continue; for (const c in p.ch[j]) if (lim[c] && (p.ch[j][c] < lim[c][0] - 0.5 || p.ch[j][c] > lim[c][1] + 0.5)) viol.push(`${name}.${j}.${c}=${p.ch[j][c]}`); }
  return viol;
}
const keysFrom = (pairs) => pairs.map(([t, pose]) => ({ t: +(+t).toFixed(3), pose }));
const fail = (id, bad) => { const b = bad.filter(Boolean); if (b.length) { console.error(`FAIL ${id}: ${b.join('; ')}`); process.exitCode = 1; } };
// times of the phase boundaries by id
const phaseT = (meta) => Object.fromEntries(meta.timeline.phases.map((p) => [p.id, p]));

// A symmetric seated arm move on a chair. arms: { name: armSpec } (right arm channels, copied to the left); seq: [[t, name]];
// lean: optional trunk lean (deg, + forward) for every pose; minClear / minGap: allowed arm clearance and arm gap (cm).
// kin(set, W(name)) fills the kinematics rows. Returns the module (written) and the scan report.
function seatedArms(meta, { arms, seq, lean = 0, minClear = -0.5, minGap = 0, kin = null, base: baseOpt = {}, chair = {} } = {}) {
  const id = meta.exercise.id, base = chairBase(baseOpt);
  const body = lean ? B.leanTo(base, lean) : clone(base.pose);
  const poses = {};
  for (const [name, a] of Object.entries(arms)) poses[name] = armSet(body, a);
  const ex = H.module_(meta, base.contacts, poses, keysFrom(seq));
  ex.props = chairProps(base, chair);
  ex.checks.measure = { name: 'rootTravel', min: 0, max: 1 };
  const rep = armScan(ex, {});
  const seat = ex.props[0];
  let thigh = 1e9; for (const p of Object.values(poses)) thigh = Math.min(thigh, B.thighOnSeat(L.fk(p, base.contacts), seat));
  if (kin) kin(H.setKin(ex), (n) => L.fk(poses[n], base.contacts), poses);
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify({ floor: rep.floor, slide: rep.slide, clear: rep.clear, gap: rep.gap, jump: rep.jump, thigh: r1(thigh) })}`);
  fail(id, [rep.floor < -0.5 && 'below the floor', rep.slide > 0.05 && 'feet slide', rep.clear.d < minClear && `arm into the body ${JSON.stringify(rep.clear)}`,
    rep.gap < minGap && `arms cross through each other (gap ${rep.gap})`, thigh < -2 && `thighs into the seat ${r1(thigh)}`, ...limits(poses).map((v) => `limit ${v}`)]);
  return { ex, rep, poses, base };
}

// Right arm solved onto a grip point (gear-bars.js armTo: palm / thumb / elbow wishes), returned as an arm spec for
// armSet (plus the grip error). rel: grip given relative to the right shoulder; elbowRel likewise.
const G = require('./gear-bars');
function solveSpec(pose, { gripRel, palm, thumb, elbowRel = null, wElbow = 0.6, sc = { protract: 0, elevate: 0 }, guess = null, contacts = null, grip = 'handle', wDir = 1.5 }) {
  const p = clone(pose); p.ch.sc_r = clone(sc);
  const S = L.fk(p, contacts).shoulder_r.p;
  const opt = { grip, palm, thumb, wDir, contacts, elbow: elbowRel ? V.add(S, elbowRel) : undefined, wElbow };
  if (guess) opt.guesses = [guess, ...[[0, 10, 0, 20, 0], [20, 15, 10, 40, 10], [30, 80, -60, 100, 90], [60, 30, 0, 5, 90], [90, 90, 0, 10, 90], [0, 120, -90, 130, 90]]];
  const q = G.armTo(p, V.add(S, gripRel), opt);
  return { spec: { sh: clone(q.ch.shoulder_r), el: q.ch.elbow_r.flex, wr: clone(q.ch.wrist_r), sc: clone(sc) }, err: q.__err, guess: G.guessOf(q) };
}
// keep wrap-around channels (shoulder plane / axial, wrist pron) within 180 of the previous key's, so keys interpolate the
// short way
function unwrapSpec(spec, prev) {
  if (!prev) return spec;
  const near = (v, ref) => { let x = v; while (x - ref > 180) x -= 360; while (x - ref < -180) x += 360; return r1(x); };
  spec.sh.plane = near(spec.sh.plane, prev.sh.plane); spec.sh.axial = near(spec.sh.axial, prev.sh.axial); spec.wr.pron = near(spec.wr.pron, prev.wr.pron);
  return spec;
}
// shoulder-to-grip distance with the elbow bent `flex` degrees (straight-ish arm reach to the fist)
function gripReach(pose, flex = 10, contacts = null) {
  const p = armSet(pose, { sh: { plane: 90, elev: 90, axial: 0 }, el: flex, wr: { pron: 90 } }), W = L.fk(p, contacts);
  return V.len(V.sub(EQ.gripPoint(W, 'r', 'handle').p, W.shoulder_r.p));
}

// angle helpers for kinematics text
const deg = (v) => `${Math.round(v)}°`;
const elbowAng = (W, s = 'r') => 180 - V.angle(V.sub(W[`shoulder_${s}`].p, W[`elbow_${s}`].p), V.sub(W[`wrist_${s}`].p, W[`elbow_${s}`].p));
const humFromDown = (W, s = 'r') => V.angle(V.sub(W[`elbow_${s}`].p, W[`shoulder_${s}`].p), [0, -1, 0]);

module.exports = { meta, chairBase, chairProps, armSet, lerpArm, armClear, armGap, armScan, limits, keysFrom, fail, phaseT, seatedArms, solveSpec, unwrapSpec, gripReach, deg, elbowAng, humFromDown };

// Right hand resting flat (palm down, fingers along the thigh) on top of the right thigh at fraction t from hip to knee,
// pressing lightly: the hand shape's centre sits `gap` cm above the thigh surface. Returns the pose (right arm solved) and
// the residual. Use mirrorTo('l') on a solved pose to copy channels to the left side.
const F4 = require('./b4-calvesglutes');
const HAND_C = rig.shapes.find((s) => s.id === 'hand_r').c, HAND_T = rig.shapes.find((s) => s.id === 'hand_r').r[0];
function handOnThigh(pose, { t = 0.75, side = 'r', gap = 0.2, contacts = null, guess = null, elbowOut = 10 } = {}) {
  // solved on the right; for side 'l' the left thigh point is mirrored to the right first (the rig is symmetric)
  const W0 = L.fk(pose, contacts), sgn = side === 'r' ? 1 : -1, mz = (v) => [v[0], v[1], v[2] * sgn];
  const hip = mz(W0[`hip_${side}`].p), knee = mz(W0[`knee_${side}`].p), pt = V.add(hip, V.scale(V.sub(knee, hip), t));
  const Wm = side === 'r' ? W0 : null;
  const top = side === 'r' ? F4.surfaceBelow(Wm, [pt[0], pt[1] + 30, pt[2]], ['thigh_r', 'quad_r']) : F4.surfaceBelow(W0, [pt[0], pt[1] + 30, -pt[2]], ['thigh_l', 'quad_l']);
  const target = [pt[0], top + HAND_T + gap, pt[2]], along = V.norm([knee[0] - hip[0], 0, knee[2] - hip[2]]);
  const S = W0.shoulder_r.p, elbow = V.add([S[0], S[1], S[2] * 1], [-2, -24, elbowOut]);
  const center = (W) => V.add(W.wrist_r.p, Q.rot(W.wrist_r.q, HAND_C));
  const q = G.armTo(pose, target, { grip: 'handle', wGrip: 0, palm: [0, -1, 0], wDir: 2, elbow, wElbow: 0.15, contacts,
    extra: [(W) => V.sub(center(W), target).map((v) => v * 6), (W) => V.sub(V.scale(Q.rot(W.wrist_r.q, [0, -1, 0]), 1), along).map((v) => v * 1)],
    guesses: [guess || [30, 30, 20, 60, 160], [20, 20, 0, 70, 170], [40, 35, 30, 50, 150]] });
  const Wq = L.fk(q, contacts), err = V.len(V.sub(center(Wq), target));
  return { pose: q, err: +err.toFixed(2), target, guess: G.guessOf(q) };
}
// copy the right arm channels to the left arm
const armToLeft = (p) => { for (const j of ['shoulder', 'elbow', 'wrist', 'sc']) if (p.ch[`${j}_r`]) p.ch[`${j}_l`] = clone(p.ch[`${j}_r`]); return p; };
Object.assign(module.exports, { handOnThigh, armToLeft });
