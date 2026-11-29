// Batch 8, package b8-45: shared helpers for the package's authors. Builds on the existing families without changing them.
//  - carry(meta, opt): a dumbbell carry on the walking gait of b4-power.js (as author-dumbbell-farmers-carry.js), with any
//    right-arm hold key (opt.arm) mirrored to the left, or a different left-arm hold (opt.armL, solved through the mirrored
//    pose) for offset carries.
//  - finish(ex, opt): verify-style scan (build/families/b7-15.js scan), measure window around the animated peak, write.
const L = require('../lib');
const { V, Q, r1, clone } = L;
const P = require('./b4-power');
const H = require('./hips');
const S15 = require('./b7-15');

// right arm curl hold: elbow by the side about 90 degrees, forearm level, palm up (thumb out), handle across the body
const CURL90 = (flex = 90, out = 6, fwd = 3) => ({
  w: (W) => { const e = V.add(W.shoulder_r.p, V.scale(V.norm([fwd, -L.UA, out]), L.UA)), a = (180 - flex) * Math.PI / 180; return V.add(e, [L.FA * Math.sin(a), -L.FA * Math.cos(a), 1.5]); },
  elbow: (W) => V.add(W.shoulder_r.p, V.scale(V.norm([fwd, -L.UA, out]), L.UA)), thumb: [0, 0, 1], elbowW: 1.5,
});

function carry(meta, { arm, armL = null, scL = null, step = 50, period = 0.72, knee = 7, sc = { protract: 0, elevate: -2 }, size = [32, 12, 12], label }) {
  const F = P.makeFamily({ toe: 6, half: 10 });
  const { keys: gk, travel } = P.gait(F, { step, period, knee, sc });
  const keysR = gk.map((k) => Object.assign({}, k, { arm })); keysR.splice(1, 0, { same: 'stand', t: 0.6 }); keysR.push({ same: 'end', t: +(keysR[keysR.length - 1].t + 0.8).toFixed(3) });
  const { poses, keyframes } = P.chain(F, keysR, { both: !armL });
  if (armL) {
    const keysL = gk.map((k) => Object.assign({}, k, { arm: armL }, scL ? { cfg: Object.assign({}, k.cfg, { sc: clone(scL) }) } : {})); keysL.splice(1, 0, { same: 'stand', t: 0.6 }); keysL.push({ same: 'end', t: +(keysL[keysL.length - 1].t + 0.8).toFixed(3) });
    const second = P.chain(F, keysL, { both: true });
    for (const n in poses) for (const j of ['sc_l', 'shoulder_l', 'elbow_l', 'wrist_l']) poses[n].ch[j] = clone(second.poses[n].ch[j]);
  }
  const D = keyframes[keyframes.length - 1].t;
  const ex = H.module_(meta, F.contacts, poses, keyframes);
  ex.timeline = Object.assign({}, ex.timeline, { duration: D });
  ex.props = [P.B.heldProp('r', 'handle', size), P.B.heldProp('l', 'handle', size)];
  const DSZ = { length: size[0], diameter: size[1] };
  const rep = P.B.sweep(ex, { held: ['r', 'l'].map((side) => ({ side, grip: 'handle', size: DSZ })) });
  const lr = F.report(ex), jump = P.jumps(ex);
  return { ex, F, poses, keyframes, D, travel, rep, lr, jump, label };
}
function finish(ex, { pad = 5, label, extra = {}, fails = [], measure = true } = {}) {
  const s0 = S15.scan(ex);
  if (measure && ex.checks.measure) { ex.checks.measure.min = Math.floor(s0.peak - pad); ex.checks.measure.max = Math.ceil(s0.peak + pad); }
  const f = L.write(ex);
  console.log(`${label || ex.exercise.name}: wrote ${f}\n  ${JSON.stringify(s0)}${Object.keys(extra).length ? `\n  ${JSON.stringify(extra)}` : ''}`);
  const bad = [...fails];
  if (s0.slide > 0.05) bad.push('planted contact slides'); if (s0.drift > 0.05) bad.push('still joint drifts'); if (s0.floor < -0.5) bad.push('below the floor');
  if (s0.legViol.length) bad.push('leg limits'); if (s0.viol.length) bad.push('joint limits');
  if (bad.length) { console.error(`FAIL ${ex.exercise.id}: ${bad.join(', ')}`); process.exitCode = 1; }
  return s0;
}
module.exports = { CURL90, carry, finish };

/* ---------------- balls: rest the body on a stability ball or bosu dome ---------------- */
const C = require('./b3-curls');
const DB = require('./dumbbell');
const { R, rig } = L;
// stability ball prop (src/gear/attach.js: centre on the floor, squashed by `sq`) and its sphere approximation
function ballProp(x, z = 0, d = 65, sq = 0.03, id = 'ball') { return { id, kind: 'stability_ball', center: [r1(x), 0, r1(z)], size: [d, d, d], params: { squash: sq } }; }
const ballSphere = (pr) => { const d = pr.size[0], sq = (pr.params && pr.params.squash) ?? 0.04, ry = (d / 2) * (1 - sq); return { c: [pr.center[0], ry, pr.center[2]], r: ry + 0.4 * (d / 2) * sq }; };
// bosu (dome up): the dome as a sphere cap (src/gear/attach.js geometry)
function bosuProp(x, z = 0, d = 63, h = 25, id = 'bosu') { return { id, kind: 'bosu', center: [r1(x), 0, r1(z)], size: [d, h, d] }; }
const bosuSphere = (pr) => { const D = pr.size[0], Ht = pr.size[1], a = D / 2 - 1, hh = Ht - 4, Rs = (a * a + hh * hh) / (2 * hh); return { c: [pr.center[0], Ht - Rs, pr.center[2]], r: Rs, top: Ht }; };
// smallest clearance (cm, < 0 = into the sphere) of the body shapes from a sphere; ids: only these base shape ids
function sphereClear(W, sph, { only = null, skip = null } = {}) {
  let best = { d: 1e9, id: null };
  for (const s of rig.shapes) {
    if (only && !only.test(s.id)) continue; if (skip && skip.test(s.id)) continue;
    const d = C.shapeDist(W, s, sph.c) - sph.r; if (d < best.d) best = { d: +d.toFixed(2), id: s.id };
  }
  return best;
}
// shift the root vertically so the listed shapes just rest on the sphere (clearance `gap`)
function restOn(pose, contacts, sph, only, gap = 0.2) {
  const p = clone(pose);
  let lo = -60, hi = 120;
  const base = p.root.pos[1];
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; p.root.pos[1] = base + m; if (sphereClear(L.fk(p, contacts), sph, { only }).d < gap) lo = m; else hi = m; }
  p.root.pos[1] = r1(base + hi + 0.05);
  return p;
}
// dumbbell clearance from a sphere (both plates and the handle)
function dbSphereClear(W, s, sph) { const d = DB.dumbbellAt(W, s, 'handle'); let best = 1e9; for (let k = 0; k <= 8; k++) { const p = V.add(d.ends[1], V.scale(V.sub(d.ends[0], d.ends[1]), k / 8)); best = Math.min(best, V.len(V.sub(p, sph.c)) - sph.r - d.r); } return +best.toFixed(2); }

/* ---------------- a curl (both arms) on any still body ---------------- */
// base: the body pose (arms are overwritten); BOT / TOP arm states as b3-curls setArm ({plane, elev, flex, pron, twist});
// keyframes and phase times as author-dumbbell-biceps-curl.js (phases setup, lift, top, lower, reset)
function curlOn(meta, { base, contacts = [], BOT, TOP, props = [], sides = ['r', 'l'], keepL = null }) {
  const at = (f) => { const m = C.mixArm(BOT, TOP, f); m.flex = BOT.flex + (TOP.flex - BOT.flex) * f; return m; };
  const SQZ = Object.assign({}, TOP, { flex: TOP.flex + 2, elev: TOP.elev + 1 });
  const states = { bottom: at(0), up50: at(0.5), top: at(1), squeeze: SQZ, down66: at(0.66), down33: at(0.33) };
  const poses = {};
  for (const [n, a] of Object.entries(states)) {
    const p = clone(base);
    for (const s of ['r', 'l']) { if (s === 'l' && keepL) continue; C.setArm(p, s, { plane: a.plane, elev: a.elev, axial: (a.twist || 0) - a.plane, flex: a.flex, pron: a.pron, wflex: a.wflex }); }
    poses[n] = p;
  }
  const ph = (id) => meta.timeline.phases.find((x) => x.id === id);
  const keyframes = [{ t: 0, pose: 'bottom' }, { t: ph('lift').start, pose: 'bottom' }, { t: +((ph('lift').start + ph('lift').end) / 2).toFixed(2), pose: 'up50' }, { t: ph('top').start, pose: 'top' }, { t: ph('top').end, pose: 'squeeze' },
    { t: +(ph('lower').start + (ph('lower').end - ph('lower').start) / 3).toFixed(2), pose: 'down66' }, { t: +(ph('lower').start + 2 * (ph('lower').end - ph('lower').start) / 3).toFixed(2), pose: 'down33' }, { t: ph('lower').end, pose: 'bottom' }, { t: meta.timeline.duration, pose: 'bottom' }];
  const ex = H.module_(meta, contacts, poses, keyframes);
  ex.props = [...props, ...C.dumbbells(sides)];
  ex.checks.plantedContacts = contacts.map((c) => c.id);
  const rep = C.loopCheck(ex, { sides });
  const Wb = L.fk(poses.bottom, contacts), Wt = L.fk(poses.squeeze, contacts);
  C.fillCurlKin(ex, Wb, Wt, poses.bottom, poses.squeeze, 'r');
  return { ex, poses, rep, Wb, Wt };
}
// loop-wide clearances of the body (only / skip regex) and the dumbbells from a sphere
function sphereLoop(ex, sph, { only = null, skip = null, sides = [] } = {}) {
  const tl = R.buildTimeline(ex), out = { body: { d: 1e9 }, db: 1e9 };
  for (let i = 0; i <= 200; i++) { const t = (i / 200) * ex.timeline.duration, W = R.evalPose(rig, tl.pose(t), ex.contacts); const b = sphereClear(W, sph, { only, skip }); if (b.d < out.body.d) out.body = Object.assign(b, { t: +t.toFixed(2) }); for (const s of sides) out.db = Math.min(out.db, dbSphereClear(W, s, sph)); }
  return out;
}
Object.assign(module.exports, { ballProp, ballSphere, bosuProp, bosuSphere, sphereClear, restOn, dbSphereClear, curlOn, sphereLoop });

/* ---------------- supine bridge on a stability ball (upper back on the ball, hips up, feet planted) ---------------- */
// d: ball diameter; pitch: root pitch (90 = trunk level, < 90 = shoulders a little higher than the hips); knee: planted
// knee angle; raise: 'r' lifts the right leg straight in line with the trunk (one-leg variants; only the left foot planted).
// Returns { base, contacts, ball, sph, foot }.
function ballBridge({ d = 55, pitch = 82, knee = 88, footZ = 17, raise = null, neck = 14, head = 10, t6At = -3 } = {}) {
  const CH = require('./b3-chest');
  const sup = L.POSES.supine({ kneeFlex: 90 });
  let p = clone(sup.pose);
  p.root.rot = { pitch }; p.root.pos = [0, 80, 0];
  Object.assign(p.ch, { spine_l5: { rot: 0, flex: -4, latFlex: 0 }, spine_t12: { rot: 0, flex: 0, latFlex: 0 }, spine_t6: { rot: 0, flex: 2, latFlex: 0 }, neck_c7: { rot: 0, flex: neck }, head_c1: { rot: 0, flex: head },
    sc_r: { protract: -4, elevate: -2 }, sc_l: { protract: -4, elevate: -2 }, hip_r: { flex: 10, abd: 6, rot: 0 }, hip_l: { flex: 10, abd: 6, rot: 0 } });
  // the ball sits under the shoulder blades (t6 level)
  const W0 = L.fk(p); const ball = ballProp(r1(W0.spine_t6.p[0] + t6At), 0, d, 0.03), sph = ballSphere(ball);
  p = restOn(p, [], sph, /^(chest|traps_[rl]|ribcage)$/, 0.2);
  let contacts = CH.footContacts(8);
  if (raise) contacts = contacts.filter((c) => c.id !== `leg_${raise}`);
  const plant = contacts.map((c) => c.id.slice(-1));
  const c0 = CH.footContacts(8)[0];
  const fx = CH.footXForKnee(p, [c0], footZ, knee);
  p.ik = {};
  for (const s of plant) { const tg = [fx, L.ANKLE_H, s === 'r' ? footZ : -footZ]; p.ik[`leg_${s}`] = { target: tg, weight: 1 }; p = H.fitLeg(p, s, contacts.find((c) => c.id === `leg_${s}`), tg, { abd: 10, rot: 0 }); }
  if (raise) { const W = L.fk(p, contacts), tr = V.norm(V.sub(W.pelvis.p, W.neck_c7.p)); p.ch[`hip_${raise}`] = { flex: 2, abd: 3, rot: 0 }; p.ch[`knee_${raise}`] = { flex: 3 }; p.ch[`ankle_${raise}`] = { dorsi: -20 }; }
  return { base: p, contacts, ball, sph, foot: [fx, L.ANKLE_H, footZ] };
}
Object.assign(module.exports, { ballBridge });

/* ---------------- wall squat with a stability ball between the lower back and the wall ---------------- */
// The squat family (squat.js) with the pelvis moving straight down (no pitch), as author-dumbbell-goblet-wall-sit.js; a
// rolling stability ball (src/gear/g3attach-balls.js held item) rides the pelvis frame, its centre level with the lower
// back and one radius behind the rearmost back point; the wall is one radius behind the ball centre. hold: 'sides'
// (a dumbbell in each hand hanging at the sides) or 'sumo' (one dumbbell upright between the legs, top plate in both palms).
function ballWallSquat(meta, { stance = 15, toe = 10, kneeBottom = 92, d = 65, hold = 'sides', ballY = 102, label }) {
  const SQ = require('./squat'), B3 = require('./b3-legs'), K = require('./b4-squats2'), S19 = require('./b7-19-squat');
  const THIGH = V.len(rig.byId.knee_r.offset);
  let armErr = 0;
  const armsFn = hold === 'sumo' ? (p) => { const q = K.sumoArms(p); armErr = Math.max(armErr, q.__err.wrist); delete q.__err; return q; } : (p) => { const q = B3.armsHang(p, { out: 13, fwd: 1 }); delete q.__armCost; return q; };
  const ph = (id) => meta.timeline.phases.find((x) => x.id === id);
  const t = { s: ph('setup').end, b: ph('lower').end, p: ph('bottom').end, r: ph('rise').end, D: meta.timeline.duration };
  const { ex: ex0, report: rr, contacts, poses } = SQ.author({
    stance, toe, footX: r1(THIGH + 1), rootX: 0, kneeTop: 30, kneeBottom, pitchTop: 0, pitchBottom: 0, backBottom: 0, kneeOut: 0.5,
    spine: { l5: 0, t12: 0, t6: 0 }, armsFn, lead: 1.0, settle: 0.25,
    depths: { stand: 0, s33: 0.33, s66: 0.66, bottom: 1, up66: 0.66, up33: 0.33 },
    keyframes: [{ t: 0, pose: 'stand' }, { t: t.s, pose: 'stand' }, { t: +(t.s + (t.b - t.s) / 3).toFixed(2), pose: 's33' }, { t: +(t.s + 2 * (t.b - t.s) / 3).toFixed(2), pose: 's66' }, { t: t.b, pose: 'bottom' },
      { t: +((t.b + t.p) / 2).toFixed(2), pose: 'bottomSettle' }, { t: t.p, pose: 'bottom' }, { t: +(t.p + (t.r - t.p) / 3).toFixed(2), pose: 'up66' }, { t: +(t.p + 2 * (t.r - t.p) / 3).toFixed(2), pose: 'up33' }, { t: t.r, pose: 'stand' }, { t: t.D, pose: 'stand' }],
  }, meta);
  const ids = ['buttock_r', 'buttock_l', 'pelvis', 'abdomen', 'ribcage'];
  const Wt = L.fk(poses.stand, contacts), Wb = L.fk(poses.bottom, contacts);
  const back = Math.min(S19.rearX(Wt, ids), S19.rearX(Wb, ids));
  const Rb = d / 2, sq = 0.03;
  let cx = r1(back - Rb * (1 + sq / 2) + 0.3);
  // move the ball forward until it touches the back (the rearmost point may be the buttocks, below the ball centre)
  for (let it = 0; it < 3; it++) { const g = Math.min(...[Wt, Wb].map((W) => sphereClear(W, { c: [cx, ballY + (W === Wb ? Wb.pelvis.p[1] - Wt.pelvis.p[1] : 0), 0], r: Rb }, { skip: /^(hand|thumb|forearm|upperarm|deltoid|biceps)_/ }).d)); cx = r1(cx + g - 0.3); }
  const offset = V.sub([cx, ballY, 0], Wt.pelvis.p).map(r1);
  const ballPr = { id: 'ball', kind: 'stability_ball', size: [d, d, d], attach: { joint: 'pelvis', offset }, params: { squash: sq } };
  const wallX = r1(cx - Rb * (1 + sq / 2));
  const props = [{ id: 'wall', kind: 'wall', center: [r1(wallX - 5), 0, 0], size: [10, 180, 160] }, ballPr,
    ...(hold === 'sumo' ? [B3.heldProp('r', 'end', K.SUMO_OFFSET)] : [B3.heldProp('r'), B3.heldProp('l')])];
  const ex = H.module_(meta, contacts, poses, ex0.keyframes);
  ex.props = props;
  // checks: ball centre path (straight down, stays on the wall), body vs the ball, dumbbells
  const tl = R.buildTimeline(ex); let ballBody = { d: 1e9 }, wallGap = [1e9, -1e9], low = 1e9;
  for (let i = 0; i <= 200; i++) { const W = R.evalPose(rig, tl.pose((i / 200) * t.D), contacts), c = V.add(W.pelvis.p, Q.rot(W.pelvis.q, offset)), sph = { c, r: Rb };
    const b = sphereClear(W, sph, { skip: /^(hand|thumb|forearm)_/ }); if (b.d < ballBody.d) ballBody = b; wallGap = [Math.min(wallGap[0], c[0] - Rb - wallX), Math.max(wallGap[1], c[0] - Rb - wallX)]; low = Math.min(low, c[1] - Rb * (1 - sq)); }
  const db = hold === 'sumo' ? K.scan(ex, { holds: [{ side: 'r', grip: 'end', offset: K.SUMO_OFFSET }], planted: ['leg_r', 'leg_l'], skip: (s, id) => /^(hand|thumb|forearm)_l$/.test(id) }) : C.loopCheck(ex, {});
  return { ex, rr, poses, contacts, Wt, Wb, ball: { offset, cx, wallX, ballBody, wallGap: wallGap.map(r1), low: r1(low) }, db, armErr, THIGH };
}
Object.assign(module.exports, { ballWallSquat });
