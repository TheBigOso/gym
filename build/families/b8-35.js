// Batch 8, package b8-35: shared helpers for the band arm, row and combo modules of this package. Builds on
// build/families/b7-07.js (keysFor, build, turnTrunk, measureRange), b6-10.js (repKeys, bandCheck, rackAt), b5-bandpush.js
// (band props, staggered stance), b5-bandpull.js (rack pair), b4-shoulders2.js (combine, leftOnHip) and b3-shoulders.js
// (solveArm), without changing them.
//  - rackFront / rackBack / rackSide / rackPair: a rack upright with the band looped round it at a wanted point.
//  - rowAt: right-arm target per fraction f for rows (upper arm swept from U0 to U1, forearm in line with the band).
//  - altTwist: alternating arms with a trunk turn toward the working side (right out and back, then the mirror image).
//  - finish: module from poses and keyframes (derived bodies), band scan, measure range, kinematics rows, write.
//  - autoRows: fills the measured kinematics rows (setup / peak) from the start and peak poses.
const L = require('../lib');
const { V, R, r1, clone } = L;
const H = require('./hips');
const F = require('./b3-shoulders');
const G = require('./b6-10');
const BP = require('./b5-bandpull');
const S2 = require('./b4-shoulders2');
const B5 = require('./b5-bandpush');
const X = require('./b7-07');
const EQ = require('./equip');

const POST = 6;
const ARMJ = ['shoulder', 'elbow', 'wrist', 'sc'];
const ease = G.ease, d0 = G.d0, elbowAng = G.elbowAng;

/* ---------------- racks ---------------- */
// athlete faces +X. Front: upright face toward the athlete at the anchor; the second upright 120 cm away from the midline.
function rackFront([x, y, z]) { const rk = G.rackAt({ x: x + POST / 2, z, y }); return { rack: rk.rack, anchor: rk.anchor }; }
function rackBack([x, y, z]) { const rk = G.rackAt({ x: x - POST / 2, z, y, behind: true }); return { rack: rk.rack, anchor: rk.anchor }; }
// side-on rack: both uprights on the line x, the band on the near upright at z (the other 120 cm farther out)
function rackSide([x, y, z], { hookY = null } = {}) {
  const s = Math.sign(z) || 1, hy = hookY ?? (Math.abs(y - 140) < 25 ? (y > 140 ? y - 40 : y + 40) : 140);
  return { rack: { id: 'rack', kind: 'rack', center: [r1(x), 0, r1(z + s * 60)], size: [0, 230, 120], hookY: r1(hy) }, anchor: [r1(x), r1(y), r1(z)] };
}
// rack centred on the midline in front (or behind) with a band on each upright (anchors at z = +-half)
function rackPair({ x, y, half = 40, behind = false }) {
  const hy = Math.abs(y - 140) < 25 ? (y > 140 ? y - 40 : y + 40) : 140;
  const rk = EQ.rack({ x, z: 0, width: 2 * half, hookY: r1(hy), facing: behind ? 1 : -1, id: 'rack' });
  return { rack: rk.prop, anchor: [r1(x + (behind ? 1 : -1) * POST / 2), r1(y), half] };
}
const bands = (anchor, sides = ['r'], color = B5.COLOR.medium) => B5.bandProps({ anchor, sides, color });

/* ---------------- arm targets ---------------- */
// rows: upper arm from U0 to U1 (world directions from the shoulder), forearm toward the anchor (in line with the band)
function rowAt({ U0, U1, anchor, palm0 = [0, 0, -1], palm1 = null, guess = { plane: 80, elev: 80, axial: 0, flex: 10, pron: 90 }, wElbow = 2, inset = 0.3, flexMix = null }) {
  return (S, f) => {
    const e = ease(f), u = BP.slerp(U0, U1, e), E = V.add(S, V.scale(V.norm(u), L.UA - 0.05));
    let fd = V.norm(V.sub(anchor, E));
    if (flexMix) fd = V.norm(V.add(V.scale(fd, 1 - flexMix(f)), V.scale(flexMix.dir, flexMix(f))));
    const wrist = V.add(E, V.scale(fd, L.FA - inset));
    const palm = palm1 ? V.norm(G.lerp(palm0, palm1, e)) : palm0;
    return { wrist, elbow: E, wElbow, palm, wPalm: 2, guess };
  };
}
// straight-ish arm along a direction swept from D0 to D1 (raises, adductions, pulldowns, flyes), elbow bent `flex`
function sweepAt({ D0, D1, flex = 10, hint0, hint1, palm, guess }) {
  return (S, f) => {
    const e = ease(f), d = BP.slerp(D0, D1, e), wrist = V.add(S, V.scale(d, L.reach(flex)));
    const hint = V.norm(G.lerp(hint0, hint1, e));
    const pm = typeof palm === 'function' ? palm(d, e) : palm;
    return { wrist, elbow: F.elbowFor(S, wrist, hint), wElbow: 1, palm: pm, wPalm: 2, guess };
  };
}

/* ---------------- alternating with a trunk turn ---------------- */
// upper-body mirror image: arms swapped, spine / neck / head rotation and side bend negated (legs untouched)
function mirrorUpper(p) {
  const q = clone(p);
  for (const j of ARMJ) { const a = p.ch[`${j}_r`], b = p.ch[`${j}_l`]; if (b) q.ch[`${j}_r`] = clone(b); if (a) q.ch[`${j}_l`] = clone(a); }
  for (const j of ['spine_l5', 'spine_t12', 'spine_t6', 'neck_c7', 'head_c1']) if (q.ch[j]) { if (q.ch[j].rot != null) q.ch[j].rot = r1(-q.ch[j].rot); if (q.ch[j].latFlex != null) q.ch[j].latFlex = r1(-q.ch[j].latFlex); }
  return q;
}
// opt: { base: {pose, contacts}, spec (X.keysFor spec), twist(f) deg (+ = turn right; 0 at f = 0), FS, props(ctx), rows,
//        planted, minLine, skip, bodyMod(p, f) }
function altTwist(meta, opt) {
  const contacts = opt.base.contacts, FS = opt.FS || [0, 0.2, 0.4, 0.6, 0.8, 1];
  const bodyAt = (f) => { let p = X.turnTrunk(opt.base.pose, opt.twist ? opt.twist(f) : 0); if (opt.bodyMod) p = opt.bodyMod(p, f); return p; };
  const { keys, err } = X.keysFor(bodyAt, contacts, opt.spec, FS, { mirror: false });
  const poses = { rest: S2.combine(keys[0], keys[0], keys[0]) };
  keys.forEach((k, i) => { if (i) { poses[`r${i}`] = S2.combine(k, k, keys[0]); poses[`l${i}`] = mirrorUpper(poses[`r${i}`]); } });
  const ph = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, p])), D = meta.timeline.duration, N = keys.length - 1;
  const name = (s, i) => (i ? `${s}${i}` : 'rest');
  const kf = [{ t: 0, pose: 'rest' }];
  for (const s of ['r', 'l']) {
    const up = ph[s === 'r' ? 'liftR' : 'liftL'], dn = ph[s === 'r' ? 'lowerR' : 'lowerL'];
    kf.push({ t: up.start, pose: 'rest' });
    FS.forEach((f, i) => { if (i) kf.push({ t: +(up.start + (up.end - up.start) * G.inv(f)).toFixed(3), pose: name(s, i) }); });
    for (let i = N - 1; i >= 0; i--) kf.push({ t: +(dn.start + (dn.end - dn.start) * G.inv(1 - FS[i])).toFixed(3), pose: name(s, i) });
  }
  if (kf[kf.length - 1].t < D) kf.push({ t: D, pose: 'rest' });
  const keyframes = []; for (const k of kf) { if (keyframes.length && Math.abs(keyframes[keyframes.length - 1].t - k.t) < 1e-6) { keyframes[keyframes.length - 1] = k; continue; } keyframes.push(k); }
  const W0 = L.fk(poses.rest, contacts), WN = L.fk(poses[`r${N}`], contacts);
  const ctx = { keys, poses, W0, WN, S0: W0.shoulder_r.p, contacts, err };
  return finish(meta, contacts, poses, keyframes, opt.props(ctx), Object.assign({}, opt, { ctx }));
}

/* ---------------- finishing ---------------- */
const rotOf = (p) => ['spine_l5', 'spine_t12', 'spine_t6'].reduce((s, j) => s + ((p.ch[j] && p.ch[j].rot) || 0), 0);
const humElev = G.humElev, trunkV = G.trunkFromVertical;
// fill the empty setup / peak cells of the kinematics rows. ctx: { W0, WN, poses: {p0, pN} or keys, rep }, o.side, o.text
function autoRows(ex, ctx, o = {}) {
  const s = o.side || 'r', W0 = ctx.W0, WN = ctx.WN, rep = ctx.rep || {};
  const p0 = ctx.p0 || (ctx.keys ? ctx.keys[0] : null), pN = ctx.pN || (ctx.keys ? ctx.keys[ctx.keys.length - 1] : null);
  const ph = ex.timeline.phases, txt = o.text || {};
  for (const k of ex.exercise.kinematics) {
    if (txt[k.measure]) { k.setup = txt[k.measure][0]; k.peak = txt[k.measure][1]; continue; }
    if (k.setup && k.peak) continue;
    const m = k.measure;
    if (/^Elbow/.test(m)) { k.setup = d0(elbowAng(W0, s)); k.peak = d0(elbowAng(WN, s)); }
    else if (/^(Upper arm|Arm elevation|Shoulder (flexion|abduction|elevation))/.test(m)) { k.setup = `${d0(humElev(W0, s))} from the trunk`; k.peak = `${d0(humElev(WN, s))} from the trunk`; }
    else if (/^Trunk rotation/.test(m)) { k.setup = p0 ? `${d0(Math.abs(rotOf(p0)))}${rotOf(p0) > 1 ? ' to the right' : rotOf(p0) < -1 ? ' to the left' : ' (square)'}` : 'Square'; k.peak = pN ? `${d0(Math.abs(rotOf(pN)))} ${rotOf(pN) >= 0 ? 'to the right' : 'to the left'} (spine)` : ''; }
    else if (/^Band/.test(m)) { const st = rep.strand || rep.bandLen || [0, 0]; k.setup = `Strand about ${st[0]} cm${o.bandWhere ? `, ${o.bandWhere}` : ''}`; k.peak = `Up to ${st[1]} cm at the end of the pull${rep.line ? `; at least ${r1(rep.line.d)} cm from the body` : ''}`; }
    else if (/^Knee/.test(m)) { k.setup = d0(H.kneeOf(W0, s)); k.peak = d0(Math.max(H.kneeOf(WN, 'r'), H.kneeOf(WN, 'l'))); }
    else if (/^(Trunk|Hip hinge|Body line)/.test(m)) { k.setup = `${d0(trunkV(W0))} from vertical`; k.peak = `${d0(trunkV(WN))} from vertical`; }
    else if (/^Tempo/.test(m)) { k.setup = `Pause ${r1(ph[0].end - ph[0].start)} s`; k.peak = ph.slice(1).map((p) => `${p.label.toLowerCase()} ${r1(p.end - p.start)} s`).join(', '); }
    else throw new Error(`${ex.exercise.id}: no value for kinematics row "${m}"`);
  }
}
// module, props, band scan, measure range, rows, write. opt: { planted, minLine, skip, maxJump, rows(set, ctx), text, side,
// bandWhere, ctx (W0 / WN / keys or p0 / pN), extraCheck(ex, ctx) }
function finish(meta, contacts, poses, keyframes, props, opt = {}) {
  const ex = H.module_(meta, contacts, poses, keyframes);
  ex.props = props;
  const planted = opt.planted || meta.checks.plantedContacts || [];
  const rep = G.bandCheck(meta.exercise.id, ex, { planted, minLine: opt.minLine ?? 0.5, skip: opt.skip, maxJump: opt.maxJump ?? 4 });
  const ctx = Object.assign({ ex, rep }, opt.ctx || {});
  if (opt.extraCheck) opt.extraCheck(ex, ctx);
  const peak = X.measureRange(ex);
  if (opt.rows) opt.rows(G.setter(ex), ctx);
  autoRows(ex, ctx, opt);
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  peak ${peak} ${ctx.err ? 'err ' + JSON.stringify(ctx.err) : ''}\n  ${JSON.stringify(rep)}`);
  return { ex, ctx };
}
// X.build plus the automatic kinematics rows
function build(meta, opt) {
  const rows = opt.rows;
  return X.build(meta, Object.assign({}, opt, { rows: (set, ctx) => { if (rows) rows(set, ctx); autoRows(ctx.ex, Object.assign({ rep: ctx.rep }, ctx), opt); } }));
}

// standing bases
const stagL = (o = {}) => X.staggeredLeft(Object.assign({ front: 22, back: 24, stance: 13, knee: 10 }, o));
const square = (o = {}) => F.standing(Object.assign({ stance: 14, knee: 8 }, o));
function tidy(st, { leftHip = false, head = 2 } = {}) {
  let p = clone(st.pose);
  p.ch.neck_c7 = { rot: 0, flex: 0 }; p.ch.head_c1 = { rot: 0, flex: head };
  if (leftHip) p = S2.leftOnHip(p);
  return { pose: p, contacts: st.contacts };
}

// re-solve both arms of a pose with the same wrist and elbow points but a new palm direction (right solved, left mirrored)
function rePalm(pose, contacts, palm, guess) {
  const W = L.fk(pose, contacts);
  const q = F.solveArm(pose, { wrist: W.wrist_r.p, elbow: W.elbow_r.p, wElbow: 3, palm, wPalm: 4, guess: guess || F.armGuess(pose) });
  const err = q.__err; F.mirrorArm(q); q.ch.sc_l = clone(pose.ch.sc_l); q.ch.sc_r = clone(pose.ch.sc_r);
  return { pose: q, err };
}

module.exports = { POST, rackFront, rackBack, rackSide, rackPair, bands, rowAt, sweepAt, mirrorUpper, altTwist, finish, build, autoRows, rotOf, stagL, square, tidy, rePalm, ease, d0, elbowAng, humElev, trunkV };

// Sitting tall on a box (top 45 cm), feet flat on the floor (planted leg contacts): F.seated (upright, 88 degrees) with the
// bench swapped for a box under the pelvis. Returns { pose, contacts, seat }.
function boxSeat({ leftHip = true } = {}) {
  const s = F.seated({ angle: 88 });
  let p = clone(s.pose); p.ch.neck_c7 = { rot: 0, flex: 0 }; p.ch.head_c1 = { rot: 0, flex: 2 };
  if (leftHip) p = S2.leftOnHip(p);
  return { pose: p, contacts: s.contacts, seat: { id: 'seat', kind: 'box', center: [4, 0, 0], size: [36, 45, 38] } };
}
module.exports.boxSeat = boxSeat;

// Three-point plank with the right arm free (b8-35 planks): base = an authored plank pose with the arm_r contact released;
// the straight right arm sweeps D0 -> Dmid -> D1 (forward toward the band, out to the side above the floor, back beside the
// hip), elbow bent `flex`.
function plankBase(src, poseName = 'plank') {
  const p = clone(src.poses[poseName]); p.ik.arm_r = Object.assign({}, p.ik.arm_r, { weight: 0 });
  return { pose: p, contacts: clone(src.contacts) };
}
function sweep3At({ D0, Dm, D1, flex = 12, hint = [-0.2, 1, 0], palm = [-0.6, -0.8, 0], guess }) {
  return (S, f) => {
    const e = ease(f), d = e < 0.5 ? BP.slerp(D0, Dm, e * 2) : BP.slerp(Dm, D1, e * 2 - 1), wrist = V.add(S, V.scale(d, L.reach(flex)));
    return { wrist, elbow: F.elbowFor(S, wrist, V.norm(hint)), wElbow: 1, palm: V.norm(palm), wPalm: 1.5, guess };
  };
}
module.exports.plankBase = plankBase; module.exports.sweep3At = sweep3At;

/* ---------------- combination moves on authored bodies ---------------- */
const B740 = require('./b7-40');
const mz = (p) => [p[0], p[1], -p[2]];
// solve one arm of `pose` onto a solveArm target object (world). side 'l' works on the mirror image (b7-40 mirrorPose).
function solveSide(pose, side, t) {
  if (side === 'r') { const q = F.solveArm(pose, t); const e = q.__err; delete q.__err; q.__e = e; return q; }
  const mt = Object.assign({}, t, { wrist: mz(t.wrist) });
  if (t.elbow) mt.elbow = mz(t.elbow);
  if (t.palm) mt.palm = mz(t.palm);
  const q = F.solveArm(B740.mirrorPose(pose), mt); const e = q.__err; delete q.__err;
  const out = B740.mirrorPose(q); out.__e = e; return out;
}
// row keys on a fixed body pose: the arm of `side` from its current upper-arm direction (or U0) to U1, forearm toward
// `anchor` (world; a point or W => point). Returns [pose at each FS].
function rowKeys(body, contacts, side, { U1, anchor, FS = [0, 0.2, 0.4, 0.6, 0.8, 1], U0 = null, palm0 = [0, 0, -1], palm1 = null, guess, sc = null }) {
  const W = L.fk(body, contacts), S = W[`shoulder_${side}`].p, u0 = U0 || V.norm(V.sub(W[`elbow_${side}`].p, S));
  const A = typeof anchor === 'function' ? anchor(W) : anchor;
  const keys = []; let g = guess;
  for (const f of FS) {
    let p = clone(body);
    if (sc) p.ch[`sc_${side}`] = sc(f);
    const Sx = L.fk(p, contacts)[`shoulder_${side}`].p;
    // work in the right-side frame for the target maths (mirror for the left), then solve on that side
    const m = side === 'l' ? mz : (v) => v;
    const t = rowAt({ U0: m(u0), U1: m(U1), anchor: m(A), palm0: m(palm0), palm1: palm1 ? m(palm1) : null, guess: g })(m(Sx), f);
    const tw = { wrist: m(t.wrist), elbow: m(t.elbow), wElbow: t.wElbow, palm: m(t.palm), wPalm: t.wPalm, guess: g };
    const q = solveSide(p, side, tw);
    const ch = q.ch[`shoulder_${side}`], el = q.ch[`elbow_${side}`], wr = q.ch[`wrist_${side}`];
    g = { plane: ch.plane, elev: ch.elev, axial: ch.axial, flex: el.flex, pron: wr.pron };
    keys.push(q);
  }
  return keys;
}
// keyframes of `src` between t0 and t1 mapped linearly onto [d0, d1] (the end points included)
function retime(kfs, t0, t1, d0, d1) { return kfs.filter((k) => k.t >= t0 - 1e-6 && k.t <= t1 + 1e-6).map((k) => ({ t: +(d0 + (k.t - t0) * (d1 - d0) / (t1 - t0)).toFixed(3), pose: k.pose })); }
function joinKf(...lists) { const out = []; for (const k of lists.flat()) { if (out.length && Math.abs(out[out.length - 1].t - k.t) < 1e-3) { out[out.length - 1] = k; continue; } out.push(k); } return out; }
const ph = (meta) => Object.fromEntries(meta.timeline.phases.map((p) => [p.id, [p.start, p.end]]));
const cleanE = (poses) => { for (const p of Object.values(poses)) delete p.__e; return poses; };
module.exports = Object.assign(module.exports, { solveSide, rowKeys, retime, joinKf, ph, cleanE, mz });
