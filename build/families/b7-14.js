// Batch 7 package b7-14 (mostly dumbbell shoulder work): small helpers shared by the b7-14 authors. Builds on
// b3-shoulders.js (solveArm, elbowFor, standing / hinge / seated bases, mirrorArm), b4-shoulders3.js (held-dumbbell
// scans, half kneeling), b6-06.js (fail, limits, easeTimes, twoHands, sideLie) without changing them.
//   - dirOf(plane, elev): right-arm direction (ISB style: plane 0 = out to the side (+Z), 90 = forward (+X); elev 0 = down)
//   - armKey(pose, key, guess, contacts): right arm solved onto a key given either as a straight-ish arm direction
//     (dir + flex), as upper-arm / forearm directions (ua + fa), or as a wrist point (wrist + hint); the hand is turned by
//     a thumb or palm direction (world). chain() solves a list of keys along one branch and mirrors for bilateral moves.
//   - raiseFrames(meta, n): keyframes k0..kn for the five-phase raise timeline (setup / raise / top / lower / reset)
//   - seqFrames(list): keyframes from a list of [phaseId, poseNames] (poses spread over the phase with an ease)
//   - fitMeasure(ex): sets checks.measure to the animation's own peak +- a margin (same measure code as test/verify.mjs)
//   - finish(): whole-loop held-dumbbell scan (K.scanHeld), optional box clearances, joint limits, and the failure gate
const L = require('../lib');
const { R, V, Q, rig, r1, clone } = L;
const H = require('./hips');
const F = require('./b3-shoulders');
const K = require('./b4-shoulders3');
const G = require('./b6-06');
const DBF = require('./dumbbell');

const D2R = Math.PI / 180;
const dirOf = (plane, elev) => { const e = elev * D2R, p = plane * D2R; return [Math.sin(e) * Math.sin(p), -Math.cos(e), Math.sin(e) * Math.cos(p)]; };
const perp = (v, a) => { const n = V.norm(a); return V.norm(V.sub(v, V.scale(n, V.dot(v, n)))); };
function slerp(a, b, f) {
  const u = V.norm(a), w = V.norm(b), d = Math.max(-1, Math.min(1, V.dot(u, w))), th = Math.acos(d);
  if (th < 1e-4) return u;
  if (Math.PI - th < 1e-3) { const ax = perp(Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u); return V.norm(V.add(V.scale(u, Math.cos(Math.PI * f)), V.scale(ax, Math.sin(Math.PI * f)))); }
  return V.norm(V.add(V.scale(u, Math.sin((1 - f) * th) / Math.sin(th)), V.scale(w, Math.sin(f * th) / Math.sin(th))));
}
const ease = G.ease;

// key: { sc, nom: {plane, elev, axial, flex, pron} (FK targets) } | { sc, dir, flex, hint } | { sc, ua, fa } | { sc, wrist: (S) => point, hint }; plus thumb or palm (world), wHand
function armKey(pose, k, guess, contacts) {
  const p = clone(pose);
  if (k.sc) p.ch.sc_r = clone(k.sc);
  if (k.spine) for (const j in k.spine) p.ch[j] = clone(k.spine[j]);
  const S = L.fk(p, contacts).shoulder_r.p;
  let wrist, elbow, fore;
  if (k.nom) { const n = clone(p), c = k.nom; n.ch.shoulder_r = { plane: c.plane, elev: c.elev, axial: c.axial }; n.ch.elbow_r = { flex: c.flex }; n.ch.wrist_r = { pron: c.pron ?? 90, flex: 0, dev: 0 }; const Wn = L.fk(n, contacts); elbow = Wn.elbow_r.p; wrist = Wn.wrist_r.p; fore = V.norm(V.sub(wrist, elbow)); }
  else if (k.ua) { const ua = V.norm(k.ua), fa = V.norm(k.fa); elbow = V.add(S, V.scale(ua, L.UA)); wrist = V.add(elbow, V.scale(fa, L.FA)); fore = fa; }
  else {
    if (k.wrist) wrist = k.wrist(S);
    else wrist = V.add(S, V.scale(V.norm(k.dir), L.reach(k.flex ?? 10)));
    const d = V.norm(V.sub(wrist, S));
    const hint = k.hint || (k.thumb ? V.cross(d, k.thumb) : [0, 0, 1]);
    elbow = F.elbowFor(S, wrist, hint); fore = V.norm(V.sub(wrist, elbow));
  }
  const spec = { wrist, elbow: k.wElbow === 0 ? undefined : elbow, wElbow: k.wElbow ?? 1, guess, wristFlex: k.wristFlex || 0 };
  if (k.thumb) { spec.thumb = perp(k.thumb, fore); spec.wThumb = k.wHand ?? 5; }
  if (k.palm) { spec.palm = perp(k.palm, fore); spec.wPalm = k.wHand ?? 4; }
  return F.solveArm(p, spec);
}
// Solve keys in order along one branch (guess threaded). mirror: copy the right arm to the left.
function chain(base, contacts, keys, { mirror = true, guess = null } = {}) {
  const poses = {}, err = {};
  let g = guess || { plane: 30, elev: 30, axial: 0, flex: 15, pron: 90 };
  for (const k of keys) {
    const b = k.base || base;
    const q = armKey(b, k, k.guess || g, contacts);
    err[k.name] = q.__err; g = F.armGuess(q);
    poses[k.name] = mirror ? F.mirrorArm(q) : G.strip(q);
  }
  return { poses, err };
}
const fsOf = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);

// Five-phase raise timeline: k0 held in setup, k1..kn over the raise, `hold` (or kn) through the top, kn-1..k0 over the lower
function raiseFrames(meta, n, { hold = null } = {}) {
  const P = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, p])), D = meta.timeline.duration;
  const r = P.raise, t = P.top, l = P.lower, top = `k${n}`;
  const up = G.easeTimes(fsOf(n).slice(1), r.start, r.end), dn = G.easeTimes(fsOf(n).slice(1), l.start, l.end);
  const kf = [{ t: 0, pose: 'k0' }, { t: r.start, pose: 'k0' }, ...up.map((tt, i) => ({ t: tt, pose: `k${i + 1}` }))];
  if (hold) kf.push({ t: +((t.start + t.end) / 2).toFixed(3), pose: hold });
  kf.push({ t: l.start, pose: top }, ...dn.map((tt, i) => ({ t: tt, pose: `k${n - 1 - i}` })));
  if (D > l.end + 1e-6) kf.push({ t: D, pose: 'k0' });
  return kf;
}
// Keyframes from [[phaseId, [poseNames...]], ...]: each phase's poses are spread over it (eased); a name list may be empty
// (hold). The first pose is put at t = 0, and the loop ends on the first pose.
function seqFrames(meta, seq, first) {
  const P = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, p])), D = meta.timeline.duration;
  const kf = [{ t: 0, pose: first }];
  let last = first;
  for (const [id, names] of seq) {
    const ph = P[id]; if (!ph) throw new Error(`no phase ${id}`);
    if (!names.length) { kf.push({ t: ph.end, pose: last }); continue; }
    const ts = G.easeTimes(names.map((_, i) => (i + 1) / names.length), ph.start, ph.end);
    names.forEach((nm, i) => kf.push({ t: ts[i], pose: nm }));
    last = names[names.length - 1];
  }
  if (kf[kf.length - 1].t < D - 1e-6) kf.push({ t: D, pose: first });
  return kf.filter((k, i, a) => i === 0 || k.t > a[i - 1].t + 1e-4);
}

// Peak of the module's measure (test/verify.mjs code) over the loop
function measurePeak(ex) {
  const ck = ex.checks || {}, m = ck.measure && ck.measure.name; if (!m) return null;
  const tl = R.buildTimeline(ex); let peak = -1e9; const W0 = R.evalPose(rig, tl.pose(0), ex.contacts);
  for (let i = 0; i <= 400; i++) {
    const t = (i / 400) * tl.duration, pose = tl.pose(t), W = R.evalPose(rig, pose, ex.contacts);
    let v = null;
    if (m === 'kneeFlexion') v = Math.max(R.measures(W).knee, 180 - V.angle(V.sub(W.hip_l.p, W.knee_l.p), V.sub(W.ankle_l.p, W.knee_l.p)));
    else if (m === 'hipFlexion') v = Math.max(pose.ch.hip_r?.flex ?? 0, pose.ch.hip_l?.flex ?? 0);
    else if (m === 'trunkFlexion') v = V.angle(V.sub(W.neck_c7.p, W.pelvis.p), [0, 1, 0]);
    else if (m === 'rootTravel') v = V.len(V.sub(W.pelvis.p, W0.pelvis.p));
    else if (m === 'shoulderLineIncl') v = R.measures(W).shoulderLineIncl;
    if (v != null) peak = Math.max(peak, v);
  }
  return peak;
}
// Narrow the meta's measure window to the animation's own peak +- pad (kept inside the meta window if it was a norm)
function fitMeasure(ex, pad = 3) {
  const pk = measurePeak(ex); if (pk == null) return null;
  const m = ex.checks.measure; m.min = Math.floor(pk - pad); m.max = Math.ceil(pk + pad);
  return +pk.toFixed(1);
}
const kin = (ex, rows) => { const set = H.setKin(ex); for (const [k, [a, b]] of Object.entries(rows)) { set(k, 'setup', a); set(k, 'peak', b); } };
const dbProp = (side = 'r', size = [32, 12, 12], extra = {}) => ({ id: `db${side.toUpperCase()}`, kind: 'dumbbell', size, attach: Object.assign({ joint: `wrist_${side}`, grip: 'handle' }, extra) });

// Whole-loop scan + gate. held: [{ side, grip, size: [L, D] }]; boxes: [{ center, size }] (axis-aligned, dumbbells kept out)
function finish(ID, ex, { held = [], planted = ['leg_r', 'leg_l'], boxes = [], extra = [], minClear = -0.3, log = {} } = {}) {
  const rep = K.scanHeld(ex, held, { planted, probe: (W, pz, t, out) => {
    for (const h of held) for (const b of boxes) { const d = DBF.dumbbellBoxClearance(W, h.side, b, h.grip, { length: (h.size || [32])[0], diameter: (h.size || [32, 12])[1] }); if (d < (out.boxDb ?? 1e9)) { out.boxDb = +d.toFixed(2); out.boxAt = +t.toFixed(2); } }
  } });
  const bad = [rep.slide > 0.05 && `planted slide ${rep.slide}`, rep.floor < -0.5 && `below floor ${rep.floor}`, held.length && rep.dbFloor < 0 && `dumbbell below floor ${rep.dbFloor}`,
    held.length && rep.clear.d < minClear && `dumbbell clearance ${JSON.stringify(rep.clear)}`, rep.boxDb != null && rep.boxDb < 0 && `dumbbell in the bench ${rep.boxDb} at ${rep.boxAt}`,
    rep.jump.v > 6 && `channel jump ${JSON.stringify(rep.jump)}`, ...G.limits(ex.poses), ...extra];
  console.log(`${ex.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify({ ...log, slide: rep.slide, floor: rep.floor, clear: rep.clear, dbFloor: rep.dbFloor, boxDb: rep.boxDb, jump: rep.jump, measure: ex.checks.measure })}`);
  G.fail(ID, bad);
  return rep;
}
// re-write after kinematics/measure changes (finish already wrote; call write again if edited after)
const elbowAng = K.elbowAng, humElev = K.humElev, deg = G.deg;

module.exports = { D2R, dirOf, perp, slerp, ease, armKey, chain, fsOf, raiseFrames, seqFrames, measurePeak, fitMeasure, kin, dbProp, finish, elbowAng, humElev, deg };

/* ---------------- one dumbbell held by its ends in both hands (steering-wheel moves) ---------------- */
// Arms solved with b6-06 twoHands (grips at c +- ax * gap / 2, knuckles toward `up`), threading the previous key's arms and
// keeping the elbows soft; clearance of the two-hand dumbbell with b5-misc twoHandDbClear.
function wheelKey(pose, c, ax, up, prev, { gap = 23, flex = 12 } = {}) {
  const p = clone(pose);
  if (!prev) for (const s of ['r', 'l']) { p.ch[`shoulder_${s}`] = { plane: 75, elev: 60, axial: 0 }; p.ch[`elbow_${s}`] = { flex: 15 }; p.ch[`wrist_${s}`] = { pron: 90, flex: 0, dev: 0 }; }
  const reg = prev ? ['r', 'l'].flatMap((s) => [L.obj.reg(`ch.shoulder_${s}.axial`, prev.ch[`shoulder_${s}`].axial, 0.01), L.obj.reg(`ch.wrist_${s}.pron`, prev.ch[`wrist_${s}`].pron, 0.01)]) : [];
  const q = G.twoHands(p, c, ax, gap, { up, wUp: 1, guess: prev, extra: [...reg, L.obj.reg('ch.elbow_r.flex', flex, 0.03), L.obj.reg('ch.elbow_l.flex', flex, 0.03)],
    seedArms: [[75, 60, 0, 15, 90], [80, 30, -30, 15, 90], [70, 90, 20, 15, 60], [85, 20, -60, 10, 120]] });
  return q;
}
const wheelClear = (W, len = 28) => require('./b5-misc').twoHandDbClear(W, { len });
Object.assign(module.exports, { wheelKey, wheelClear });

/* ---------------- chest-down on the 45-degree incline bench (b4-curls2 chestOnPad) ---------------- */
// Returns the chestOnPad set-up plus the trunk frame: t (up the pad, toward the head), nb (back normal, away from the pad),
// side (+Z, the athlete's right).
function prone45(opt = {}) {
  const KC = require('./b4-curls2');
  const P = KC.chestOnPad(Object.assign({ ang: 45, along: 22, foot: [-50, 26], neck: -14, head: -16 }, opt));
  const W0 = L.fk(P.body, P.contacts), t = V.norm(V.sub(W0.neck_c7.p, W0.pelvis.p)), nb = V.norm([-t[1], t[0], 0]);
  return Object.assign(P, { t, nb, side: [0, 0, 1], W0 });
}
// Whole-loop check for the chest-down modules: b3-back sweep (bench boxes, chest shapes resting on the pad skipped),
// pelvis and feet still, dumbbells clear of the body, the bench and the floor; joint limits.
function proneFinish(ID, ex, P, { held, extra = [], log = {} } = {}) {
  const B3 = require('./b3-back');
  const rep = B3.sweep(ex, { held, fixed: ['pelvis', 'ankle_r', 'ankle_l'], boxes: P.boxes, bodySkip: ['chest', 'pecs_r', 'pecs_l', 'ribcage', 'abdomen'] }, 500);
  const bad = [rep.slide > 0.05 && `slide ${rep.slide}`, rep.drift > 0.05 && `pelvis or feet drift ${rep.drift}`, rep.floor < -0.5 && 'below the floor', rep.dbFloor < 0 && 'dumbbell below the floor',
    rep.dbBody < -0.3 && `dumbbell in the body ${JSON.stringify(rep.dbBodyAt)} ${rep.dbBody}`, rep.dbBox < 0 && `dumbbell in the bench ${rep.dbBox}`, rep.bodyBox < -0.5 && `body through the bench ${JSON.stringify(rep.bodyBoxAt)} ${rep.bodyBox}`, ...G.limits(ex.poses), ...extra];
  console.log(`${ex.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify({ ...log, ...rep, measure: ex.checks.measure })}`);
  G.fail(ID, bad);
  return rep;
}
Object.assign(module.exports, { prone45, proneFinish });
