// Family b8-53 (batch 8): helpers for the package's authors. Most moves here are close relatives of modules already in
// the library, so the authors start from that module's solved poses (read from src/exercises/<id>.json, never edited),
// change the channels that differ (a bent knee, a crossed arm, a twist, a free leg) and re-time them with this
// package's meta phases. Every author then runs the same checks: floor, planted contacts, joint limits, contact-driven
// leg limits, measure band (hips.js loopReport, b6-14 finishChecks / fitMeasure).
const fs = require('fs');
const path = require('path');
const L = require('../lib');
const { R, V, Q, rig, r1, clone } = L;
const H = require('./hips');
const X = require('./b6-14');

const dg = (v) => `≈${Math.round(v)}°`;
const src = (id) => JSON.parse(fs.readFileSync(path.join(__dirname, '../../src/exercises', `${id}.json`), 'utf8'));
const z0 = () => ({ rot: 0, flex: 0, latFlex: 0 });

// keyframes from [pose, phaseId, fraction] triples using the meta phase table ('end' = loop end)
function kf(meta, list) {
  const ph = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, p]));
  return list.map(([pose, id, f]) => {
    if (id === 'end') return { t: meta.timeline.duration, pose };
    if (!ph[id]) throw new Error(`no phase ${id}`);
    return { t: +(ph[id].start + (ph[id].end - ph[id].start) * f).toFixed(3), pose };
  });
}
// rep helper: up/down within one phase pair
const upDown = (up, down, keysUp, keysDown) => [...keysUp.map(([p, f]) => [p, up, f]), ...keysDown.map(([p, f]) => [p, down, f])];

// mirror a pose across the sagittal plane (right <-> left channels; yaw/roll/rot channels flip sign; z flips)
function mirror(p) {
  const q = clone(p);
  if (q.root) {
    q.root.pos = [p.root.pos[0], p.root.pos[1], -p.root.pos[2]];
    const r = q.root.rot || {}; for (const k of ['yaw', 'roll']) if (r[k] != null) r[k] = -r[k];
  }
  for (const j of Object.keys(p.ch)) {
    const m = j.endsWith('_r') ? j.slice(0, -2) + '_l' : j.endsWith('_l') ? j.slice(0, -2) + '_r' : j;
    const c = clone(p.ch[j]);
    if (!/_[rl]$/.test(j)) { if (c.rot != null) c.rot = -c.rot; if (c.latFlex != null) c.latFlex = -c.latFlex; }
    q.ch[m] = c;
  }
  if (p.ik) { q.ik = {}; for (const [k, v] of Object.entries(p.ik)) { const m = k.endsWith('_r') ? k.slice(0, -2) + '_l' : k.endsWith('_l') ? k.slice(0, -2) + '_r' : k; q.ik[m] = { ...clone(v), target: [v.target[0], v.target[1], -v.target[2]] }; } }
  return q;
}
// mirror contacts (pole z, handRot reflected)
function mirrorContacts(cs) {
  return cs.map((c) => {
    const m = clone(c), sw = (s) => (s.endsWith('_r') ? s.slice(0, -2) + '_l' : s.endsWith('_l') ? s.slice(0, -2) + '_r' : s);
    m.id = sw(c.id); m.chain = c.chain.map(sw); m.label = c.label.replace(/Right|Left/, (w) => (w === 'Right' ? 'Left' : 'Right'));
    if (c.pole) m.pole = [c.pole[0], c.pole[1], -c.pole[2]];
    if (c.handRot) m.handRot = Q.mirrorZ ? Q.mirrorZ(c.handRot) : [c.handRot[0], -c.handRot[1], -c.handRot[2], c.handRot[3]];
    return m;
  });
}
const lerp = (a, b, f) => a + (b - a) * f;
// blend two poses channel by channel (root too); ik targets/weights blended
function blend(a, b, f) {
  const p = clone(a);
  p.root.pos = a.root.pos.map((v, i) => r1(lerp(v, b.root.pos[i], f) * 10) / 10);
  const ra = a.root.rot || {}, rb = b.root.rot || {};
  p.root.rot = {}; for (const k of new Set([...Object.keys(ra), ...Object.keys(rb)])) p.root.rot[k] = +lerp(ra[k] || 0, rb[k] || 0, f).toFixed(2);
  for (const j of Object.keys(b.ch)) { if (!a.ch[j]) { p.ch[j] = clone(b.ch[j]); continue; } for (const c of Object.keys(b.ch[j])) p.ch[j][c] = +lerp(a.ch[j][c] ?? 0, b.ch[j][c], f).toFixed(2); }
  if (a.ik || b.ik) { p.ik = {}; for (const k of new Set([...Object.keys(a.ik || {}), ...Object.keys(b.ik || {})])) { const A = (a.ik || {})[k] || (b.ik || {})[k], B = (b.ik || {})[k] || A; p.ik[k] = { target: A.target.map((v, i) => +lerp(v, B.target[i], f).toFixed(2)), weight: +lerp(A.weight ?? 1, B.weight ?? 1, f).toFixed(3) }; } }
  return p;
}
// every root key needs yaw / roll listed when any key rotates in them (missing ones are not interpolated as 0)
function fillRoot(poses) {
  const keys = new Set(); for (const p of Object.values(poses)) for (const k of Object.keys(p.root.rot || {})) keys.add(k);
  for (const p of Object.values(poses)) { p.root.rot = p.root.rot || {}; for (const k of keys) if (p.root.rot[k] == null) p.root.rot[k] = 0; }
}
function build(meta, { contacts = [], poses, list, props }) {
  fillRoot(poses);
  // full wrap first (L.wrap only handles one turn), then the usual leg-angle wrap
  for (const p of Object.values(poses)) for (const j in p.ch) for (const c in p.ch[j]) if (typeof p.ch[j][c] === 'number' && !/^sc_|^spine|^neck|^head/.test(j)) p.ch[j][c] = r1((((p.ch[j][c] % 360) + 540) % 360) - 180);
  X.wrapPoses(poses);
  const ex = H.module_(meta, contacts, poses, kf(meta, list));
  if (props) ex.props = props;
  return ex;
}
// set kinematics rows: rows = { 'Measure prefix': [setup, peak] }
function kin(ex, rows) { const set = H.setKin(ex); for (const [k, [s, p]] of Object.entries(rows)) { set(k, 'setup', s); set(k, 'peak', p); } }
function finish(ex, { planted = ex.checks.plantedContacts || [], measure, pad = 3, extra = [], probe, kinRows } = {}) {
  const id = ex.exercise.id;
  const rep = H.loopReport(ex, { planted, probe });
  if (kinRows) kin(ex, typeof kinRows === 'function' ? kinRows(rep) : kinRows);
  const m = X.fitMeasure(ex, measure || ex.checks.measure.name, pad);
  for (const k of ex.exercise.kinematics) if (!k.setup || !k.peak) extra.push([false, `kinematics row ${k.measure} empty`]);
  console.log(`${ex.exercise.name}: wrote ${L.write(ex)}\n  floor ${rep.floor} at ${JSON.stringify(rep.floorAt)} slide ${rep.slide} measure ${m.toFixed(1)}`);
  X.finishChecks(ex, id, rep);
  const bad = extra.filter(([ok]) => !ok).map(([, msg]) => msg);
  if (bad.length) { console.error(`FAIL ${id}: ${bad.join('; ')}`); process.exitCode = 1; }
  return rep;
}
// min clearance of a set of shapes above the floor over the loop (for free limbs)
function minOver(ex, ids, filter) {
  const tl = R.buildTimeline(ex); let mn = 1e9;
  for (let i = 0; i <= 400; i++) { const t = (i / 400) * tl.duration, pz = tl.pose(t); if (filter && !filter(pz, t)) continue; const W = R.evalPose(rig, pz, ex.contacts); for (const s of ids) mn = Math.min(mn, H.bottomOf(W, s)); }
  return mn;
}
// distance between two shape groups (approx: ellipsoid/capsule sample points) over the loop
const meta = (id) => require(path.join(__dirname, '../meta', `${id}.json`));

module.exports = { L, R, V, Q, rig, r1, clone, H, X, dg, src, z0, kf, upDown, mirror, mirrorContacts, lerp, blend, fillRoot, build, kin, finish, minOver, meta };
// fit a contact-driven leg's channels (handed to FK: weight 0) to objectives, e.g. toe kept on the floor while the heel lifts
function legFit(pose, s, contacts, objs, paths) {
  const p = clone(pose); p.ik[`leg_${s}`].weight = 0;
  return L.solvePose(p, paths || [`ch.hip_${s}.flex`, `ch.hip_${s}.abd`, `ch.knee_${s}.flex`, `ch.ankle_${s}.dorsi`], objs, { contacts }).pose;
}
module.exports.legFit = legFit;
// trunk rotation added to a pose: thoracic-heavy split as author-russian-twist.js (l5 4.4, t12 19.8, t6 19.8 of 44 total),
// head turning with the chest
function twist(p0, deg) {
  const p = clone(p0), k = deg / 44;
  p.ch.spine_l5 = { ...p.ch.spine_l5, rot: r1(4.4 * k) }; p.ch.spine_t12 = { ...p.ch.spine_t12, rot: r1(19.8 * k) }; p.ch.spine_t6 = { ...p.ch.spine_t6, rot: r1(19.8 * k) };
  p.ch.neck_c7 = { ...p.ch.neck_c7, rot: r1(7.9 * k) }; p.ch.head_c1 = { ...p.ch.head_c1, rot: r1(11.9 * k) };
  return p;
}
module.exports.twist = twist;
// One-side archer push-up from a push-up module (src id): hands placed wide (|z| = handZ), the body lowers on the source
// push-up path while shifting toward the right hand by up to dz cm, so the right elbow bends and the left arm straightens
// out to the side. Arms and legs stay IK-planted; returns { poses, contacts, list(phase names), info }.
function archerPush(meta, srcId, { handZ = 40, topFrac = 0.975, botFrac = 0.985 } = {}) {
  const S = src(srcId), P = S.poses, C = S.contacts, LMAX = L.UA + L.FA;
  const path = ['top', 'down1', 'down2', 'down3', 'down4', 'down5', 'bottom'].map((k) => P[k]);
  const along = (u) => { const x = Math.max(0, Math.min(1, u)) * (path.length - 1), i = Math.min(path.length - 2, Math.floor(x)); return blend(path[i], path[i + 1], x - i); };
  const wide = (p0) => { const p = clone(p0); p.ik.arm_r.target[2] = handZ; p.ik.arm_l.target[2] = -handZ; return p; };
  const reachOf = (p, s) => { const W = L.fk(p, C); return V.len(V.sub(W[`shoulder_${s}`].p, p.ik[`arm_${s}`].target)); };
  // start: the first point down the source path where the straight arms reach the wide hands
  let u0 = 0; for (let u = 0; u <= 0.6; u += 0.01) { u0 = u; if (reachOf(wide(along(u)), 'r') <= topFrac * LMAX) break; }
  const FS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1], poses = {}, info = { handZ, u0: +u0.toFixed(2), dz: [] };
  FS.forEach((f, i) => {
    const p = wide(along(u0 + (1 - u0) * f));
    const want = LMAX * (topFrac + (botFrac - topFrac) * f);
    // shift the pelvis toward the right hand (z) and re-seat it (x, y) so the legs keep their reach to the planted feet
    const legR = (q, s) => { const W = L.fk(q, C); return V.len(V.sub(W[`hip_${s}`].p, q.ik[`leg_${s}`].target)); };
    const l0 = { r: legR(p, 'r'), l: legR(p, 'l') };
    const sol = f === 0 ? p : L.solvePose(p, ['root.pos.0', 'root.pos.1', 'root.pos.2', 'root.rot.yaw'], [(W, q) => [
      (V.len(V.sub(W.shoulder_l.p, q.ik.arm_l.target)) - want) * 3, Math.max(0, V.len(V.sub(W.shoulder_r.p, q.ik.arm_r.target)) - botFrac * LMAX) * 5,
      (V.len(V.sub(W.hip_r.p, q.ik.leg_r.target)) - l0.r) * 12, (V.len(V.sub(W.hip_l.p, q.ik.leg_l.target)) - l0.l) * 12, (q.root.pos[1] - p.root.pos[1]) * 2, Math.min(0, L.shapeMinY(W).y + 0.2) * 6]], { contacts: C }).pose;
    info.dz.push(sol.root.pos[2]);
    poses[`a${i}`] = sol;
  });
  const list = [['a0', 'setup', 0], ['a0', 'setup', 1]];
  const n = FS.length - 1;
  for (const [D, U] of [['down1', 'up1'], ['down2', 'up2']]) { FS.slice(1).forEach((f, i) => list.push([`a${i + 1}`, D, f])); for (let i = n - 1; i >= 0; i--) list.push([`a${i}`, U, (n - i) / n]); }
  list.push(['a0', 'end']);
  return { poses, contacts: C, list, props: S.props, info, top: 'a0', bottom: `a${n}` };
}
module.exports.archerPush = archerPush;
