// Batch 7 package b7-31 (mostly bodyweight shoulder drills, a stick, a stone and a plate). The first part is a copy of the b7-14 helpers (that file lives on another branch), kept unchanged so the authors here can use them. Builds on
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

/* ================= b7-31 additions ================= */
// - twoGrip(pose, tg, opt): both arms solved together (least squares from the previous key's arms) so each hand's grip
//   point sits on tg.r.g / tg.l.g with its handle axis along tg[s].axis (either way); optional palm / thumb wishes (world)
//   per hand. Used for the stick and the plate.
// - stickProp: held 'stick' prop drawn by src/gear/b7-31-stick.js; stickGeom: the same geometry as
//   capsules for clearance checks (gear-bars geomClear).
// - finish2(ID, ex, opt): whole-loop scan: planted contacts, floor, two-hand grip width (the verify check), implement
//   clearance to the body and the floor, extra probes, joint limits; prints and gates.
const EQ = require('./equip');
const GB = require('./gear-bars');
const thumbOf = (W, s) => Q.rot(W[`wrist_${s}`].q, [0, 0, s === 'r' ? 1 : -1]);
const palmOfS = (W, s) => Q.rot(W[`wrist_${s}`].q, [1, 0, 0]);
function twoGrip(pose, tg, { grip = 'handle', guess = null, extra = [], wAx = 1, wDir = 1.5, iters = 400, seeds = null, contacts = null } = {}) {
  let p = clone(pose);
  if (guess) for (const s of ['r', 'l']) for (const j of ['shoulder', 'elbow', 'wrist']) p.ch[`${j}_${s}`] = clone(guess.ch[`${j}_${s}`]);
  const paths = [...G.ARMP('r'), ...G.ARMP('l')];
  const objs = [];
  for (const s of ['r', 'l']) {
    const t = tg[s];
    objs.push((W) => V.sub(EQ.gripPoint(W, s, grip).p, t.g).map((v) => v * 4));
    if (t.axis) objs.push((W) => [(1 - Math.abs(V.dot(EQ.gripPoint(W, s, grip).ax, V.norm(t.axis)))) * 10 * wAx]);
    if (t.palm) objs.push((W) => V.sub(palmOfS(W, s), V.norm(t.palm)).map((v) => v * wDir));
    if (t.thumb) objs.push((W) => V.sub(thumbOf(W, s), V.norm(t.thumb)).map((v) => v * wDir));
    if (t.elbow) objs.push((W) => V.sub(W[`elbow_${s}`].p, t.elbow).map((v) => v * (t.wElbow ?? 0.5)));
    objs.push(L.obj.reg(`ch.wrist_${s}.flex`, 0, 0.06), L.obj.reg(`ch.wrist_${s}.dev`, 0, 0.06));
  }
  objs.push(G.limitPen(paths), ...extra);
  let best = null;
  const list = guess ? [null] : (seeds || [[60, 40, 0, 30, 0], [80, 90, 0, 20, 90], [30, 20, 0, 60, 0]]);
  for (const sd of list) {
    const q0 = clone(p);
    if (sd) for (const s of ['r', 'l']) { q0.ch[`shoulder_${s}`] = { plane: sd[0], elev: sd[1], axial: sd[2] }; q0.ch[`elbow_${s}`] = { flex: sd[3] }; q0.ch[`wrist_${s}`] = { pron: sd[4], flex: 0, dev: 0 }; }
    const r = L.solvePose(q0, paths, objs, { iters, contacts });
    if (!best || r.cost < best.cost) best = r;
  }
  const q = best.pose;
  for (const s of ['r', 'l']) { for (const [j, c] of [[`shoulder_${s}`, 'plane'], [`shoulder_${s}`, 'axial'], [`wrist_${s}`, 'pron']]) q.ch[j][c] = r1(G.wrapA(q.ch[j][c])); for (const [j, c] of [[`shoulder_${s}`, 'elev'], [`elbow_${s}`, 'flex'], [`wrist_${s}`, 'flex'], [`wrist_${s}`, 'dev']]) q.ch[j][c] = r1(q.ch[j][c]); }
  const W = L.fk(q, contacts);
  q.__err = +Math.max(...['r', 'l'].map((s) => V.len(V.sub(EQ.gripPoint(W, s, grip).p, tg[s].g)))).toFixed(2); q.__cost = best.cost;
  return q;
}
// Keep channel values continuous along a key sequence (wrap-around of plane / axial / pron)
function unwrapKeys(poses, names) {
  for (let i = 1; i < names.length; i++) {
    const a = poses[names[i - 1]], b = poses[names[i]];
    for (const j in b.ch) for (const c of ['plane', 'axial', 'pron', 'rot']) if (b.ch[j][c] != null && a.ch[j] && a.ch[j][c] != null) b.ch[j][c] = r1(b.ch[j][c] + 360 * Math.round((a.ch[j][c] - b.ch[j][c]) / 360));
  }
}
const stickProp = ({ length = 150, d = 2.8, id = 'stick', color = null } = {}) => Object.assign({ id, kind: 'stick', size: [length, d, d], attach: { joint: 'wrist_r', with: 'wrist_l', grip: 'handle' }, params: { shape: 'dowel', length, d } }, color ? { color } : {});
function stickGeom(W, pr) { const b = EQ.barAt(W, 'handle'), L2 = pr.params.length / 2; return { caps: [[V.sub(b.c, V.scale(b.ax, L2)), V.add(b.c, V.scale(b.ax, L2)), pr.params.d / 2, 'stick']], discs: [] }; }
function finish2(ID, ex, { geom = null, planted = ['leg_r', 'leg_l'], minClear = -0.3, skip = /^(hand|thumb|forearm)_/, extra = [], probe = null, gate = null, log = {} } = {}) {
  const o = { width: [1e9, -1e9], clear: { d: 1e9 }, low: 1e9 };
  const two = (ex.props || []).some((pr) => pr.attach && pr.attach.with);
  const rep = H.loopReport(ex, { planted, probe: (W, pz, t, out) => {
    if (two) { const w = EQ.barAt(W, 'handle').width; o.width = [Math.min(o.width[0], w), Math.max(o.width[1], w)]; }
    if (geom) { const g = geom(W); const c = GB.geomClear(W, g, skip); if (c.d < o.clear.d) o.clear = { d: +c.d.toFixed(2), id: c.id, what: c.what, t: +t.toFixed(2) }; o.low = Math.min(o.low, GB.geomMinY(g)); }
    if (probe) probe(W, pz, t, out);
  } });
  const bad = [rep.slide > 0.05 && `planted slide ${rep.slide}`, rep.floor < -0.5 && `below floor ${rep.floor} ${JSON.stringify(rep.floorAt)}`, two && o.width[1] - o.width[0] > 1.4 && `grip width ${o.width.map((v) => v.toFixed(2))}`,
    geom && o.clear.d < minClear && `implement into the body ${JSON.stringify(o.clear)}`, geom && o.low < -0.3 && `implement below the floor ${o.low.toFixed(2)}`, ...G.limits(ex.poses), ...extra, ...(gate ? gate(rep) : []), rep.armClear && rep.armClear.d < -0.5 && `arm through the body ${JSON.stringify(rep.armClear)}`];
  console.log(`${ex.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify({ ...log, slide: rep.slide, floor: rep.floor, floorAt: rep.floorAt, width: two ? o.width.map((v) => +v.toFixed(2)) : null, clear: geom ? o.clear : null, low: geom ? +o.low.toFixed(1) : null, armClear: rep.armClear, measure: ex.checks.measure })}`);
  G.fail(ID, bad.filter(Boolean));
  return Object.assign(rep, o);
}
Object.assign(module.exports, { twoGrip, unwrapKeys, stickProp, stickGeom, finish2, thumbOf, palmOfS, EQ, GB, L, H, F, G, K });
// Clearance (cm, < 0 = through) of the forearm and hand of side s (sampled capsules) to the listed body shapes
const HEADS = ['head', 'hair', 'jaw', 'nose', 'neck', 'ear_r', 'ear_l'];
function armBodyClear(W, s, ids = HEADS) {
  let best = { d: 1e9 };
  const segs = [[`elbow_${s}`, `wrist_${s}`, 3.0, 5], [`wrist_${s}`, `handtip_${s}`, 2.0, 3]];
  for (const [a, b, r, n] of segs) for (let i = 0; i <= n; i++) { const p = V.add(W[a].p, V.scale(V.sub(W[b].p, W[a].p), i / n)); for (const id of ids) { const d = EQ.pointShape(W, p, id) - r; if (d < best.d) best = { d: +d.toFixed(2), id, at: a }; } }
  return best;
}
// probe for finish2: tracks the worst armBodyClear over the loop (both sides) in out.armClear
const armProbe = (ids = HEADS, sides = ['r', 'l']) => (W, pz, t, out) => { for (const s of sides) { const c = armBodyClear(W, s, ids); if (!out.armClear || c.d < out.armClear.d) out.armClear = { ...c, s, t: +t.toFixed(2) }; } };
Object.assign(module.exports, { armBodyClear, armProbe, HEADS });
