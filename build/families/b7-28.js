// Package b7-28 helpers (body-weight hip work). Small, self-contained:
//   kfAt(meta, [[phaseId, fraction, pose]])  keyframes placed by phase fractions (closes the loop on the first pose)
//   measureFit(ex, name, pad)                 checks.measure around the loop peak (verify's definitions)
//   report(id, fails)                         prints and sets the exit code
//   wrapAll(poses)                            rotations into (-180, 180]
//   mirrorPose                                from b4-squats2 (swap sides, negate z)
//   kinFill(ex, rows)                         sets kinematics rows { prefix: [setup, peak] }
//   wallProp(x)                               a wall whose face is at x (cm)
const L = require('../lib');
const { R, V, r1 } = L;
const { mirrorPose } = require('./b4-squats2');

function kfAt(meta, list) {
  const ph = (id) => { const p = meta.timeline.phases.find((x) => x.id === id); if (!p) throw new Error(`no phase ${id}`); return p; };
  const kf = list.map(([id, f, pose]) => ({ t: +(ph(id).start + (ph(id).end - ph(id).start) * f).toFixed(3), pose }));
  if (kf[0].t > 0) kf.unshift({ t: 0, pose: kf[0].pose });
  if (kf[kf.length - 1].t < meta.timeline.duration) kf.push({ t: meta.timeline.duration, pose: kf[0].pose });
  for (let i = 1; i < kf.length; i++) if (kf[i].t <= kf[i - 1].t) throw new Error(`keyframes not increasing at ${kf[i].t} (${kf[i].pose})`);
  return kf;
}
function measureFit(ex, name, pad = 5) {
  const tl = R.buildTimeline(ex), D = ex.timeline.duration, W0 = R.evalPose(L.rig, tl.pose(0), ex.contacts);
  let peak = -1e9;
  for (let i = 0; i <= 800; i++) {
    const pz = tl.pose((i / 800) * D), W = R.evalPose(L.rig, pz, ex.contacts);
    let v;
    if (name === 'kneeFlexion') v = Math.max(R.measures(W).knee, 180 - V.angle(V.sub(W.hip_l.p, W.knee_l.p), V.sub(W.ankle_l.p, W.knee_l.p)));
    else if (name === 'hipFlexion') v = Math.max(pz.ch.hip_r?.flex ?? 0, pz.ch.hip_l?.flex ?? 0);
    else if (name === 'trunkFlexion') v = V.angle(V.sub(W.neck_c7.p, W.pelvis.p), [0, 1, 0]);
    else if (name === 'rootTravel') v = V.len(V.sub(W.pelvis.p, W0.pelvis.p));
    peak = Math.max(peak, v);
  }
  ex.checks.measure = { name, min: Math.max(name === 'rootTravel' ? 0 : -1e9, Math.floor(peak - pad)), max: Math.ceil(peak + pad) };
  return peak;
}
const report = (id, fails) => { if (fails.length) { console.error(`FAIL ${id}: ${fails.join('; ')}`); process.exitCode = 1; } };
const wrapAll = (poses) => { for (const p of Object.values(poses)) for (const j in p.ch) for (const c in p.ch[j]) if (['plane', 'axial', 'pron', 'rot'].includes(c)) p.ch[j][c] = r1(L.wrap(p.ch[j][c])); };
function kinFill(ex, rows) {
  for (const [prefix, [setup, peak]] of Object.entries(rows)) {
    const k = ex.exercise.kinematics.find((x) => x.measure.startsWith(prefix)); if (!k) throw new Error(`no kinematics row ${prefix}`);
    k.setup = setup; k.peak = peak;
  }
}
const wallProp = (x, z = 0) => ({ id: 'wall', kind: 'wall', center: [r1(x - 5), 0, z], size: [10, 180, 160] });
// rearmost x of the back shapes (cm): where a wall behind the athlete touches
const BACK_IDS = ['buttock_r', 'buttock_l', 'pelvis', 'chest', 'traps_r', 'traps_l', 'ribcage', 'head', 'hair'];
function rearX(W, ids = BACK_IDS) {
  let m = 1e9;
  for (const id of ids) { const g = R.shapeWorld(W, L.rig.shapes.find((x) => x.id === id)); const v = g.kind === 'capsule' ? Math.min(g.a[0] - g.r[0], g.b[0] - g.r[1]) : g.c[0] - Math.hypot(g.axes[0][0], g.axes[1][0], g.axes[2][0]); m = Math.min(m, v); }
  return m;
}
// Wall squat base (squat family): back on a wall, feet a thigh length out, pelvis straight down. cfg: { stance, toe,
// kneeBottom, kneeOut, depths, keyframes, armsFn }. Returns the squat.js result plus the wall face x (touching the
// rearmost back point over the loop poses, 0.3 cm to spare) and the wall prop already placed in ex.props.
function wallSquat(meta, cfg) {
  const F = require('./squat');
  const THIGH = V.len(L.rig.byId.knee_r.offset);
  const armsSide = (p) => { for (const s of ['r', 'l']) { p.ch[`shoulder_${s}`] = { plane: 0, elev: 14, axial: 0 }; p.ch[`elbow_${s}`] = { flex: 12 }; p.ch[`wrist_${s}`] = { pron: 0, flex: 0, dev: 0 }; } return p; };
  const res = F.author(Object.assign({ stance: 18.5, toe: 10, footX: r1(THIGH + 1), rootX: 0, kneeTop: 32, pitchTop: 0, pitchBottom: 0, backBottom: 0, spine: { l5: 0, t12: 0, t6: 0 }, armsFn: armsSide, lead: 1.0 }, cfg), meta);
  let back = 1e9; for (const p of Object.values(res.poses)) back = Math.min(back, rearX(L.fk(p, res.contacts)));
  res.wallX = r1(back - 0.3);
  res.ex.props = [wallProp(res.wallX)];
  return res;
}
// Sandbag resting on the body (src/gear/b7-28-sandbag.js): centre and axis in world (rig) space for a joint-frame offset
const bagAt = (W, joint, offset, axis = [0, 0, 1]) => ({ c: V.add(W[joint].p, L.Q.rot(W[joint].q, offset)), ax: L.Q.rot(W[joint].q, axis) });
const bagProp = ({ joint = 'spine_t6', offset, length = 55, diameter = 22 }) => ({ id: 'sandbag', kind: 'plate', center: [0, 0, 0], size: [length, diameter, diameter], params: { shape: 'sandbag', joint, offset, axis: [0, 0, 1] } });
module.exports = { bagAt, bagProp, rearX, wallSquat, kfAt, measureFit, report, wrapAll, mirrorPose, kinFill, wallProp };
