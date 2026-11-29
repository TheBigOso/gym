// Package b8-50 helpers (stability ball, bosu, medicine ball). Builds on build/families/b7-16.js (standing body, ball
// runs, push-up with free hands, hands behind the head), gear-g3attach.js (meta generator, rhythm, medicine ball) and
// gear-attach.js (stability ball / bosu geometry) without changing them. Adds:
//   - onSurface: root x / y solved so chosen body shapes rest on a ball or bosu (gap 0) while every other shape stays out
//     of it; the hip x is pinned so the body does not slide over the surface
//   - lyingOnBall: supine or prone body over a static ball with both feet planted (leg contacts, fitted channels)
//   - armsTo: both arms (symmetric) to a wrist point in front of the chest (hands together) or to fixed joint targets
//   - finish: loop report, measure range from the sampled timeline (as test/verify.mjs computes it), write, fail gate
const L = require('../lib');
const { R, V, Q, rig, r1, clone } = L;
const B7 = require('./b7-16');
const H = require('./hips');
const G = require('./gear-g3attach');
const GA = require('./gear-attach');
const EQ = require('./equip');

const shapeOf = (id) => rig.shapes.find((s) => s.id === id);
const ALL = rig.shapes.map((s) => s.id);

/* ---------------- surfaces ---------------- */
// a ball surface for the gap helpers ({ c, r, rx, ry })
const ballOf = (d, x = 0, z = 0, squash = 0.04) => GA.stabilityBall({ x, z, d, squash });
// gap of a shape to a bosu dome (dome up): the dome is a sphere cap (centre B.centre, radius B.sphereR) on a 4 cm base
function shapeBosuGap(W, B, id) { const s = { c: B.centre, r: B.sphereR, rx: B.sphereR, ry: B.sphereR }; return GA.shapeBallGap(W, s, id); }
const gapTo = (W, S, id) => (S.sphereR ? shapeBosuGap(W, S, id) : GA.shapeBallGap(W, S, id));

// Solve root x / y (and optionally pitch) so min gap over `rest` shapes = sink (resting, slightly pressed in), all shapes
// not matching `skip` stay outside the surface, the pelvis x stays at px (if given), nothing goes below the floor (except
// shapes in floorSkip).
function onSurface(p, S, { rest, px = null, pxJoint = 'pelvis', skip = /^$/, sink = 0.3, paths = ['root.pos.0', 'root.pos.1'], extra = [], iters = 300, floor = true, contacts = null } = {}) {
  const others = ALL.filter((id) => !rest.includes(id) && !skip.test(id));
  const objs = [(W) => [(Math.min(...rest.map((id) => gapTo(W, S, id))) + sink) * 4],
    (W) => (px == null ? [] : [(W[pxJoint].p[0] - px) * 1.5]),
    (W) => others.map((id) => Math.min(0, gapTo(W, S, id) - 0.2) * 4),
    (W) => (floor ? [Math.min(0, L.shapeMinY(W).y - 0.3) * 4] : []), ...extra];
  return L.solvePose(p, paths, objs, { iters, contacts }).pose;
}

// 1D: rotate the root pitch from `from` toward `to` until the first body shape (not matching skip) touches the surface
// (gap = -sink): the trunk is lowered onto the ball / dome.
function pitchOnto(p, S, { from, to, skip = FREE, sink = 0.3, step = 1 } = {}) {
  const ids = ALL.filter((id) => !skip.test(id));
  const gap = (pt) => { const q = clone(p); q.root.rot.pitch = pt; const W = L.fk(q); return Math.min(...ids.map((id) => gapTo(W, S, id))) + sink; };
  const dir = Math.sign(to - from); let a = from, b = null;
  if (gap(from) < 0) throw new Error('pitchOnto: already in contact at the start');
  for (let pt = from; dir * (to - pt) >= 0; pt += dir * step) { if (gap(pt) < 0) { b = pt; break; } a = pt; }
  if (b == null) throw new Error('pitchOnto: no contact');
  for (let i = 0; i < 25; i++) { const m = (a + b) / 2; if (gap(m) < 0) b = m; else a = m; }
  const q = clone(p); q.root.rot.pitch = r1(a); return q;
}

/* ---------------- legs planted ---------------- */
// feet flat (rot footQ(0, yaw)) or on the balls of the feet (pitch heel-up); contacts + targets
function feet({ x, half = 14, toe = 6, pitch = 0, pole = null, y = null } = {}) {
  const contacts = ['r', 'l'].map((s) => H.legC(s, { rot: H.footQ(pitch, s === 'r' ? -toe : toe), pole: pole ? [pole[0], pole[1], s === 'r' ? pole[2] : -pole[2]] : [1, 0.1, s === 'r' ? 0.3 : -0.3] }));
  const T = { r: [x, y ?? L.ANKLE_H, half], l: [x, y ?? L.ANKLE_H, -half] };
  return { contacts, T, planted: ['leg_r', 'leg_l'] };
}
function fitLegs(p, F, opt = {}) {
  p.ik = Object.assign(p.ik || {}, { leg_r: { target: F.T.r.slice(), weight: 1 }, leg_l: { target: F.T.l.slice(), weight: 1 } });
  let q = H.fitLeg(p, 'r', F.contacts[0], F.T.r, { rot: opt.rot ?? 0, abd: opt.abd ?? 0 }); q = H.fitLeg(q, 'l', F.contacts[1], F.T.l, { rot: opt.rot ?? 0, abd: opt.abd ?? 0 }); delete q.__cost;
  return q;
}
// heel-raise foot target on the ball of the foot: pitch deg heel up, ball of foot at ballX
function toesTarget(st, F, pitch, ballX, contacts) {
  const out = {}; for (const s of ['r', 'l']) out[s] = H.heelRaise(st, s, pitch, ballX, F.T[s][2], s === 'r' ? -6 : 6); return out;
}

/* ---------------- spine / head ---------------- */
function spine(p, { l5 = 0, t12 = 0, t6 = 0, rot = 0, lat = 0, neck = 0, neckRot = 0 } = {}) {
  p.ch.spine_l5 = { rot: r1(rot * 0.1), flex: r1(l5), latFlex: r1(lat * 0.3) };
  p.ch.spine_t12 = { rot: r1(rot * 0.45), flex: r1(t12), latFlex: r1(lat * 0.4) };
  p.ch.spine_t6 = { rot: r1(rot * 0.45), flex: r1(t6), latFlex: r1(lat * 0.3) };
  p.ch.neck_c7 = { rot: r1(neckRot * 0.5), flex: r1(neck * 0.45) }; p.ch.head_c1 = { rot: r1(neckRot * 0.5), flex: r1(neck * 0.55) };
  return p;
}
const base = () => { const p = clone(L.POSES.standing().pose); delete p.ik; p.ch.sc_r = { protract: 0, elevate: 0 }; p.ch.sc_l = { protract: 0, elevate: 0 }; for (const s of ['r', 'l']) { p.ch[`wrist_${s}`] = { pron: 0, flex: 0, dev: 0 }; p.ch[`knee_${s}`] = { flex: 0 }; } return p; };

/* ---------------- arms ---------------- */
// both arms to wrist points (right solved, left mirrored) given a function of W -> right wrist target
function armsMirror(p, tgtFn, { guess = [60, 90, 0], wrist = { pron: 0, flex: 0, dev: 0 }, elbowFn = null, flex = null } = {}) {
  const W = L.fk(p); const t = tgtFn(W);
  const q = L.armToTarget(p, t, { wrist, guess, axial: 0, axialW: 0.01, flex, extra: elbowFn ? (Wx) => elbowFn(Wx) : null });
  for (const j of ['shoulder', 'elbow', 'wrist']) q.ch[`${j}_l`] = clone(q.ch[`${j}_r`]);
  return q;
}
// arms straight, hands together `reach` cm out from the chest along the chest normal (front = +X of the T6 frame)
function armsStraightOut(p, { elbow = 6, inset = 3, dir = [1, 0, 0], guess = [85, 90, 0] } = {}) {
  return armsMirror(p, (W) => { const T = W.spine_t6, m = V.scale(V.add(W.shoulder_r.p, W.shoulder_l.p), 0.5), d = V.norm(Q.rot(T.q, dir)), side = V.norm(V.sub(W.shoulder_r.p, W.shoulder_l.p)); const reach = L.reach(elbow); const off = V.len(V.sub(W.shoulder_r.p, m)) - inset; const along = Math.sqrt(Math.max(1, reach * reach - off * off)); return V.add(V.add(m, V.scale(d, along)), V.scale(side, inset)); }, { guess, wrist: { pron: 0, flex: 0, dev: 0 } });
}

/* ---------------- measures and report ---------------- */
function measureVal(name, W, W0, pose) {
  if (name === 'shoulderLineIncl') return R.measures(W).shoulderLineIncl;
  if (name === 'kneeFlexion') return Math.max(R.measures(W).knee, 180 - V.angle(V.sub(W.hip_l.p, W.knee_l.p), V.sub(W.ankle_l.p, W.knee_l.p)));
  if (name === 'hipFlexion') return Math.max(pose.ch.hip_r?.flex ?? 0, pose.ch.hip_l?.flex ?? 0);
  if (name === 'trunkFlexion') return V.angle(V.sub(W.neck_c7.p, W.pelvis.p), [0, 1, 0]);
  if (name === 'rootTravel') return V.len(V.sub(W.pelvis.p, W0.pelvis.p));
}
function peakOf(ex, name) { const tl = R.buildTimeline(ex), W0 = R.evalPose(rig, tl.pose(0), ex.contacts); let pk = -1e9; for (let i = 0; i <= 800; i++) { const pz = tl.pose((i / 800) * tl.duration); pk = Math.max(pk, measureVal(name, R.evalPose(rig, pz, ex.contacts), W0, pz)); } return pk; }
// wrap channel angles (except shoulder elevation), drop solver scratch keys
// (wrist pronation and shoulder axial rotation have no rig limits: they are unwrapped along the keyframes instead, so
// interpolation never takes the long way round)
function clean(poses, keyframes = null) {
  for (const p of Object.values(poses)) { delete p.__cost; delete p.__err; for (const j in p.ch) for (const c in p.ch[j]) if (c !== 'elev') p.ch[j][c] = r1(L.wrap(p.ch[j][c])); }
  if (keyframes) { const seen = new Set(); let prev = null; for (const k of keyframes) { const p = poses[k.pose]; if (prev && !seen.has(k.pose)) for (const j in p.ch) for (const c of ['pron', 'axial']) if (p.ch[j][c] != null && prev.ch[j] && prev.ch[j][c] != null) p.ch[j][c] = r1(p.ch[j][c] + 360 * Math.round((prev.ch[j][c] - p.ch[j][c]) / 360)); seen.add(k.pose); prev = p; } }
  return poses;
}
// gates: list of [badCondition, message]
function finish(ex, { measure = 'trunkFlexion', pad = 3, planted = [], probe = null, gates = () => [], log = '' } = {}) {
  clean(ex.poses, ex.keyframes);
  const rep = H.loopReport(ex, { planted, probe });
  const pk = peakOf(ex, measure); ex.checks.measure = { name: measure, min: Math.floor(pk - pad), max: Math.ceil(pk + pad) };
  const f = L.write(ex);
  console.log(`${ex.exercise.id}: wrote ${f}\n  ${JSON.stringify(rep)} ${measure} ${pk.toFixed(1)} ${typeof log === 'function' ? log() : log}`);
  const bad = [[rep.slide > 0.05, `planted contacts slide ${rep.slide}`], [rep.floor < -0.5, `below the floor ${JSON.stringify(rep.floorAt)}`], ...gates(rep)];
  for (const [b, m] of bad) if (b) { console.error(`FAIL ${ex.exercise.id}: ${m}`); process.exitCode = 1; }
  return rep;
}
// probe accumulating min/max of named values: P.add(name, v); P.str()
function probes() { const o = {}; return { o, add(k, v) { const a = o[k] || (o[k] = [1e9, -1e9]); a[0] = Math.min(a[0], v); a[1] = Math.max(a[1], v); }, str() { return Object.entries(o).map(([k, [a, b]]) => `${k} ${a.toFixed(1)}..${b.toFixed(1)}`).join(' '); } }; }

// keyframes over a list of named poses at times: [[t, name]]
const keys = (list) => list.map(([t, pose]) => ({ t: +t.toFixed(3), pose }));
// sample a parameter function f in [0,1] -> pose as named poses p0..pn and keyframes from t0 to t1 (eased)
function sweep(poses, kf, poseAt, t0, t1, n, { from = 0, to = 1, prefix = 's', ease = true, cache = null } = {}) {
  for (let i = 1; i <= n; i++) {
    const u = i / n, f = from + (to - from) * (ease ? G.ease(u) : u), nm = `${prefix}${i}`;
    poses[nm] = poseAt(f); kf.push({ t: +(t0 + (t1 - t0) * u).toFixed(3), pose: nm });
  }
}

module.exports = { pitchOnto, B7, G, GA, H, EQ, L, ALL, shapeOf, ballOf, shapeBosuGap, gapTo, onSurface, feet, fitLegs, toesTarget, spine, base, armsMirror, armsStraightOut, measureVal, peakOf, clean, finish, probes, keys, sweep };

/* ---------------- meta with package defaults ---------------- */
Object.assign(G.SRC, {
  sternlicht2007: 'Sternlicht, Rugg, Fujii, Tomomitsu and Seki 2007, electromyographic comparison of a stability ball crunch with a traditional crunch (J Strength Cond Res 21(2):506-509)|https://pubmed.ncbi.nlm.nih.gov/17530953/',
  vera2000: 'Vera-Garcia, Grenier and McGill 2000, abdominal muscle response during curl-ups on both stable and labile surfaces (Phys Ther 80(6):564-569)|https://pubmed.ncbi.nlm.nih.gov/10842409/',
  marshall2005: 'Marshall and Murphy 2005, core stability exercises on and off a Swiss ball (Arch Phys Med Rehabil 86(2):242-249)|https://pubmed.ncbi.nlm.nih.gov/15706550/',
});
// spec: as G.meta; adds defaults for notes, guides, safety cautions and the reference listing note
function meta(s) {
  const m = G.meta(Object.assign({ notes: {}, guides: [], difficulty: 'Intermediate' }, s));
  return m;
}
const FREE = /^(upperarm|forearm|hand|thumb|biceps|deltoid|thigh|quad|shank|calf|foot|head|hair|jaw|nose|ear|eye|brow|neck)/;

/* ---------------- supine over a stability ball, feet planted ---------------- */
// pelvis fixed at pos (root), feet flat at feetX; pose(sp) solves the root pitch so the back rests on the ball. sp: spine()
// args (l5, t12, t6, rot, neck, neckRot) plus roll (root roll, deg) and dy (pelvis height change, cm, e.g. bridging).
function supineBall({ surface = null, D = 65, pos = [34, 52, 0], feetX = 84, half = 16, toe = 6, rest = ['abdomen', 'ribcage', 'pelvis', 'buttock_r', 'buttock_l', 'chest', 'traps_r', 'traps_l'], pitch0 = 50 } = {}) {
  const ball = surface || ballOf(D);
  const FT = feet({ x: feetX, half, toe, pole: [0.3, 1, 0.25] });
  function pose(sp, { arms = null, sink = 0.3 } = {}) {
    let p = base(); p.root.pos = [pos[0] + (sp.dx || 0), pos[1] + (sp.dy || 0), 0]; p.root.rot = { pitch: sp.pitch ?? pitch0, yaw: 0, roll: r1(sp.roll || 0) };
    spine(p, sp); p.ch.sc_r = { protract: r1(sp.prot || 0), elevate: r1(sp.elev || 0) }; p.ch.sc_l = clone(p.ch.sc_r);
    for (const s of ['r', 'l']) { p.ch[`hip_${s}`] = { flex: 60, abd: 4, rot: 0 }; p.ch[`knee_${s}`] = { flex: 90 }; p.ch[`ankle_${s}`] = { dorsi: 0 }; }
    p = onSurface(p, ball, { rest, sink, paths: ['root.rot.pitch'], skip: FREE, floor: false });
    p.root.rot.pitch = r1(p.root.rot.pitch);
    p = fitLegs(p, FT);
    if (arms) p = arms(p, sp) || p;
    return p;
  }
  return { ball, FT, pose, contacts: FT.contacts, planted: FT.planted, rest };
}
// back gap probe: min gap of the rest shapes, and the worst other-body penetration
function ballProbe(P, ball, rest, skipOther = /^$/) {
  return (W) => { P.add('backGap', Math.min(...rest.map((id) => gapTo(W, ball, id)))); P.add('bodyIn', GA.ballClear(W, ball, { skip: new RegExp(`^(${rest.join('|')})$|${skipOther.source}`) }).d); };
}
// two-hand plate hugged to the chest (grip at 3 and 9 o'clock, plate on the sternum); arm channels relative to the trunk,
// so the same arms work in every pose
function plateHug(p, { D = 30, up = -2, out = 2.6 } = {}) {
  const GBR = require('./gear-bars');
  const W = L.fk(p), T = W.spine_t6, Tx = (v) => Q.rot(T.q, v), T6 = (o) => V.add(T.p, Tx(o));
  const chestF = Math.max(...['pecs_r', 'pecs_l', 'chest'].map((id) => { const g = R.shapeWorld(W, shapeOf(id)); const n = V.norm(Tx([1, 0, 0])); return V.dot(V.sub(g.c, T.p), n) + Math.hypot(...g.axes.map((a) => V.dot(a, n))); }));
  const gw = GBR.plateGripWidth(D), c = T6([chestF + out, up, 0]);
  let q = B7.armGrip(p, 'r', V.add(c, V.scale(V.norm(Tx([0, 0, 1])), gw / 2)), { along: V.norm(Tx([0, 1, 0])), guess: { plane: 60, elev: 40, axial: 60, elbow: 120, pron: 0, flex: 0, dev: 0 }, cont: 0.01 });
  q = B7.armGrip(q, 'l', V.sub(c, V.scale(V.norm(Tx([0, 0, 1])), gw / 2)), { along: V.norm(Tx([0, 1, 0])), guess: { plane: 60, elev: 40, axial: 60, elbow: 120, pron: 0, flex: 0, dev: 0 }, cont: 0.01 });
  const arms = {}; for (const j of ['shoulder_r', 'elbow_r', 'wrist_r', 'shoulder_l', 'elbow_l', 'wrist_l']) arms[j] = clone(q.ch[j]);
  return { arms, err: q.__err || 0, prop: GBR.plateProp({ two: true, D, thick: 4 }), D };
}
const setArms = (p, arms) => { for (const j in arms) p.ch[j] = clone(arms[j]); return p; };
module.exports = Object.assign(module.exports, { meta, FREE, supineBall, ballProbe, plateHug, setArms });
// bosu (dome up) as a sphere surface for the gap / clear helpers: { c, r, rx, ry, prop, B }
function bosuS(opt = {}) { const B = GA.bosu(opt); return { c: B.centre, r: B.sphereR, rx: B.sphereR, ry: B.sphereR, prop: B.prop, B }; }
// arms overhead in line with the trunk (shoulder flexion `elev`), elbows nearly straight
function armsOverhead(p, { elev = 165, plane = 88, elbow = 6, pron = 0 } = {}) { for (const s of ['r', 'l']) { p.ch[`shoulder_${s}`] = { plane, elev, axial: 0 }; p.ch[`elbow_${s}`] = { flex: elbow }; p.ch[`wrist_${s}`] = { pron, flex: 0, dev: 0 }; } return p; }
module.exports = Object.assign(module.exports, { bosuS, armsOverhead });
/* ---------------- seated on a ball / dome, feet off the floor ---------------- */
// pelvis x pinned at px; root y solved so the buttocks rest on the surface. o: { pitch (+ = reclined), hip, knee, ankle,
// abd, l5, t12, t6, neck, prot }
function seatedOn(S, px, o) {
  let p = base(); p.root.pos = [px, 40, 0]; p.root.rot = { pitch: r1(o.pitch), yaw: 0, roll: 0 };
  spine(p, o); p.ch.sc_r = { protract: r1(o.prot || 0), elevate: r1(o.elev || 0) }; p.ch.sc_l = clone(p.ch.sc_r);
  for (const s of ['r', 'l']) { p.ch[`hip_${s}`] = { flex: r1(o.hip), abd: r1(o.abd ?? 5), rot: 0 }; p.ch[`knee_${s}`] = { flex: r1(o.knee) }; p.ch[`ankle_${s}`] = { dorsi: r1(o.ankle ?? -20) }; }
  return onSurface(p, S, { rest: ['buttock_r', 'buttock_l', 'pelvis'], px, paths: ['root.pos.1'], skip: FREE, sink: o.sink ?? 0.5, floor: false });
}
// ball centre in the T6 frame: from the shoulder midpoint, `reach` cm at angle a (deg from the spine's up axis toward
// the chest's front), lowered by `drop` along the spine
function chestPoint(W, a, reach, drop = 0) { const T = W.spine_t6, m = V.scale(V.add(W.shoulder_r.p, W.shoulder_l.p), 0.5), d = Q.rot(T.q, [Math.sin(a * R.DEG), Math.cos(a * R.DEG), 0]); return V.add(V.add(m, V.scale(d, reach)), Q.rot(T.q, [0, -drop, 0])); }
module.exports = Object.assign(module.exports, { seatedOn, chestPoint });
/* ---------------- prone over a stability ball ---------------- */
// ankle target for a contact whose world-locked foot orientation is fixed: the foot's lowest point lands at (x, 0.1, z)
function footOnFloor(st, c, s, x, z) {
  const p = clone(st); p.ik = { [c.id]: { target: [0, 30, z], weight: 1 } }; const W = L.fk(p, [c]);
  const off = V.sub(H.lowPoint(W, `foot_${s}`), W[`ankle_${s}`].p);
  return [r1(x - off[0]), r1(0.1 - off[1]), r1(z - off[2])];
}
// knees 'up': legs long on the balls of the feet (toes planted at feetX); 'down': kneeling behind the ball, toes tucked at
// feetX and the pelvis height solved once so the knees rest on the floor. The pelvis (root) stays put; pose(sp) solves
// the root pitch so the front of the trunk rests on the ball.
function proneBall({ D = 65, pos = [-20, 60, 0], knees = 'up', feetX = -110, half = 12, toePitch = null, rest = ['abdomen', 'pelvis', 'ribcage', 'chest', 'pecs_r', 'pecs_l'], pitch0 = -100 } = {}) {
  const ball = ballOf(D);
  const pitchF = toePitch ?? (knees === 'up' ? 40 : 78);
  const contacts = ['r', 'l'].map((s) => H.legC(s, { rot: H.footQ(pitchF, 0), pole: [0, -1, s === 'r' ? 0.15 : -0.15] }));
  const st = clone(L.POSES.standing().pose);
  const T = {}; for (const s of ['r', 'l']) T[s] = footOnFloor(st, contacts[s === 'r' ? 0 : 1], s, feetX, s === 'r' ? half : -half);
  const FT = { contacts, T, planted: ['leg_r', 'leg_l'] };
  let Y = pos[1];
  function raw(sp, y) {
    let p = base(); p.root.pos = [pos[0], y, 0]; p.root.rot = { pitch: sp.pitch ?? pitch0, yaw: 0, roll: r1(sp.roll || 0) };
    spine(p, sp); p.ch.sc_r = { protract: r1(sp.prot || 0), elevate: r1(sp.elev || 0) }; p.ch.sc_l = clone(p.ch.sc_r);
    for (const s of ['r', 'l']) { p.ch[`hip_${s}`] = { flex: knees === 'up' ? 10 : 60, abd: 4, rot: 0 }; p.ch[`knee_${s}`] = { flex: knees === 'up' ? 5 : 100 }; p.ch[`ankle_${s}`] = { dorsi: 0 }; }
    p = pitchOnto(p, ball, { from: sp.from ?? (knees === 'down' ? 30 : 0), to: -175, sink: sp.sink ?? 0.3 });
    return fitLegs(p, FT);
  }
  if (knees === 'down') { // pelvis height: knees just on the floor in the base pose
    let a = 38, b = 75; for (let i = 0; i < 30; i++) { const m = (a + b) / 2, W = L.fk(raw({}, m), contacts); if (Math.min(H.bottomOf(W, 'shank_r'), H.bottomOf(W, 'thigh_r')) > 0.3) b = m; else a = m; } Y = r1(b);
  }
  function pose(sp, { arms = null } = {}) { let p = raw(sp, Y); if (arms) p = arms(p, sp) || p; return p; }
  return { ball, FT, pose, contacts, planted: FT.planted, rest, Y };
}
module.exports = Object.assign(module.exports, { proneBall, footOnFloor });
/* ---------------- exercise ball back extension (prone over the ball) ---------------- */
// cfg: { knees: 'down' | 'up', arms: 'overhead' | 'head', twist: 0 (deg of trunk rotation at the top, alternating sides) }
// Loop: draped over the ball (spine rounded) -> extend until the trunk lines up with the legs -> squeeze -> lower.
function backExtension(meta, cfg = {}) {
  const knees = cfg.knees || 'down';
  const S = knees === 'down' ? proneBall({ D: 55, pos: [-40, 50, 0], knees: 'down', feetX: -100 }) : proneBall({ D: 55, pos: [-16, 64, 0], knees: 'up', feetX: -72.3 });
  const armsFn = cfg.arms === 'overhead' ? (p) => armsOverhead(p, { elev: 160, plane: 82, pron: 80 }) : (p) => B7.handsBehindHead(p);
  const DRAPE = { l5: 12, t12: 14, t6: 10, neck: 10, prot: 4 }, EXT = knees === 'down' ? { l5: -1, t12: -1, t6: 0, neck: -12, prot: 0 } : { l5: -14, t12: -10, t6: -6, neck: -14, prot: 0 };
  const poseAt = (f, rot = 0) => S.pose(Object.assign(B7.mix(DRAPE, EXT, f), { rot: rot * f, neckRot: rot * f * 0.4 }), { arms: armsFn });
  let poses, keyframes;
  if (!cfg.twist) ({ poses, keyframes } = G.rep((f) => poseAt(f), { rest: 0.6, top: 2.0, hold: 2.6, back: 4.4, end: 5.0 }));
  else {
    poses = { rest: poseAt(0) }; keyframes = [{ t: 0, pose: 'rest' }, { t: 0.5, pose: 'rest' }];
    const tw = cfg.twist; // + rot turns the chest to the athlete's left: right side first (negative)
    const side = (sg, t0, nm) => {
      sweep(poses, keyframes, (f) => poseAt(f, sg * tw), t0, t0 + 1.4, 5, { prefix: `u${nm}` });
      keyframes.push({ t: +(t0 + 1.8).toFixed(3), pose: `u${nm}5` });
      sweep(poses, keyframes, (f) => poseAt(1 - f, sg * tw), t0 + 1.8, t0 + 3.2, 5, { prefix: `d${nm}` });
      delete poses[`d${nm}5`]; keyframes[keyframes.length - 1].pose = 'rest'; keyframes.push({ t: +(t0 + 3.5).toFixed(3), pose: 'rest' });
    };
    side(-1, 0.5, 'r'); side(1, 4.0, 'l');
  }
  const ex = H.module_(meta, S.contacts, poses, keyframes);
  ex.props = [S.ball.prop];
  const P = probes();
  finish(ex, { planted: S.planted, probe: (W) => { ballProbe(P, S.ball, S.rest, /^(thigh|quad|neck|jaw|nose|eye|brow|ear|hair|head)/)(W); P.add('knee', Math.min(H.bottomOf(W, 'shank_r'), H.bottomOf(W, 'shank_l'))); },
    log: () => P.str() + ` Y ${S.Y} pitch ${poses.rest.root.rot.pitch}`, gates: () => [[P.o.backGap[1] > 1.2, 'trunk leaves the ball'], [P.o.bodyIn[0] < -1.5, 'body into the ball'], [knees === 'down' && P.o.knee[1] > 1.5, 'knees leave the floor']] });
  return ex;
}
module.exports = Object.assign(module.exports, { backExtension });
/* ---------------- standing medicine ball runs ---------------- */
// b7-16 ballRun with each arm continued from its own previous solution (asymmetric paths keep one branch per arm)
function ballRun2(S, smp, { width = 27, gR = null, cont = 0.04 } = {}) {
  let g = gR || { plane: 40, elev: 40, axial: 0, elbow: 95, pron: 0, flex: 0, dev: 0 }, gl = null;
  const out = B7.seq(smp, (o) => {
    const turn = o.turn ?? ((o.twist || 0) + (o.yaw || 0));
    const b = S.body(o), C = o.C || B7.swingC(b, o.ang, o.reach || 50, o.az ?? turn), side = Q.rot(Q.axis([0, 1, 0], turn), [0, 0, 1]);
    const a = B7.armsBall(b, C, width, { side, gR: g, gL: gl || g, cont }); g = B7.gOf(a, 'r'); gl = B7.gOf(a, 'l'); return a;
  });
  B7.wrapAll(out.poses); return out;
}
// keyed standing ball run (b7-16 standBody + ballRun): K { name: { x, y, hinge, spine, neck, twist, yaw, ang, reach, az } },
// plan [[from, to, t0, t1, n]]; returns the module with the ball, checked and written
function standBall(meta, K, first, hold, plan, end, { half = 18, toe = 8, BALL = 24, gR, measure = 'trunkFlexion', gates = () => [] } = {}) {
  const S = B7.standBody({ half, toe });
  const { poses, keyframes, err } = ballRun2(S, B7.samples(K, first, hold, plan, end), { width: BALL + 3, gR });
  const ex = H.module_(meta, S.contacts, poses, keyframes);
  const ball = G.medBall({ d: BALL }); ex.props = ex.props.concat([ball]);
  const bp = B7.ballProbe(ball, BALL);
  finish(ex, { measure, planted: S.planted, probe: bp.probe, log: () => `${bp.str()} armErr ${err.toFixed(2)} keys ${keyframes.length}`, gates: (rep) => [[bp.width[1] - bp.width[0] > 1.5, 'hands leave the ball'], [bp.low < -0.5, 'ball through the floor'], [bp.clr < -1.5, `ball into the body ${bp.clr.toFixed(1)}`], [err > 1.2, `arm solve misses ${err.toFixed(2)}`], ...gates(rep)] });
  return { ex, S, poses };
}
module.exports = Object.assign(module.exports, { standBall });
/* ---------------- ball passed between hands and feet (src/gear/b8-50-pass.js) ---------------- */
const smooth01 = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
function passBallAt(W, prop) {
  const P = prop.params, f = P.feet ?? 0.12, gR = EQ.gripPoint(W, 'r', 'handle').p, gL = EQ.gripPoint(W, 'l', 'handle').p, hc = V.scale(V.add(gR, gL), 0.5);
  const sh = (s) => V.lerp(W[`ankle_${s}`].p, W[`knee_${s}`].p, f), fR = sh('r'), fL = sh('l'), fc = V.scale(V.add(fR, fL), 0.5);
  const hand = V.len(V.sub(gR, gL)), foot = V.len(V.sub(fR, fL)), w = 1 - smooth01(1 - Math.abs(hand - (P.grip ?? 58)) / (P.band || 8));
  const r = prop.size[0] / 2;
  return { c: V.lerp(hc, fc, w), w, hand, foot, hc, fc, r, rx: r, ry: r };
}
module.exports = Object.assign(module.exports, { passBallAt });
