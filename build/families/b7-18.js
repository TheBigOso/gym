// Batch 7 package b7-18 helpers (mostly gymnastic rings and suspension straps). Units: cm, world axes (+X forward, +Y up,
// +Z the figure's right). Builds on gear-bars.js (G: ring props, strap spheres), gear-g3-bars.js (X: lean rows, foot
// cradles, plank with the feet in cradles), b4-floorpush.js (B: arm / leg channel fits) and hips.js (H: module, report).
//
// API:
//   NEUTRAL(side)                 world hand rotation for a ring support grip: fingers down, palm in, thumb forward
//   support(opt)                  hands planted on rings (arm contacts on the grip points); solveKey() solves root x / y /
//                                 pitch for prescribed body channels; rings() gives the props (anchors above the grips)
//   strapsClear(Ws, anchors)      clearance of the straps from the body (arm of the same side skipped)
//   downUp(meta, FS, ids, D)      keyframes: forward through the key list in phase ids[0], hold in ids[1], back in ids[2]
//   kfHold(meta, names, at)       keyframes for a hold: names at phase-relative times
//   measureFit(ex, name, pad)     sets checks.measure around the peak of the loop (verify's definitions)
//   ease, inv
const L = require('../lib');
const { V, Q, R, r1, clone } = L;
const EQ = require('./equip');
const H = require('./hips');
const B = require('./b4-floorpush');
const G = require('./gear-bars');

const ease = (x) => x * x * (3 - 2 * x);
const inv = (y) => { let a = 0, b = 1; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (ease(m) < y) a = m; else b = m; } return (a + b) / 2; };
const qa = (q) => q.map((v) => +v.toFixed(6));
// ring support grip (right hand): palm normal -Z (medial), fingers down (wrist y = up), thumb +X; the left hand mirrored
const NEUTRAL = (s) => { const q = Q.fromBasis([0, 0, -1], [0, 1, 0], [1, 0, 0]); return qa(s === 'r' ? q : Q.mirrorZ(q)); };

/* ---------------- hands planted on rings ---------------- */
// opt: { WR: right wrist target, handRot: { r, l } (default NEUTRAL), pole: { r, l }, feet: null | { r: target, l: target,
//   rot: { r, l } } (planted leg contacts) }
function support(opt) {
  const WR = opt.WR, WL = [WR[0], WR[1], -WR[2]], rot = opt.handRot || { r: NEUTRAL('r'), l: NEUTRAL('l') };
  const pole = opt.pole || { r: [-1, 0.1, 0.4], l: [-1, 0.1, -0.4] };
  const contacts = ['r', 'l'].map((s) => Object.assign(L.handContact(s), { label: `${s === 'r' ? 'Right' : 'Left'} hand (ring)`, pole: pole[s], handRot: rot[s] }));
  const feet = { v: null };
  const plantFeet = (W, ankleRot) => {
    feet.v = { r: W.ankle_r.p.map((v) => +v.toFixed(2)), l: W.ankle_l.p.map((v) => +v.toFixed(2)) };
    for (const s of ['r', 'l']) contacts.push(Object.assign(L.legContact(s), { pole: [1, 0.2, s === 'r' ? 0.1 : -0.1], handRot: qa(ankleRot ? ankleRot[s] : W[`ankle_${s}`].q) }));
  };
  // root solve: paths (default x, y, pitch), objectives; then arms (and feet) planted and the stored channels fitted
  function solveKey(p0, objs, { paths = ['root.pos.0', 'root.pos.1', 'root.rot.pitch'], legD = null } = {}) {
    const extra = [];
    if (feet.v && legD) extra.push((W) => [(V.len(V.sub(W.hip_r.p, feet.v.r)) - legD.r) * 4, (V.len(V.sub(W.hip_l.p, feet.v.l)) - legD.l) * 4]);
    const s = L.solvePose(p0, paths, [...objs, ...extra], { iters: 600 });
    let q = s.pose;
    q.ik = { arm_r: { target: WR.slice(), weight: 1 }, arm_l: { target: WL.slice(), weight: 1 } };
    if (feet.v) { q.ik.leg_r = { target: feet.v.r.slice(), weight: 1 }; q.ik.leg_l = { target: feet.v.l.slice(), weight: 1 }; }
    for (const sd of ['r', 'l']) { q = B.matchArm(q, sd, contacts); if (feet.v) q = B.matchLeg(q, sd, contacts); }
    for (const sd of ['r', 'l']) for (const c of ['plane', 'axial']) q.ch[`shoulder_${sd}`][c] = r1(L.wrap(q.ch[`shoulder_${sd}`][c]));
    q.__cost = s.cost;
    return q;
  }
  const reachObj = (flex = 4, w = 4) => (W) => [(V.len(V.sub(W.shoulder_r.p, WR)) - L.reach(flex)) * w];
  const shoulderX = (dx, w = 2) => (W) => [((W.shoulder_r.p[0] + W.shoulder_l.p[0]) / 2 - WR[0] - dx) * w];
  // ring props: one strap per ring from an anchor straight above the grip, `out` cm wider; tilt fitted over the loop
  function rings(ex, { barY, out = 8, n = 120 } = {}) {
    const tl = R.buildTimeline(ex), D = ex.timeline.duration, Ws = [];
    for (let i = 0; i <= n; i++) Ws.push(R.evalPose(L.rig, tl.pose((i / n) * D), ex.contacts));
    const g = EQ.gripPoint(Ws[0], 'r', 'handle').p;
    const anchors = { r: [r1(g[0]), barY - 1.6, r1(g[2] + out)], l: [r1(g[0]), barY - 1.6, r1(-g[2] - out)] };
    const tilt = { r: G.ringTiltFit(Ws, 'r', anchors.r), l: G.ringTiltFit(Ws, 'l', anchors.l) };
    const bar = EQ.pullupBar({ x: anchors.r[0], height: barY, width: Math.max(120, 2 * anchors.r[2] + 50) });
    const props = [bar.prop, ...G.ringProps({ anchors, style: 'ring', tilt: { r: tilt.r.tilt, l: tilt.l.tilt } })];
    return { props, anchors, tilt, Ws, grip: g, clear: strapsClear(Ws, anchors) };
  }
  return { WR, WL, contacts, solveKey, reachObj, shoulderX, rings, plantFeet, feet };
}
// strap clearance from the body over the loop: the hand, forearm and upper arm of the strap's own side are skipped (the
// strap runs along the arm on real rings), the rest of the body must stay clear
function strapsClear(Ws, anchors, { skipArm = true, sides = ['r', 'l'], grip = 'handle' } = {}) {
  let best = { d: 1e9 };
  Ws.forEach((W, i) => { for (const s of sides) { const sk = skipArm ? new RegExp(`^(hand|thumb|forearm|upperarm|biceps|deltoid)_${s}$|^(hand|thumb)_`) : /^(hand|thumb|forearm)_/; const c = EQ.segmentClear(W, anchors[s], EQ.gripPoint(W, s, grip).p, 1.2, { skip: sk, n: 24 }); if (c.d < best.d) best = { d: r1(c.d), id: c.id, i }; } });
  return best;
}

/* ---------------- keyframes ---------------- */
// forward through FS (names p0..pN) in phase a, hold the last in phase b, back in phase c, rest to the end
function downUp(meta, FS, [a, b, c], prefix = 'p') {
  const ph = (id) => meta.timeline.phases.find((p) => p.id === id), D = meta.timeline.duration, N = FS.length - 1;
  const t0 = ph(a).start, t1 = ph(a).end, t2 = ph(b).end, t3 = ph(c).end, kf = [{ t: 0, pose: `${prefix}0` }];
  FS.forEach((f, i) => kf.push({ t: +(t0 + (t1 - t0) * inv(f)).toFixed(3), pose: `${prefix}${i}` }));
  kf.push({ t: t2, pose: `${prefix}${N}` });
  for (let i = N - 1; i >= 0; i--) kf.push({ t: +(t2 + (t3 - t2) * inv(1 - FS[i])).toFixed(3), pose: `${prefix}${i}` });
  if (D > t3 + 1e-6) kf.push({ t: D, pose: `${prefix}0` });
  const out = []; for (const k of kf) { if (out.length && Math.abs(k.t - out[out.length - 1].t) < 1e-3) out[out.length - 1] = k; else out.push(k); }
  return { keyframes: out, t0, t1, t2, t3, D };
}
// [[phaseId, fraction, poseName], ...] -> keyframes (plus t = 0 and t = duration)
function kfAt(meta, list) {
  const ph = (id) => meta.timeline.phases.find((p) => p.id === id);
  const kf = list.map(([id, f, pose]) => ({ t: +(ph(id).start + (ph(id).end - ph(id).start) * f).toFixed(3), pose }));
  if (kf[0].t > 0) kf.unshift({ t: 0, pose: kf[0].pose });
  if (kf[kf.length - 1].t < meta.timeline.duration) kf.push({ t: meta.timeline.duration, pose: kf[0].pose });
  return kf;
}
// verify's measure over the loop, then checks.measure = [floor(peak - pad), ceil(peak + pad)]
function measureFit(ex, name, pad = 5) {
  const tl = R.buildTimeline(ex), D = ex.timeline.duration, W0 = R.evalPose(L.rig, tl.pose(0), ex.contacts);
  let peak = -1e9;
  for (let i = 0; i <= 400; i++) {
    const pz = tl.pose((i / 400) * D), W = R.evalPose(L.rig, pz, ex.contacts);
    let v;
    if (name === 'kneeFlexion') v = Math.max(R.measures(W).knee, 180 - V.angle(V.sub(W.hip_l.p, W.knee_l.p), V.sub(W.ankle_l.p, W.knee_l.p)));
    else if (name === 'hipFlexion') v = Math.max(pz.ch.hip_r?.flex ?? 0, pz.ch.hip_l?.flex ?? 0);
    else if (name === 'trunkFlexion') v = V.angle(V.sub(W.neck_c7.p, W.pelvis.p), [0, 1, 0]);
    else if (name === 'rootTravel') v = V.len(V.sub(W.pelvis.p, W0.pelvis.p));
    else if (name === 'shoulderLineIncl') v = R.measures(W).shoulderLineIncl;
    peak = Math.max(peak, v);
  }
  ex.checks.measure = { name, min: Math.max(name === 'rootTravel' ? 0 : -1e9, Math.floor(peak - pad)), max: Math.ceil(peak + pad) };
  return peak;
}
/* ---------------- ring holds (hands planted on rings) ---------------- */
// cfg: { WR, barY, out, base: pose (no ik), body(p, f) sets channels for brace level f (0 set-up, 1 braced),
//   objs(f, S) -> root objectives (S = support helpers), floorFeet: true -> the feet are planted where the set-up solve
//   puts them (balls of the feet on the floor), paths, extraCheck(W) -> [fail strings] }
// Keys: k0 (set-up), k1 (braced), km (a small settle during the hold). Returns { ex, S, poses, rg (ring props info), fails }.
function ringHold(meta, cfg) {
  const S = support({ WR: cfg.WR, pole: cfg.pole });
  const footLow = (W) => Math.min(...['foot_r', 'foot_l'].map((id) => H.bottomOf(W, id)));
  const mk = (f) => { const p = clone(cfg.base); cfg.body(p, f); return p; };
  let k0 = S.solveKey(mk(0), [...cfg.objs(0, S), ...(cfg.floorFeet ? [(W) => [(footLow(W) - 0.15) * 3]] : [])], { paths: cfg.paths });
  let legD = null;
  if (cfg.floorFeet) {
    const W0 = L.fk(k0, S.contacts); S.plantFeet(W0);
    legD = { r: V.len(V.sub(W0.hip_r.p, S.feet.v.r)), l: V.len(V.sub(W0.hip_l.p, S.feet.v.l)) };
    k0 = S.solveKey(k0, cfg.objs(0, S), { paths: cfg.paths, legD });
  }
  const key = (f, guess) => { const p = mk(f); p.root.pos = guess.root.pos.slice(); if (!cfg.paths || cfg.paths.includes('root.rot.pitch')) p.root.rot = clone(guess.root.rot); return S.solveKey(p, cfg.objs(f, S), { paths: cfg.paths, legD }); };
  const k1 = key(1, k0), km = key(0.8, k1);
  const poses = { k0, k1, km }, costs = {};
  for (const [k, p] of Object.entries(poses)) { costs[k] = +p.__cost.toFixed(4); delete p.__cost; }
  wrapAll(poses);
  const keyframes = kfAt(meta, [['setup', 0, 'k0'], ['setup', 1, 'k0'], ['brace', 1, 'k1'], ['hold', 0.35, 'km'], ['hold', 0.7, 'k1'], ['hold', 1, 'k1'], ['release', 1, 'k0']]);
  const ex = H.module_(meta, S.contacts, poses, keyframes);
  const rg = S.rings(ex, { barY: cfg.barY, out: cfg.out ?? 8 });
  ex.props = rg.props.concat(cfg.props || []);
  const rep = H.loopReport(ex, { planted: ex.checks.plantedContacts });
  const fails = [];
  if (rep.slide > 0.05) fails.push(`planted contacts slide ${rep.slide}`);
  if (rep.floor < -0.5) fails.push(`below the floor ${JSON.stringify(rep.floorAt)}`);
  if (rg.clear.d < 0) fails.push(`strap through the body ${JSON.stringify(rg.clear)}`);
  if (rg.tilt.r.residual > 30) fails.push(`ring off its strap by ${rg.tilt.r.residual} deg`);
  for (const [k, c] of Object.entries(costs)) if (c > 0.5) fails.push(`key ${k} not solved (cost ${c})`);
  return { ex, S, poses, rg, rep, costs, fails, W0: L.fk(k0, S.contacts), W1: L.fk(k1, S.contacts) };
}
/* ---------------- supine with the heels in foot cradles (leg curls) ---------------- */
// Lying on the back (head toward -X), heels in cradles hanging from anchors above the feet, palms on the floor beside the
// hips (planted). bridgeKey(hip, knee) solves root x / y / pitch and the neck so the upper back rests on the floor at a
// fixed spot, the head just touches the mat and both cradles stay on their strap spheres. The anchors are set from the
// start key (legs straight, hips 0, cradles hc cm up), dx cm along X from the cradles.
const HEEL_OFF = [-1.5, -3.6, 0];
const heelPoint = (W, s, off = HEEL_OFF) => V.add(W[`ankle_${s}`].p, Q.rot(W[`ankle_${s}`].q, off));
function heelBridge({ hc = 38, dx = -12, barY = 215, ankle = 12, handZ = 46, handX = -22 } = {}) {
  const X = require('./gear-g3-bars');
  const base = clone(L.POSES.supine({ kneeFlex: 0 }).pose); delete base.ik;
  for (const j of ['spine_l5', 'spine_t12', 'spine_t6']) base.ch[j] = zs();
  const backLow = (W) => Math.min(H.bottomOf(W, 'traps_r'), H.bottomOf(W, 'traps_l'), H.bottomOf(W, 'chest'));
  const headLow = (W) => Math.min(H.bottomOf(W, 'head'), H.bottomOf(W, 'hair'));
  const setLegs = (p, hip, knee) => { for (const s of ['r', 'l']) { p.ch[`hip_${s}`] = { flex: r1(hip), abd: 1, rot: 0 }; p.ch[`knee_${s}`] = { flex: r1(knee) }; p.ch[`ankle_${s}`] = { dorsi: ankle }; } return p; };
  const paths = ['root.pos.0', 'root.pos.1', 'root.rot.pitch', 'ch.neck_c7.flex', 'ch.head_c1.flex'];
  const neckReg = (W, q) => [(q.ch.neck_c7.flex - 4) * 0.02, (q.ch.head_c1.flex - 0.7 * q.ch.neck_c7.flex) * 0.5, Math.max(0, q.ch.neck_c7.flex - 38) * 2, Math.max(0, q.ch.head_c1.flex - 28) * 2];
  // start: legs straight, hips 0, the cradles hc up; shoulders at x = SX
  const SX = -43;
  const p0 = setLegs(clone(base), 0, 0); p0.root.rot.pitch = 75; p0.root.pos = [0, 25, 0];
  const s0 = L.solvePose(p0, paths, [(W) => [backLow(W) * 4], (W) => [(W.shoulder_r.p[0] - SX) * 2], (W) => [(heelPoint(W, 'r')[1] - hc) * 3], (W) => [(headLow(W) - 0.6) * 3], neckReg], { iters: 600 });
  const W0 = L.fk(s0.pose), C0 = { r: heelPoint(W0, 'r'), l: heelPoint(W0, 'l') };
  const anchors = { r: [r1(C0.r[0] + dx), barY - 1.6, r1(C0.r[2])], l: [r1(C0.l[0] + dx), barY - 1.6, r1(C0.l[2])] };
  const Ls = V.len(V.sub(C0.r, anchors.r));
  // planted hands beside the hips, palms down, fingers toward the feet
  const HT = { r: [r1(W0.hip_r.p[0] + handX), 2.6, handZ], l: [r1(W0.hip_r.p[0] + handX), 2.6, -handZ] };
  const contacts = ['r', 'l'].map((s) => Object.assign(L.handContact(s), { label: `${s === 'r' ? 'Right' : 'Left'} hand (floor)`, pole: [0, 1, s === 'r' ? 0.6 : -0.6] }));
  const sphere = (W) => ['r', 'l'].map((s) => (V.len(V.sub(heelPoint(W, s), anchors[s])) - Ls) * 3);
  function bridgeKey(hip, knee, guess, extra = {}) {
    const p = setLegs(clone(guess || s0.pose), hip, knee); delete p.ik;
    if (extra.sc) { p.ch.sc_r = clone(extra.sc); p.ch.sc_l = clone(extra.sc); }
    const s = L.solvePose(p, paths, [(W) => [backLow(W) * 4], (W) => [(W.shoulder_r.p[0] - SX) * 2], sphere, (W) => [Math.min(0, headLow(W) - 0.6) * 3, (headLow(W) - 0.6) * 0.15], neckReg], { iters: 600 });
    let q = s.pose; q.ik = { arm_r: { target: HT.r.slice(), weight: 1 }, arm_l: { target: HT.l.slice(), weight: 1 } };
    for (const sd of ['r', 'l']) q = B.matchArm(q, sd, contacts);
    q.ch.neck_c7.flex = r1(q.ch.neck_c7.flex); q.ch.head_c1.flex = r1(q.ch.head_c1.flex); q.__cost = s.cost; return q;
  }
  const cradles = () => X.cradleProps(anchors, HEEL_OFF);
  function loop(Ws) {
    const out = { len: [1e9, -1e9], clear: { d: 1e9 } };
    Ws.forEach((W, i) => { for (const s of ['r', 'l']) { const c = heelPoint(W, s), l = V.len(V.sub(c, anchors[s])); out.len = [Math.min(out.len[0], l), Math.max(out.len[1], l)]; const cl = EQ.segmentClear(W, anchors[s], c, 1.2, { skip: /^(foot|toe|shank|calf)_/, n: 16 }); if (cl.d < out.clear.d) out.clear = { d: r1(cl.d), id: cl.id, i }; } });
    out.len = out.len.map(r1); return out;
  }
  return { base, contacts, anchors, Ls, HT, C0, start: s0, bridgeKey, cradles, loop, heelPoint, backLow, headLow, setLegs, SX };
}
/* ---------------- standing with straps in the hands (feet flat and planted) ---------------- */
// stand(opt) -> { contacts, targets, key(spec) }. key({ pitch, drop, rot, flex, sc, legs }) leans the standing body back
// by `pitch` degrees about the ankles (feet world-locked flat), lowers the root by `drop`, turns the spine by `rot`
// degrees (split over three levels; + turns the chest to the right) and refits the leg channels to the leg IK.
// spec.root overrides the root position (e.g. from a solve).
function stand({ width = 26, toeOut = 8 } = {}) {
  const X = require('./gear-g3-bars');
  const st = X.stance({ front: 'l', step: 0, width, drop: 0, toeOut });
  const A = [0, L.ANKLE_H, 0], r0 = st.pose.root.pos.slice();
  function key({ pitch = 0, drop = 0.7, rot = 0, flex = 0, sc = { protract: 4, elevate: 0 }, root = null, neck = 0, legs = null } = {}) {
    const p = clone(st.pose), t = pitch * Math.PI / 180, d = V.sub(r0, A);
    p.root.pos = root ? root.slice() : [r1(A[0] + d[0] * Math.cos(t) - d[1] * Math.sin(t)), r1(A[1] + d[0] * Math.sin(t) + d[1] * Math.cos(t) - drop), 0];
    p.root.rot = { pitch: r1(pitch) };
    p.ch.spine_l5 = { rot: r1(rot * 0.2), flex: r1(flex * 0.3), latFlex: 0 }; p.ch.spine_t12 = { rot: r1(rot * 0.4), flex: r1(flex * 0.35), latFlex: 0 }; p.ch.spine_t6 = { rot: r1(rot * 0.4), flex: r1(flex * 0.35), latFlex: 0 };
    p.ch.neck_c7 = { rot: r1(-rot * 0.25), flex: r1(neck) }; p.ch.head_c1 = { rot: r1(-rot * 0.25), flex: r1(neck * 0.6) };
    p.ch.sc_r = clone(sc.r || sc); p.ch.sc_l = clone(sc.l || sc);
    if (legs) legs(p);
    p.ik = { leg_r: { target: st.targets.r.map(r1), weight: 1 }, leg_l: { target: st.targets.l.map(r1), weight: 1 } };
    return fitLegs(p);
  }
  function fitLegs(p) {
    let q = p;
    for (const s of ['r', 'l']) { q = H.fitLeg(q, s, st.contacts.find((c) => c.id === `leg_${s}`), q.ik[`leg_${s}`].target, { rot: s === 'r' ? -toeOut : toeOut }); delete q.__cost; }
    for (const j of ['hip_r', 'hip_l', 'knee_r', 'knee_l', 'ankle_r', 'ankle_l']) for (const c in q.ch[j]) q.ch[j][c] = r1(L.wrap(q.ch[j][c]));
    return q;
  }
  return { contacts: st.contacts, targets: st.targets, key, fitLegs, pose: st.pose };
}
// left arm channels copied from a FK guess (free arm), wrapped
const setArm = (p, s, sh, el, wr = { pron: 0, flex: 0, dev: 0 }) => { p.ch[`shoulder_${s}`] = { plane: r1(sh[0]), elev: r1(sh[1]), axial: r1(sh[2] || 0) }; p.ch[`elbow_${s}`] = { flex: r1(el) }; p.ch[`wrist_${s}`] = clone(wr); return p; };
// unwrap the unlimited arm channels key to key along `names`, then shift each channel back by whole turns so the keys
// stay inside the schema's [-360, 360]
function unwrapSeq(poses, names) {
  const X = require('./gear-g3-bars');
  for (let i = 1; i < names.length; i++) X.unwrapArms(poses[names[i]], poses[names[i - 1]]);
  for (const [j, c] of [['shoulder_r', 'axial'], ['shoulder_l', 'axial'], ['wrist_r', 'pron'], ['wrist_l', 'pron']]) {
    const vals = names.map((n) => poses[n].ch[j] && poses[n].ch[j][c]).filter((v) => v != null); if (!vals.length) continue;
    const k = Math.round((Math.max(...vals) + Math.min(...vals)) / 2 / 360) * 360;
    if (k) for (const n of names) if (poses[n].ch[j]) poses[n].ch[j][c] = r1(poses[n].ch[j][c] - k);
  }
}
// leanRow post-pass: unwrap the arm channels key to key (so the keys interpolate the short way), then redo the loop
// sampling, strap lengths, ring tilt and strap clearance (own arm skipped). Returns { Ws, strap: [min, max], tilt, sc, grip }.
function relean(res) {
  const X = require('./gear-g3-bars');
  const names = Object.keys(res.poses).filter((k) => /^r\d+$/.test(k)).sort((a, b) => +a.slice(1) - +b.slice(1));
  unwrapSeq(res.poses, names);
  const ex = res.ex, tl = R.buildTimeline(ex), D = ex.timeline.duration, Ws = [];
  for (let i = 0; i <= 160; i++) Ws.push(R.evalPose(L.rig, tl.pose((i / 160) * D), ex.contacts));
  const st = [1e9, -1e9], fv = [1e9, -1e9];
  for (const W of Ws) for (const s of ['r', 'l']) { const q = G.strap(W, s, res.anchors[s]); st[0] = Math.min(st[0], q.len); st[1] = Math.max(st[1], q.len); fv[0] = Math.min(fv[0], q.fromVertical); fv[1] = Math.max(fv[1], q.fromVertical); }
  const tilt = { r: G.ringTiltFit(Ws, 'r', res.anchors.r), l: G.ringTiltFit(Ws, 'l', res.anchors.l) };
  for (const pr of ex.props) if (pr.kind === 'rings' && pr.attach) pr.params.tilt = tilt[pr.attach.joint.slice(-1)].tilt;
  return { Ws, strap: st.map(r1), fromVert: fv.map(r1), tilt, sc: strapsClear(Ws, res.anchors) };
}
const report = (id, fails) => { if (fails.length) { console.error(`FAIL ${id}: ${fails.join('; ')}`); process.exitCode = 1; } };
const zs = () => ({ rot: 0, flex: 0, latFlex: 0 });
const wrapAll = (poses) => { for (const p of Object.values(poses)) for (const j in p.ch) for (const c in p.ch[j]) if (['plane', 'axial', 'pron', 'rot'].includes(c)) p.ch[j][c] = r1(L.wrap(p.ch[j][c])); };

module.exports = { unwrapSeq, stand, setArm, heelBridge, heelPoint, HEEL_OFF, relean, ringHold, NEUTRAL, support, strapsClear, downUp, kfAt, measureFit, report, ease, inv, qa, zs, wrapAll };
