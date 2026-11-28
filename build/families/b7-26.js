// Batch 7 package b7-26 helpers: standing bodyweight arm drills (pec dec, flies, stacked arms, arm crosses), a
// standing module builder with arm-to-body clearance checks, and small shared bits for the push-up variants.
// Conventions (rig v2, right arm; the left arm copies the same channel values and the rig mirrors them):
//   shoulder plane 0 = arm out to the side, 90 = straight forward, > 90 = across the body (limit 140);
//   elev 0 = arm down, 90 = shoulder height, 180 = overhead; axial -90 with the elbow at 90 = forearm pointing up when
//   the arm is out at shoulder height; wrist flex + = palm-side bend. Right side is +z.
const L = require('../lib');
const { R, V, rig, r1, clone } = L;
const H = require('./hips');
const EQ = require('./equip');

/* ---------------- standing base ---------------- */
const ST = L.POSES.standing();
const contacts = ST.contacts;
const base = (() => { let p = clone(ST.pose); for (const s of ['r', 'l']) p = H.fitLeg(p, s, contacts.find((c) => c.id === `leg_${s}`), p.ik[`leg_${s}`].target); return p; })();

// arm spec: { plane, elev, axial, elbow, pron, flex, dev, protract, elevate }
function setArm(p, s, a) {
  p.ch[`shoulder_${s}`] = { plane: r1(a.plane ?? 0), elev: r1(a.elev ?? 6), axial: r1(a.axial ?? 0) };
  p.ch[`elbow_${s}`] = { flex: r1(a.elbow ?? 6) };
  p.ch[`wrist_${s}`] = { pron: r1(a.pron ?? 0), flex: r1(a.flex ?? 0), dev: r1(a.dev ?? 0) };
  p.ch[`sc_${s}`] = { protract: r1(a.protract ?? 0), elevate: r1(a.elevate ?? 0) };
  return p;
}
// pose with right arm spec r and left arm spec l (l defaults to r: symmetric)
function arms(r, l = r, extra = {}) {
  const p = clone(base);
  setArm(p, 'r', r); setArm(p, 'l', l);
  if (extra.neck != null) { p.ch.neck_c7 = { rot: 0, flex: r1(extra.neck) }; p.ch.head_c1 = { rot: 0, flex: r1(extra.head ?? extra.neck) }; }
  return p;
}
const down = { plane: 0, elev: 6, elbow: 8 };
const lerpArm = (a, b, f) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = (a[k] ?? (k === 'elev' ? 6 : 0)) + ((b[k] ?? (k === 'elev' ? 6 : 0)) - (a[k] ?? (k === 'elev' ? 6 : 0))) * f; return o; };

/* ---------------- clearance ---------------- */
const ARM_RX = /^(hand|thumb|forearm|upperarm|biceps|deltoid)_/;
// clearance of one arm's upper arm, forearm and hand from the trunk, head and legs (other arm skipped)
function armBodyClear(W, s) {
  // the upper arm skips its own pec and trap (they attach to it); its shoulder-joint end is skipped too
  const own = new RegExp(`^(hand|thumb|forearm|upperarm|biceps|deltoid)_|^(pecs|traps)_${s}$`);
  const segs = [[W[`shoulder_${s}`].p, W[`elbow_${s}`].p, 4.2, 0.5, own], [W[`elbow_${s}`].p, W[`wrist_${s}`].p, 3.2, 0, ARM_RX], [W[`wrist_${s}`].p, W[`handtip_${s}`].p, 1.8, 0.1, ARM_RX]];
  // the upper arm is soft against the trunk (even the rig's own hanging arm overlaps the ribcage shape by about 2.5 cm),
  // so it is scored 3 cm more leniently than the forearm and hand
  let best = { d: 1e9 };
  segs.forEach(([a0, b, r, from, skip], i) => {
    const a = V.add(a0, V.scale(V.sub(b, a0), from));
    const c = EQ.segmentClear(W, a, b, r, { skip, n: 10 }), d = c.d + (i === 0 ? 3 : 0);
    if (d < best.d) best = { ...c, d, seg: ['upperarm', 'forearm', 'hand'][i] };
  });
  return best;
}
// closest approach of the two forearm/hand segments (capsule surfaces; negative = overlap)
function segDist(a, b, c, d) {
  let best = 1e9;
  for (let i = 0; i <= 12; i++) { const p = V.add(a, V.scale(V.sub(b, a), i / 12)); for (let k = 0; k <= 12; k++) { const q = V.add(c, V.scale(V.sub(d, c), k / 12)); best = Math.min(best, V.len(V.sub(p, q))); } }
  return best;
}
function armArmGap(W) {
  const fr = [W.elbow_r.p, W.wrist_r.p], fl = [W.elbow_l.p, W.wrist_l.p], hr = [W.wrist_r.p, W.handtip_r.p], hl = [W.wrist_l.p, W.handtip_l.p];
  return Math.min(segDist(...fr, ...fl) - 6.4, segDist(...fr, ...hl) - 4.6, segDist(...hr, ...fl) - 4.6, segDist(...hr, ...hl) - 2.6);
}

/* ---------------- module builder ---------------- */
// Build, check and write a standing arm module. poses: name -> pose; keyframes: [{t, pose}].
// opts: { label, armGap: minimum allowed forearm/hand gap (default -1.5 cm: arms may touch), set: (ex, info) => void }
function standModule(meta, poses, keyframes, opts = {}) {
  for (const p of Object.values(poses)) p.ik = clone(base.ik);
  const ex = H.module_(meta, contacts, poses, keyframes);
  const W0 = L.fk(base, contacts), trunk = V.angle(V.sub(W0.neck_c7.p, W0.pelvis.p), [0, 1, 0]);
  ex.checks.measure = { name: 'trunkFlexion', min: Math.max(0, Math.floor(trunk - 3)), max: Math.ceil(trunk + 3) };
  let body = { d: 1e9 }, gap = { d: 1e9 };
  const rep = H.loopReport(ex, { planted: ['leg_r', 'leg_l'], probe: (W, pz, t) => {
    if (Math.round(t * 100) % 2) return;
    for (const s of ['r', 'l']) { const c = armBodyClear(W, s); if (c.d < body.d) body = { d: +c.d.toFixed(2), id: c.id, side: s, t: +t.toFixed(2) }; }
    const g = armArmGap(W); if (g < gap.d) gap = { d: +g.toFixed(2), t: +t.toFixed(2) };
  } });
  const info = { trunk, rep, body, gap, W: (n) => L.fk(poses[n], contacts) };
  if (opts.set) opts.set(ex, info);
  const fails = [];
  if (rep.slide > 0.05) fails.push('feet slide');
  if (rep.floor < -0.5) fails.push('below the floor');
  if (body.d < (opts.bodyMin ?? -0.5)) fails.push(`arm into the body ${JSON.stringify(body)}`);
  if (gap.d < (opts.armGap ?? -1.5)) fails.push(`arms through each other ${JSON.stringify(gap)}`);
  const viol = limitViol(ex);
  if (viol.length) fails.push(`joint limits ${viol.slice(0, 4).join(', ')}`);
  console.log(`${opts.label || meta.exercise.name}: wrote ${L.write(ex)}\n  floor ${r1(rep.floor)} slide ${rep.slide} armBody ${JSON.stringify(body)} armGap ${JSON.stringify(gap)} trunk ${r1(trunk)}`);
  if (fails.length) { console.error(`FAIL: ${fails.join('; ')}`); process.exitCode = 1; }
  return ex;
}
function limitViol(ex) {
  const viol = [];
  for (const [n, p] of Object.entries(ex.poses)) for (const j in p.ch) { const lim = rig.byId[j] && rig.byId[j].limits; if (!lim) continue; for (const c in p.ch[j]) if (lim[c] && (p.ch[j][c] < lim[c][0] - 0.5 || p.ch[j][c] > lim[c][1] + 0.5)) viol.push(`${n}.${j}.${c}=${p.ch[j][c]}`); }
  return viol;
}
// keyframes from [[t, pose], ...]
const keys = (list) => list.map(([t, pose]) => ({ t: +(+t).toFixed(3), pose }));
// phase lookup
const phase = (meta, id) => meta.timeline.phases.find((p) => p.id === id);
// world wrist position relative to the right shoulder, for kinematics text
function wristRel(W, s = 'r') { const S = W[`shoulder_${s}`].p; return V.sub(W[`wrist_${s}`].p, S).map((v) => Math.round(v)); }
const wristGap = (W) => Math.round(V.len(V.sub(W.wrist_r.p, W.wrist_l.p)));

module.exports = { ST, contacts, base, setArm, arms, down, lerpArm, armBodyClear, armArmGap, standModule, limitViol, keys, phase, wristRel, wristGap };

/* ---------------- straight-arm flies ---------------- */
// straight arm at elevation elev and shoulder plane pl, palms forward when open (axial 0) so they face each other in front
const flyArm = (pl, elev, { sq = 0, ...extra } = {}) => ({ plane: pl, elev, axial: 0, elbow: 8, protract: -6 + 14 * Math.max(0, Math.min(1, (pl + 10) / 100)) + sq, elevate: elev > 110 ? 8 : 3, ...extra });
// plane at which the two hands just meet (hand/forearm gap about `gap` cm)
function meetPlane(elev, gap = 0.6, extra = { sq: 3 }) {
  let lo = 40, hi = 138;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; const g = armArmGap(L.fk(arms(flyArm(m, elev, extra)), contacts)); if (g > gap) lo = m; else hi = m; }
  return r1(lo);
}
// standard fly rep: open -> close -> squeeze -> open, with eased in-between keys. openPl / closePl in degrees.
function flyRep(meta, elev, openPl, closePl, { closeName = 'close', returnName = 'return', squeezeName = 'squeeze' } = {}) {
  const poses = {}, kf = [];
  const ease = (f) => f * f * (3 - 2 * f);
  const at = (f) => arms(flyArm(openPl + (closePl - openPl) * f, elev));
  poses.open = at(0); poses.closed = at(1); poses.squeeze = arms(flyArm(closePl, elev, { sq: 3 }));
  const pc = phase(meta, closeName), pr = phase(meta, returnName), ps = phase(meta, squeezeName);
  kf.push([0, 'open'], [pc.start, 'open']);
  for (const f of [0.33, 0.66]) { const n = `in${Math.round(f * 100)}`; poses[n] = at(ease(f)); kf.push([pc.start + (pc.end - pc.start) * f, n]); }
  kf.push([pc.end, 'closed'], [(ps.start + ps.end) / 2, 'squeeze'], [ps.end, 'closed']);
  for (const f of [0.33, 0.66]) kf.push([pr.start + (pr.end - pr.start) * f, `in${Math.round((1 - f) * 100)}`]);
  kf.push([pr.end, 'open'], [meta.timeline.duration, 'open']);
  return { poses, keyframes: keys(kf) };
}
module.exports.flyArm = flyArm; module.exports.meetPlane = meetPlane; module.exports.flyRep = flyRep;

/* ---------------- straight-arm crosses (scissors) ---------------- */
// crossed arms at elevation elev: `top` arm ('r' | 'l') dE degrees higher, both planes `past` degrees beyond the meeting plane
function crossPose(elev, top, { past = 12, dE = 5, meet = null } = {}) {
  const m = meet ?? meetPlane(elev), up = flyArm(m + past, elev + dE, { sq: 2 }), lo = flyArm(m + past, elev - dE, { sq: 2 });
  return top === 'r' ? arms(up, lo) : arms(lo, up);
}
const openPose = (elev, by = 25, meet = null) => arms(flyArm((meet ?? meetPlane(elev)) - by, elev));
module.exports.crossPose = crossPose; module.exports.openPose = openPose;

/* ---------------- arm onto a hand target ---------------- */
const { Q } = L;
const handCenter = (W, s) => V.add(W[`wrist_${s}`].p, Q.rot(W[`wrist_${s}`].q, [1, -8.9, 0]));
const palmOf = (W, s) => Q.rot(W[`wrist_${s}`].q, [1, 0, 0]);
const fingersOf = (W, s) => Q.rot(W[`wrist_${s}`].q, [0, -1, 0]);
// solve side s so its hand centre sits at `center` with the palm normal `palm` and fingers along `fingers` (unit-ish
// world vectors, optional); `elbow` an optional elbow target (weak). Soft joint limits. Returns the pose.
function armToHand(p0, s, { center, palm, fingers, elbow, seeds }) {
  const paths = [`ch.shoulder_${s}.plane`, `ch.shoulder_${s}.elev`, `ch.shoulder_${s}.axial`, `ch.elbow_${s}.flex`, `ch.wrist_${s}.pron`, `ch.wrist_${s}.flex`, `ch.wrist_${s}.dev`];
  const lim = (v, a, b, w = 3) => (v < a ? (a - v) * w : v > b ? (v - b) * w : 0);
  const objs = [
    (W) => V.sub(handCenter(W, s), center).map((v) => v * 4),
    (W) => (palm ? V.sub(palmOf(W, s), V.norm(palm)).map((v) => v * 3) : []),
    (W) => (fingers ? V.sub(fingersOf(W, s), V.norm(fingers)).map((v) => v * 2) : []),
    (W) => (elbow ? V.sub(W[`elbow_${s}`].p, elbow).map((v) => v * 0.3) : []),
    (W, q) => { const sh = q.ch[`shoulder_${s}`], w = q.ch[`wrist_${s}`]; return [lim(sh.plane, -55, 135), lim(sh.elev, 2, 200), lim(q.ch[`elbow_${s}`].flex, 2, 145), lim(w.flex, -75, 70), lim(w.dev, -18, 30), w.flex * 0.03, w.dev * 0.03, sh.axial * 0.005]; },
  ];
  let best = null;
  for (const sd of seeds || [[60, 60, 0, 100, 90, 0, 0], [80, 40, -30, 90, 60, 0, 0], [40, 80, 20, 110, 120, 0, 0], [90, 20, 0, 90, 90, 0, 0]]) {
    const q = clone(p0); setArm(q, s, { ...{ plane: sd[0], elev: sd[1], axial: sd[2], elbow: sd[3], pron: sd[4], flex: sd[5], dev: sd[6] }, protract: q.ch[`sc_${s}`].protract, elevate: q.ch[`sc_${s}`].elevate });
    const r = L.solvePose(q, paths, objs, { iters: 400, contacts });
    if (!best || r.cost < best.cost) best = r;
  }
  const q = best.pose; for (const pth of paths) { const [, j, c] = pth.split('.'); q.ch[j][c] = r1(L.wrap(q.ch[j][c])); }
  const W = L.fk(q, contacts); q.__err = +V.len(V.sub(handCenter(W, s), center)).toFixed(2);
  return q;
}
module.exports.armToHand = armToHand; module.exports.handCenter = handCenter; module.exports.palmOf = palmOf; module.exports.fingersOf = fingersOf;
