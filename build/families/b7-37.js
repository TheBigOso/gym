// Package b7-37 helpers (bodyweight core). Builds on core-a / core-b / b4-core2 (supine bases, crunch curls, cradle),
// prone.js and b6-18.js (planks, fitted contacts) and hips.js (module). Adds: a common finish step (mat placement, the
// measure range from the loop peak, whole-loop scan and guard, write), a supine base with planted hands, and small
// leg setters.
const L = require('../lib');
const { R, V, rig, r1, clone } = L;
const CA = require('./core-a');

// Peak of the checks measure over the loop, computed as test/verify.mjs does.
function peakMeasure(ex, name) {
  const tl = R.buildTimeline(ex), W0 = R.evalPose(rig, tl.pose(0), ex.contacts); let peak = -1e9;
  for (let i = 0; i <= 800; i++) {
    const pose = tl.pose((i / 800) * tl.duration), W = R.evalPose(rig, pose, ex.contacts); let v;
    if (name === 'hipFlexion') v = Math.max(pose.ch.hip_r?.flex ?? 0, pose.ch.hip_l?.flex ?? 0);
    else if (name === 'trunkFlexion') v = V.angle(V.sub(W.neck_c7.p, W.pelvis.p), [0, 1, 0]);
    else if (name === 'rootTravel') v = V.len(V.sub(W.pelvis.p, W0.pelvis.p));
    else if (name === 'kneeFlexion') v = Math.max(R.measures(W).knee, 180 - V.angle(V.sub(W.hip_l.p, W.knee_l.p), V.sub(W.ankle_l.p, W.knee_l.p)));
    peak = Math.max(peak, v);
  }
  return peak;
}
// Mat under the body: x extent of the head and feet over all keys, padded.
function placeMat(ex, pad = 18) {
  const mat = (ex.props || []).find((p) => p.kind === 'mat'); if (!mat) return;
  let lo = 1e9, hi = -1e9, zl = 1e9, zh = -1e9;
  for (const p of Object.values(ex.poses)) { const W = L.fk(p, ex.contacts); for (const j of ['head_c1', 'toe_r', 'toe_l', 'ankle_r', 'ankle_l', 'wrist_r', 'wrist_l', 'pelvis']) { lo = Math.min(lo, W[j].p[0]); hi = Math.max(hi, W[j].p[0]); zl = Math.min(zl, W[j].p[2]); zh = Math.max(zh, W[j].p[2]); } }
  mat.center = [r1((lo + hi) / 2), 0, r1((zl + zh) / 2)];
  mat.size = [Math.max(170, Math.ceil(hi - lo + 2 * pad)), 0.6, Math.max(62, Math.ceil(zh - zl + 24))];
}
// Common finish: mat, measure range (peak -lo/+hi), scan + guard, write. extra: [message | false]
function finish(id, ex, { lo = 3, hi = 3, extra = [], fns = {}, quiet = false } = {}) {
  placeMat(ex);
  const name = ex.checks.measure.name, pk = peakMeasure(ex, name);
  ex.checks.measure = { name, min: Math.floor(pk - lo), max: Math.ceil(pk + hi) };
  const rep = CA.scan(ex, fns);
  // contact-driven legs: solved knee and ankle within the rig limits (as test/verify.mjs)
  { const tl = R.buildTimeline(ex), AR = V.angle(V.scale(rig.byId.ankle_r.offset, -1), rig.byId.toe_r.offset); const bad = new Set();
    for (let i = 0; i <= 400; i++) { const t = (i / 400) * tl.duration, pose = tl.pose(t), W = R.evalPose(rig, pose, ex.contacts);
      for (const c of ex.contacts || []) { if (!c.chain[0].startsWith('hip_')) continue; const k = pose.ik && pose.ik[c.id]; if (!k || (k.weight ?? 1) < 0.5) continue;
        const [h, kn, an, to] = c.chain, kf = 180 - V.angle(V.sub(W[h].p, W[kn].p), V.sub(W[an].p, W[kn].p)), d = AR - V.angle(V.sub(W[kn].p, W[an].p), V.sub(W[to].p, W[an].p));
        if (kf > rig.byId[kn].limits.flex[1] + 0.5) bad.add(`${c.id} knee ${kf.toFixed(0)}@${t.toFixed(2)}`); const al = rig.byId[an].limits.dorsi; if (d < al[0] - 1 || d > al[1] + 1) bad.add(`${c.id} ankle ${d.toFixed(0)}@${t.toFixed(2)}`); } }
    if (bad.size) rep.legLimits = [...bad].slice(0, 4); }
  const file = L.write(ex);
  if (!quiet) console.log(`${id}: wrote ${file} peak ${name} ${pk.toFixed(1)}\n  ${JSON.stringify(rep)}`);
  CA.guard(id, rep, [...(typeof extra === 'function' ? extra(rep) : extra), rep.legLimits && `leg limits ${rep.legLimits}`]);
  return rep;
}
const keysFrom = (list) => list.map(([pose, t]) => ({ t: +t.toFixed(3), pose }));

// Supine on the mat, head resting, arms by the sides palms down (planted hand contacts). kneeFlex 0 = legs long.
function supineHands({ kneeFlex = 0, abd = 12 } = {}) {
  const B = CA.lie({ kneeFlex });
  const HC = CA.handContacts();
  const pose = CA.plantHands(B.pose, CA.handTargets(B.pose, { abd }), HC);
  return { pose, HC, B };
}
// One leg set by hip and knee flexion (sagittal), ankle dorsi.
function legHK(p, s, hip, knee, dorsi = -20, abd = -2) { const q = clone(p); q.ch[`hip_${s}`] = { flex: r1(hip), abd, rot: 0 }; q.ch[`knee_${s}`] = { flex: r1(knee) }; q.ch[`ankle_${s}`] = { dorsi: r1(dorsi) }; return q; }

// Crunch keys with the fingertips behind the head (as author-twisting-crunch.js): curl added to the spine segments of
// `base`, rotation (+ = upper trunk turns toward the left knee), lateral flexion, neck flexion; arms by core-b cradle.
const CB = require('./core-b');
const SPLIT = { spine_l5: 0.08, spine_t12: 0.46, spine_t6: 0.46 };
function cradleSeed(p, floor = 0.2) {
  let best = null;
  for (const pron of [-30, 30, 90]) for (const axial of [-130, -70]) {
    const g = { shoulder: { plane: -5, elev: 126, axial }, elbow: { flex: 136 }, wrist: { pron, flex: 16, dev: -20 }, sc: { protract: -2, elevate: 2 } };
    const q = CB.cradle(clone(p), { floor, guess: g }); if (!best || q.__cost < best.__cost) best = q;
  }
  return { r: CB.armOf(best, 'r'), l: CB.armOf(best, 'r') };
}
const armsOf = (p) => ({ r: CB.armOf(p, 'r'), l: CB.armOf(p, 'l') });
function crunchKey(base, k, ref, neck0) {
  const p = CA.spine(clone(base), base, { l5: k.l5 || 0, t12: k.t12 || 0, t6: k.t6 || 0 });
  for (const j of Object.keys(SPLIT)) Object.assign(p.ch[j], { rot: r1(-(k.rot || 0) * SPLIT[j]), latFlex: r1(-(k.lat || 0) * (j === 'spine_l5' ? 0 : 0.5)) });
  CB.neck(p, k.neck == null ? neck0 : k.neck, -(k.rot || 0) * 0.35);
  let q = p;
  for (const s of ['r', 'l']) { const g = ref ? ref[s] : null; q = CB.cradle(q, { side: s, floor: k.floor ? 0.2 : 1.0, elbowAnt: -3, elbowOut: 18, guess: g, ref: g }); delete q.__cost; }
  return q;
}

// Pelvis roll about the body's long axis with the upper back (T6) locked, as author-bent-knee-lying-twist.js twist():
// base must be supine with root pitch 90. Returns twist(th, extraDrop): th > 0 rolls the knees / legs to the right.
const { Q } = L;
const hipTilt = (W) => { const d = V.sub(W.hip_r.p, W.hip_l.p); return Math.atan2(-d[1], d[2]) / R.DEG; };
function makeTwist(base, { low = ['buttock_r', 'buttock_l', 'pelvis', 'thigh_r', 'thigh_l'] } = {}) {
  const W0 = L.fk(base), T6 = W0.spine_t6.p, T6Q = W0.spine_t6.q;
  const buttLow = (W) => CA.minOf(W, low), B0 = buttLow(W0);
  const SPL = { spine_l5: 0.12 / 0.44 };
  return function twist(th, extraDrop = 0) {
    const p = clone(base);
    p.root.rot = { yaw: -90, pitch: 90, roll: 90 };
    const paths = ['root.pos.0', 'root.pos.1', 'root.pos.2', 'root.rot.pitch', 'ch.spine_t12.rot', 'ch.spine_l5.latFlex', 'ch.spine_t12.latFlex', 'ch.spine_t6.latFlex', 'ch.spine_l5.flex', 'ch.spine_t12.flex', 'ch.spine_t6.flex'];
    const tie = (q) => { const r = q.ch.spine_t12.rot; q.ch.spine_l5 = Object.assign({}, q.ch.spine_l5, { rot: r * SPL.spine_l5 }); q.ch.spine_t6 = Object.assign({}, q.ch.spine_t6, { rot: r }); return q; };
    const objs = [
      (W) => V.sub(W.spine_t6.p, T6).map((v) => v * 12),
      (W) => [...V.sub(Q.rot(W.spine_t6.q, [1, 0, 0]), Q.rot(T6Q, [1, 0, 0])), ...V.sub(Q.rot(W.spine_t6.q, [0, 1, 0]), Q.rot(T6Q, [0, 1, 0]))].map((v) => v * 120),
      (W) => [(hipTilt(W) - th) * 1],
      (W) => [(buttLow(W) - (B0 - extraDrop)) * 6],
      (W, q) => [(q.ch.spine_l5.latFlex || 0) * 0.05, (q.ch.spine_t12.latFlex || 0) * 0.05, (q.ch.spine_t6.latFlex || 0) * 0.05, (q.ch.spine_l5.flex - base.ch.spine_l5.flex) * 0.05, (q.ch.spine_t12.flex - base.ch.spine_t12.flex) * 0.05],
      CA.limitPen(['ch.spine_l5.latFlex', 'ch.spine_t12.latFlex', 'ch.spine_t6.latFlex', 'ch.spine_l5.rot', 'ch.spine_l5.flex', 'ch.spine_t12.flex', 'ch.spine_t6.flex'], 4),
      (W, q) => [(q.ch.spine_t6.flex - base.ch.spine_t6.flex) * 0.05],
    ];
    const set = (x) => { const q = clone(p); paths.forEach((pt, i) => L.setPathV(q, pt, x[i])); return tie(q); };
    const res = (x) => { const q = set(x), W = L.fk(q); return objs.flatMap((f) => f(W, q)); };
    const sol = R.solveLM(paths.map((pt) => L.getPath(p, pt) ?? 0), res, { iters: 1500 });
    const out = set(sol.x);
    for (const j of ['spine_l5', 'spine_t12', 'spine_t6']) for (const c of ['rot', 'latFlex', 'flex']) if (out.ch[j][c] != null) out.ch[j][c] = r1(out.ch[j][c]);
    for (const k of ['yaw', 'pitch', 'roll']) out.root.rot[k] = +out.root.rot[k].toFixed(2);
    out.root.pos = out.root.pos.map((v) => +v.toFixed(2));
    return out;
  };
}
// Supine with root pitch exactly 90 (needed by makeTwist), head resting.
function supine90(kneeFlex = 0, headRest = 'floor') {
  const M = require('./b4-core2');
  let base = M.lie({ kneeFlex, headRest });
  const W = L.fk(base), b0 = Math.min(CA.bottomOf(W, 'buttock_r'), CA.bottomOf(W, 'pelvis'));
  base.root.rot = { pitch: 90 };
  const W1 = L.fk(base), b1 = Math.min(CA.bottomOf(W1, 'buttock_r'), CA.bottomOf(W1, 'pelvis'));
  base.root.pos[1] = r1(base.root.pos[1] + b0 - b1);
  if (headRest === 'floor') base = CA.restHead(base);
  return base;
}

// Sit-up / curl-up frame: supine, knees bent, feet planted (core-a plantFeet). u = 0..1 of the curl: spine flexion
// added (l5, t12, t6 at u = 1) and the pelvis rolled up by `pitch` degrees about the buttocks (root solved so the
// buttocks stay on the mat and the hips keep their place); the legs are refitted to the planted feet; neck flexion.
function situpFrame({ curl = { l5: 6, t12: 22, t6: 17 }, pitch = 18, neck = 28 } = {}) {
  const M = require('./b4-core2');
  const lie0 = M.lie({ kneeFlex: 90, headRest: 'floor' });
  const F = CA.plantFeet(lie0, 90);
  const base = F.pose, W0 = L.fk(base, F.contacts), HIPX = W0.hip_r.p[0];
  const butt = (W) => CA.minOf(W, ['buttock_r', 'buttock_l', 'pelvis']), B0 = butt(W0), NECK0 = base.ch.neck_c7.flex + base.ch.head_c1.flex;
  function at(u, armFn) {
    let p = CA.spine(clone(base), base, { l5: curl.l5 * u, t12: curl.t12 * u, t6: curl.t6 * u });
    p.root.rot = { pitch: r1(base.root.rot.pitch - pitch * u) };
    p = L.solvePose(p, ['root.pos.0', 'root.pos.1'], [(W) => [(butt(W) - B0) * 4, (W.hip_r.p[0] - HIPX) * 2]], { iters: 200 }).pose;
    p.root.pos = p.root.pos.map(r1);
    const CB = require('./core-b'); CB.neck(p, r1(NECK0 + (neck - NECK0) * Math.min(1, u * 1.6)));
    p = CA.fitLeg(CA.fitLeg(p, 'r', F.targets.r, F.contacts), 'l', F.targets.l, F.contacts);
    p.ik = clone(base.ik);
    return armFn ? armFn(p, u) : p;
  }
  return { base, contacts: F.contacts, targets: F.targets, at, butt };
}
// Both hands to a point over the thighs: fraction f from hip to knee, `lift` cm above the thigh line (in the sagittal
// plane, perpendicular to the thigh), arm solved on the right and copied to the left (symmetric pose).
function handsOverThighs(p, f, lift, contacts, guess) {
  const W = L.fk(p, contacts), h = W.hip_r.p, k = W.knee_r.p, d = V.norm(V.sub(k, h)), up = V.norm(V.sub([0, 1, 0], V.scale(d, d[1])));
  const tgt = V.add(V.add(h, V.scale(V.sub(k, h), f)), V.scale(up, lift)); tgt[2] = W.hip_r.p[2] + 4;
  let best = null;
  for (const g of guess ? [guess] : [[70, 40, 0], [30, 30, 0], [90, 60, -30], [0, 40, 0], [60, 20, 40], [20, 60, 60], [100, 30, 0]]) {
    const q = L.armToTarget(p, tgt, { wrist: { pron: 0, flex: 10, dev: 0 }, axial: 0, axialW: 0.01, guess: g });
    const e = V.len(V.sub(L.fk(q, contacts).wrist_r.p, tgt)); if (!best || e < best.e) best = { q, e };
  }
  const q = best.q; CA.mirrorArm(q); q.__err = +best.e.toFixed(1);
  return q;
}

// High plank on the hands with planted feet (prone.plank + foot contacts on the balls of the feet, as b6-18
// forearmPlank). Returns { plank0 (fitted), raw, contacts, HT, AT, fit }.
function highPlank({ head = -10 } = {}) {
  const P = require('./prone'), B = require('./b6-18');
  const PL = P.plank(), raw = PL.pose; P.head(raw, head);
  const W0 = L.fk(raw, PL.contacts);
  const AT = { r: W0.ankle_r.p.map(B.r3), l: W0.ankle_l.p.map(B.r3) };
  const contacts = [Object.assign({}, PL.contacts[0], { pole: [-1, 0.1, 0.35], handRot: P.qArr(L.handRotR) }), Object.assign({}, PL.contacts[1], { pole: [-1, 0.1, -0.35], handRot: P.qArr(Q.mirrorZ(L.handRotR)) }),
    Object.assign(L.legContact('r'), { pole: [0.3, -1, 0.08], handRot: P.qArr(W0.ankle_r.q) }), Object.assign(L.legContact('l'), { pole: [0.3, -1, -0.08], handRot: P.qArr(W0.ankle_l.q) })];
  const HT = { r: raw.ik.arm_r.target.slice(), l: raw.ik.arm_l.target.slice() };
  raw.ik = { arm_r: { target: HT.r.slice(), weight: 1 }, arm_l: { target: HT.l.slice(), weight: 1 }, leg_r: { target: AT.r.slice(), weight: 1 }, leg_l: { target: AT.l.slice(), weight: 1 } };
  const fit = (q) => P.fitAll(q, contacts);
  return { plank0: fit(raw), raw, contacts, HT, AT, fit };
}
// Precise root solve (b6-18 solve) on a seed pose with its ik, then channels fitted to every weighted contact.
function bodySolve(seed, paths, objs, contacts, iters = 600) {
  const B = require('./b6-18'), P = require('./prone');
  const s = B.solve(seed, paths, objs, contacts, iters);
  return { pose: P.fitAll(s.pose, contacts), cost: s.cost };
}

// prone.fitArm with the wrist kept inside its flex / deviation limits (hard penalty) and seeded from the pose's own arm.
function fitArmLim(pose, s, contacts) {
  const c = contacts.find((x) => x.id === `arm_${s}`);
  const tmp = clone(pose); tmp.ik = { [c.id]: Object.assign({}, pose.ik[c.id], { weight: 1 }) };
  const Wi = L.fk(tmp, [c]), hq = Wi[`wrist_${s}`].q;
  const paths = [`ch.shoulder_${s}.plane`, `ch.shoulder_${s}.elev`, `ch.shoulder_${s}.axial`, `ch.elbow_${s}.flex`, `ch.wrist_${s}.pron`, `ch.wrist_${s}.flex`, `ch.wrist_${s}.dev`];
  const objs = [L.obj.at(`elbow_${s}`, Wi[`elbow_${s}`].p, 3), L.obj.at(`wrist_${s}`, Wi[`wrist_${s}`].p, 3),
    (W) => [...V.sub(Q.rot(W[`wrist_${s}`].q, [1, 0, 0]), Q.rot(hq, [1, 0, 0])), ...V.sub(Q.rot(W[`wrist_${s}`].q, [0, 1, 0]), Q.rot(hq, [0, 1, 0]))].map((v) => v * 6),
    CA.limitPen([`ch.wrist_${s}.flex`, `ch.wrist_${s}.dev`, `ch.elbow_${s}.flex`], 8)];
  let best = null;
  const sh = pose.ch[`shoulder_${s}`], el = pose.ch[`elbow_${s}`], wr = pose.ch[`wrist_${s}`];
  for (const dAx of [0, -15, 15, -30, 30]) for (const dPr of [0, -15, 15]) {
    const q0 = clone(pose); q0.ch[`shoulder_${s}`] = Object.assign({}, sh, { axial: sh.axial + dAx }); q0.ch[`elbow_${s}`] = clone(el); q0.ch[`wrist_${s}`] = Object.assign({}, wr, { pron: wr.pron + dPr, dev: 0 });
    const r = L.solvePose(q0, paths, objs, { iters: 300 });
    if (!best || r.cost < best.cost - 1e-6) best = r;
  }
  const out = best.pose; for (const pth of paths) L.setPathV(out, pth, r1(L.getPath(out, pth)));
  out.__fitCost = best.cost;
  return out;
}

module.exports = { fitArmLim, highPlank, bodySolve, situpFrame, handsOverThighs, hipTilt, makeTwist, supine90, cradleSeed, armsOf, crunchKey, peakMeasure, placeMat, finish, keysFrom, supineHands, legHK };
