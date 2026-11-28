// Batch 7, package b7-07: shared builder for the band arm modules (presses, flyes, hits, rows, external rotations).
// Builds on build/families/b6-10.js (armPath idea, repKeys, bandCheck, rack helpers), b3-shoulders.js (solveArm),
// b4-shoulders2.js (combine, leftOnHip) and b5-bandpush.js (staggered stance, band props), without changing them.
//  - keysFor: the right arm solved onto a wrist path (per fraction f of the rep) on a body pose that may change with f
//    (bodyAt(f)), the left arm mirrored ('mirror') or left as in the body pose ('right').
//  - altKeys: alternating arms (right out and back, then left out and back) for the alternating timeline of
//    build/families/b7-07-meta.js (phases setup, liftR, lowerR, liftL, lowerL).
//  - build: module, props, band scan, measure range from the computed peak, kinematics rows, write.
const L = require('../lib');
const { V, R, r1, clone } = L;
const H = require('./hips');
const F = require('./b3-shoulders');
const G = require('./b6-10');
const S2 = require('./b4-shoulders2');
const B5 = require('./b5-bandpush');
const BC = require('./b5-bandcore');

// right arm per f: spec(f) -> { sc?, at(S, f, W) -> solveArm target }
function keysFor(bodyAt, contacts, spec, FS, { mirror = true } = {}) {
  const keys = [], err = [];
  let g = null;
  for (const f of FS) {
    const p = clone(bodyAt(f)), k = spec(f);
    if (k.sc) { p.ch.sc_r = clone(k.sc); if (mirror) p.ch.sc_l = clone(k.sc); }
    const W = L.fk(p, contacts), t = k.at(W.shoulder_r.p, f, W);
    const q = F.solveArm(p, Object.assign({ wPalm: 3 }, t, { guess: g || t.guess }));
    err.push(q.__err.wrist); g = F.armGuess(q);
    if (mirror) F.mirrorArm(q); else delete q.__err;
    keys.push(q);
  }
  return { keys, err };
}

// alternating arms: right goes through keys while the left stays at keys[0] (mirrored), then the left
function altKeys(meta, keys, FS) {
  const ph = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, p])), D = meta.timeline.duration, N = keys.length - 1;
  const poses = { rest: S2.combine(keys[0], keys[0], keys[0]) };
  keys.forEach((k, i) => { if (i) { poses[`r${i}`] = S2.combine(keys[0], k, keys[0]); poses[`l${i}`] = S2.combine(keys[0], keys[0], k); } });
  const name = (s, i) => (i ? `${s}${i}` : 'rest');
  const kf = [{ t: 0, pose: 'rest' }];
  for (const s of ['r', 'l']) {
    const up = ph[s === 'r' ? 'liftR' : 'liftL'], dn = ph[s === 'r' ? 'lowerR' : 'lowerL'];
    kf.push({ t: up.start, pose: 'rest' });
    FS.forEach((f, i) => { if (i) kf.push({ t: +(up.start + (up.end - up.start) * G.inv(f)).toFixed(3), pose: name(s, i) }); });
    for (let i = N - 1; i >= 0; i--) kf.push({ t: +(dn.start + (dn.end - dn.start) * G.inv(1 - FS[i])).toFixed(3), pose: name(s, i) });
  }
  if (kf[kf.length - 1].t < D) kf.push({ t: D, pose: 'rest' });
  const out = []; for (const k of kf) { if (out.length && Math.abs(out[out.length - 1].t - k.t) < 1e-6) { out[out.length - 1] = k; continue; } out.push(k); }
  return { poses, keyframes: out };
}

// peak of the module's measure over the loop, and a +-margin range around it
function measureRange(ex, margin = 6) {
  const name = ex.checks.measure.name, fn = BC.MEASURE[name] || ((W) => V.len(V.sub(W.pelvis.p, W.pelvis.p)));
  const tl = R.buildTimeline(ex); let peak = -1e9;
  for (let i = 0; i <= 400; i++) { const pz = tl.pose((i / 400) * ex.timeline.duration), W = R.evalPose(L.rig, pz, ex.contacts); peak = Math.max(peak, fn(W, pz)); }
  ex.checks.measure = { name, min: Math.floor(peak - margin), max: Math.ceil(peak + margin) };
  return +peak.toFixed(1);
}

// opt: { base: {pose, contacts} | bodyAt(f) with contacts, FS, spec, mode: 'mirror' | 'right' | 'alt', props(ctx) -> [],
//        planted, minLine, skip (band scan skip regexp), rows(set, ctx), extraCheck(ex, ctx) }
function build(meta, opt) {
  const id = meta.exercise.id, contacts = opt.contacts || opt.base.contacts;
  const bodyAt = opt.bodyAt || (() => opt.base.pose);
  const FS = opt.FS || [0, 0.2, 0.4, 0.6, 0.8, 1];
  const { keys, err } = keysFor(bodyAt, contacts, opt.spec, FS, { mirror: opt.mode === 'mirror' });
  const { poses, keyframes } = opt.mode === 'alt' ? altKeys(meta, keys, FS) : G.repKeys(meta, keys, FS);
  const ex = H.module_(meta, contacts, poses, keyframes);
  const W0 = L.fk(keys[0], contacts), WN = L.fk(keys[keys.length - 1], contacts);
  const ctx = { keys, poses, W0, WN, S0: W0.shoulder_r.p, contacts, ex };
  ex.props = opt.props(ctx);
  const planted = opt.planted || (meta.checks.plantedContacts || ['leg_r', 'leg_l']);
  const rep = G.bandCheck(id, ex, { planted, minLine: opt.minLine ?? 0.5, skip: opt.skip, maxJump: opt.maxJump ?? 4 });
  ctx.rep = rep;
  if (opt.extraCheck) opt.extraCheck(ex, ctx);
  const peak = measureRange(ex);
  const set = G.setter(ex);
  if (opt.rows) opt.rows(set, ctx);
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  wrist err ${JSON.stringify(err)} peak ${peak}\n  ${JSON.stringify(rep)}`);
  return { ex, ctx };
}

// staggered stance with the LEFT foot forward (the right foot back)
function staggeredLeft({ front = 22, back = 24, stance = 13, knee = 10 } = {}) {
  return B5.staggered({ front: -back, back: -front, stance, knee });
}
// standing body with the left hand on the hip
const withLeftOnHip = (st) => ({ pose: S2.leftOnHip(st.pose), contacts: st.contacts });
// apply trunk rotation (deg, + = turn right) through the spine, mostly thoracic; neck counter-turns to keep the gaze
function turnTrunk(pose, deg, { split = { spine_l5: 0.12, spine_t12: 0.44, spine_t6: 0.44 }, neck = 0.6 } = {}) {
  const p = clone(pose);
  for (const j of Object.keys(split)) p.ch[j] = Object.assign({ rot: 0, flex: 0, latFlex: 0 }, p.ch[j], { rot: r1(deg * split[j]) });
  p.ch.neck_c7 = Object.assign({ rot: 0, flex: 0 }, p.ch.neck_c7, { rot: r1(-deg * neck * 0.5) });
  p.ch.head_c1 = Object.assign({ rot: 0, flex: 0 }, p.ch.head_c1, { rot: r1(-deg * neck * 0.5) });
  return p;
}
const d0 = G.d0;
const elbowAng = G.elbowAng;

module.exports = { keysFor, altKeys, measureRange, build, staggeredLeft, withLeftOnHip, turnTrunk, d0, elbowAng };

// 90/90 external rotation: upper arm still at (plane, elev) (plane from the frontal plane, + forward), elbow bent 90
// degrees; the forearm turns from pointing forward (phi0) to pointing up (phi1) about the upper arm; palm down -> forward.
function er90Spec({ plane = 10, elev = 88, phi = [0, 90] } = {}) {
  return (f) => ({
    at: (S) => {
      const P = plane * R.DEG, e = elev * R.DEG, u = [Math.sin(e) * Math.sin(P), -Math.cos(e), Math.sin(e) * Math.cos(P)];
      const E = V.add(S, V.scale(u, L.UA - 0.05));
      const fwd = V.norm(V.sub([1, 0, 0], V.scale(u, u[0]))), up = V.norm(V.sub(V.sub([0, 1, 0], V.scale(u, u[1])), V.scale(fwd, V.dot([0, 1, 0], fwd))));
      const a = (phi[0] + (phi[1] - phi[0]) * f) * R.DEG, d = V.add(V.scale(fwd, Math.cos(a)), V.scale(up, Math.sin(a)));
      return { wrist: V.add(E, V.scale(d, L.FA - 0.3)), elbow: E, wElbow: 5, palm: V.norm(V.cross(d, u)), wPalm: 3, guess: { plane, elev, axial: -80 + 90 * f, flex: 90, pron: 80 } };
    },
  });
}
// elbow travel over the keys (cm)
function elbowTravel(keys, contacts) { const E0 = L.fk(keys[0], contacts).elbow_r.p; let mv = 0; for (const k of keys) mv = Math.max(mv, V.len(V.sub(L.fk(k, contacts).elbow_r.p, E0))); return +mv.toFixed(2); }
const forearmUp = (W) => { const v = V.sub(W.wrist_r.p, W.elbow_r.p); return Math.round(Math.atan2(v[1], Math.hypot(v[0], v[2])) / R.DEG); };
module.exports = Object.assign(module.exports, { er90Spec, elbowTravel, forearmUp });

/* ---------------- cable chops and rotations (from author-band-twist-down-up.js) ---------------- */
// Standing side-on to a cable pulley on the right (authored right), feet a little wider than the hips (lunge family
// planted feet). Both hands on one D-handle (attach wrist_r with wrist_l). Per fraction f of the move: pelvis yaw over the
// planted feet, spine rotation (mostly thoracic), root pitch (forward lean / hinge) and knee bend are interpolated; the
// hands sit ARM cm from the mid-shoulder point along a direction interpolated in the upper-trunk frame from pointing at
// the pulley (start) to LOC1 (end). opt: { K: { yaw, rot, knee, pitch } (pairs, start / end), anchor, arm: [a0, a1], end:
// { elev, side } (deg up from the trunk's forward axis, cm toward the right at ARM), FR, wideFeet }
function chopModule(meta, opt) {
  const { makeFamily } = require('./lunge');
  const C = require('./eq-cable'), EQ = require('./equip'), Qm = L.Q;
  const FAM = makeFamily({ toe: 8, half: opt.half ?? 17 });
  const feet = { r: { c: 'flat', x: 0 }, l: { c: 'flat', x: 0 } };
  const K = opt.K, SPLIT = { spine_l5: 0.12, spine_t12: 0.44, spine_t6: 0.44 }, GZ = 2.4, ARM = opt.arm;
  const lerp = (a, f) => a[0] + (a[1] - a[0]) * f;
  const body = (f) => {
    const sp = FAM.rootY({ root: [0, 88, 0], pitch: lerp(K.pitch, f), rot: { yaw: lerp(K.yaw, f) }, spine: { l5: 0, t12: 0, t6: 0 }, feet }, lerp(K.knee, f));
    const p = FAM.pose(sp), th = lerp(K.rot, f);
    for (const j of Object.keys(SPLIT)) p.ch[j] = Object.assign({}, p.ch[j], { rot: r1(th * SPLIT[j]) });
    if (K.flex) { const fl = lerp(K.flex, f); p.ch.spine_t12.flex = r1((p.ch.spine_t12.flex || 0) + fl * 0.5); p.ch.spine_t6.flex = r1((p.ch.spine_t6.flex || 0) + fl * 0.5); }
    p.ch.neck_c7 = Object.assign({}, p.ch.neck_c7, { rot: r1(-th * 0.15) });
    p.ch.head_c1 = Object.assign({}, p.ch.head_c1, { rot: r1(-th * 0.2), flex: r1((p.ch.head_c1.flex || 0) + (opt.headFlex ? lerp(opt.headFlex, f) : 0)) });
    p.ch.sc_r = { protract: 6, elevate: r1((opt.elevSc || 0) * f) }; p.ch.sc_l = clone(p.ch.sc_r);
    return p;
  };
  const A = opt.anchor, midOf = (W) => V.scale(V.add(W.shoulder_r.p, W.shoulder_l.p), 0.5);
  const W0b = FAM.fk(body(0)), LOC0 = Qm.rot(Qm.conj(W0b.spine_t6.q), V.norm(V.sub(A, midOf(W0b))));
  const e1 = opt.end.elev * R.DEG, LOC1 = V.norm([Math.cos(e1), Math.sin(e1), opt.end.side / ARM[1]]);
  const spec = (f) => (W, mirrored) => {
    const fr = W.spine_t6.q, u = V.norm(V.lerp(LOC0, LOC1, f)), loc = mirrored ? [u[0], u[1], -u[2]] : u;
    const dirW = Qm.rot(fr, loc), up = Qm.rot(fr, [0, 1, 0]), ax = V.norm(V.sub(up, V.scale(dirW, V.dot(up, dirW))));
    return { grip: V.add(V.add(midOf(W), V.scale(dirW, ARM[0] + (ARM[1] - ARM[0]) * f)), Qm.rot(fr, [0, 0, GZ])), axis: ax, palm: Qm.rot(fr, [0, 0, -1]), wPalm: 1.5,
      guess: { plane: 80, elev: 90 + Math.asin(Math.max(-1, Math.min(1, u[1]))) * 180 / Math.PI, axial: 10, pron: 30, flex: opt.flexGuess ?? 10 } };
  };
  const FR = opt.FR || [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 1], poses = {}, err = {};
  FR.forEach((f, i) => {
    let p = body(f);
    p = BC.armSide(p, FAM.contacts, 'r', spec(f)); const e = p.__err;
    p = BC.armSide(p, FAM.contacts, 'l', spec(f)); err[`k${i}`] = [e.grip, p.__err.grip]; delete p.__err;
    poses[`k${i}`] = p;
  });
  const N = FR.length - 1; poses.end = clone(poses[`k${N}`]);
  const ph = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, p])), D = meta.timeline.duration, ks = FR.map((_, i) => `k${i}`);
  const at = (p, names, fr) => names.map((n, i) => ({ t: +(p.start + (p.end - p.start) * fr[i]).toFixed(3), pose: n }));
  const keyframes = [{ t: 0, pose: 'k0' }, ...at(ph.lift, ks, FR.map(G.inv)), { t: ph.hold.end, pose: 'end' }, ...at(ph.lower, ks.slice().reverse(), FR.map((f) => G.inv(f))).slice(1), { t: D, pose: 'k0' }];
  const ex = H.module_(meta, FAM.contacts, poses, keyframes);
  ex.props = [EQ.cableTower(A, { offset: opt.towerOffset || [0, 14] }), { id: 'handle', kind: 'cable', attachment: 'handle', anchor: A.slice(), attach: { joint: 'wrist_r', with: 'wrist_l' } }];
  const rep = C.scan(ex, { line: (W) => [A, EQ.attachPoint(W, { two: true })] });
  C.gate(meta.exercise.id, rep, { minLine: opt.minLine ?? 0.5 });
  const br = BC.scan(ex, { measure: BC.MEASURE[meta.checks.measure.name] });
  BC.gate(meta.exercise.id, br, {});
  ex.checks.measure = { name: meta.checks.measure.name, min: Math.floor(br.peak - 6), max: Math.ceil(br.peak + 6) };
  const W0 = FAM.fk(poses.k0), WN = FAM.fk(poses.end), set = G.setter(ex), rot = (c) => c.spine_l5.rot + c.spine_t12.rot + c.spine_t6.rot;
  const ctx = { W0, WN, rep, br, K, poses, rotS: rot(poses.k0.ch), rotE: rot(poses.end.ch), g0: EQ.barAt(W0).c, gN: EQ.barAt(WN).c };
  set('Trunk rotation', 'setup', `Turned ${d0(K.yaw[0] + ctx.rotS)} toward the pulley (pelvis ${d0(K.yaw[0])}, spine ${d0(ctx.rotS)})`);
  set('Trunk rotation', 'peak', `Turned ${d0(-(K.yaw[1] + ctx.rotE))} away (pelvis ${d0(-K.yaw[1])}, spine ${d0(-ctx.rotE)})`);
  set('Knee flexion', 'setup', d0(H.kneeOf(W0, 'r'))); set('Knee flexion', 'peak', d0(H.kneeOf(WN, 'r')));
  set('Elbow flexion', 'setup', d0(C.elbowAng(W0))); set('Elbow flexion', 'peak', d0(C.elbowAng(WN)));
  if (opt.rows) opt.rows(set, ctx);
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  grip err ${JSON.stringify(err)}\n  ${JSON.stringify(rep)}\n  ${JSON.stringify(br)}`);
  return { ex, ctx };
}
module.exports = Object.assign(module.exports, { chopModule });
