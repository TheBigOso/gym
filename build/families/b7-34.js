// Batch 7 package b7-34 helpers (bodyweight squats, wall sits, pads). Builds on squat.js, hips.js and lib.js without
// changing them.
//  - wallSit(meta, cfg): the bodyweight wall squat (author-bodyweight-wall-squat.js) as a function: stance, toe-out,
//    hold depth and the keyframes are parameters; the wall touches the rearmost back point.
//  - raise(ex, h): lift the whole module by h cm (feet standing on a step, disk or pillow of height h): every root,
//    every IK target and every activation stays the same; the props are added by the caller.
//  - pad(id, x, z, size, shape): a balance pad prop (src/gear/b7-34-pad.js on the 'bosu' kind).
//  - fail(id, list): one gate for the author self-checks.
const L = require('../lib');
const { V, rig, r1, clone } = L;
const F = require('./squat');

const THIGH = V.len(rig.byId.knee_r.offset);
const armsSide = (p) => { for (const s of ['r', 'l']) { p.ch[`shoulder_${s}`] = { plane: 0, elev: 14, axial: 0 }; p.ch[`elbow_${s}`] = { flex: 12 }; p.ch[`wrist_${s}`] = { pron: 0, flex: 0, dev: 0 }; } return p; };
const WALL_KEYS = [{ t: 0, pose: 'stand' }, { t: 1.0, pose: 'stand' }, { t: 1.7, pose: 's33' }, { t: 2.35, pose: 's66' }, { t: 3.0, pose: 'bottom' },
  { t: 4.6, pose: 'bottomSettle' }, { t: 6.2, pose: 'bottom' }, { t: 7.0, pose: 'bottomSettle' }, { t: 8.0, pose: 'bottom' }, { t: 8.75, pose: 'up50' }, { t: 9.5, pose: 'stand' }, { t: 10, pose: 'stand' }];

function wallSit(meta, cfg = {}) {
  const footX = cfg.footX ?? r1(THIGH + 1);
  const res = (cfg.authorFn || F.author)(Object.assign({
    stance: 18.5, toe: 10, footX, rootX: 0, kneeTop: 32, kneeBottom: 90, pitchTop: 0, pitchBottom: 0, backBottom: 0, kneeOut: 0.5,
    spine: { l5: 0, t12: 0, t6: 0 }, armsFn: armsSide, lead: 1.0, settle: 0.25,
    depths: { stand: 0, s33: 0.33, s66: 0.66, bottom: 1, up50: 0.5 }, keyframes: WALL_KEYS,
  }, cfg), meta);
  // wall face just behind the rearmost back point over the loop (rig shapes behind the pelvis and trunk)
  const tl = L.R.buildTimeline(res.ex);
  let back = 1e9;
  for (let i = 0; i <= 200; i++) {
    const W = L.R.evalPose(rig, tl.pose((i / 200) * res.ex.timeline.duration), res.ex.contacts);
    for (const s of rig.shapes) {
      if (!/pelvis|abdomen|chest|rib|traps|buttock|neck|head|hair/.test(s.id)) continue;
      const g = L.R.shapeWorld(W, s), x = g.kind === 'capsule' ? Math.min(g.a[0] - g.r[0], g.b[0] - g.r[1]) : g.c[0] - Math.hypot(g.axes[0][0], g.axes[1][0], g.axes[2][0]);
      back = Math.min(back, x);
    }
  }
  const face = r1(back - 0.3);
  res.wallX = face;
  res.ex.props = [{ id: 'wall', kind: 'wall', center: [r1(face - 5), 0, 0], size: [10, 180, 160] }];
  return res;
}
function raise(ex, h) {
  for (const p of Object.values(ex.poses)) {
    p.root.pos[1] = r1(p.root.pos[1] + h);
    for (const k of Object.values(p.ik || {})) k.target = [k.target[0], r1(k.target[1] + h), k.target[2]];
  }
  return ex;
}
const pad = (id, x, z, size, shape = 'pillow') => ({ id, kind: 'bosu', center: [r1(x), 0, r1(z)], size: size.map(r1), params: { shape } });
function fail(id, list) { const bad = list.filter(Boolean); if (bad.length) { console.error(`FAIL ${id}: ${bad.join('; ')}`); process.exitCode = 1; } }
const setKin = (ex) => (prefix, field, v) => { const k = ex.exercise.kinematics.find((x) => x.measure.startsWith(prefix)); if (k) k[field] = v; };
// joint limits of the stored channels (as verify checks them)
function limits(ex) {
  const viol = [];
  for (const [n, p] of Object.entries(ex.poses)) for (const j in p.ch) { const lim = rig.byId[j] && rig.byId[j].limits; if (!lim) continue; for (const c in p.ch[j]) if (lim[c] && (p.ch[j][c] < lim[c][0] - 0.5 || p.ch[j][c] > lim[c][1] + 0.5)) viol.push(`${n}.${j}.${c}=${p.ch[j][c]}`); }
  return viol;
}
// peak of the module's check measure over the loop, computed as test/verify.mjs does
function peak(ex) {
  const tl = L.R.buildTimeline(ex), ck = ex.checks, W0 = L.R.evalPose(rig, tl.pose(0), ex.contacts); let pk = -1e9, floor = 1e9;
  for (let i = 0; i <= 800; i++) {
    const t = (i / 800) * tl.duration, pose = tl.pose(t), W = L.R.evalPose(rig, pose, ex.contacts), m = ck.measure.name;
    let v;
    if (m === 'kneeFlexion') v = Math.max(L.R.measures(W).knee, 180 - V.angle(V.sub(W.hip_l.p, W.knee_l.p), V.sub(W.ankle_l.p, W.knee_l.p)));
    else if (m === 'hipFlexion') v = Math.max(pose.ch.hip_r?.flex ?? 0, pose.ch.hip_l?.flex ?? 0);
    else if (m === 'trunkFlexion') v = V.angle(V.sub(W.neck_c7.p, W.pelvis.p), [0, 1, 0]);
    else if (m === 'rootTravel') v = V.len(V.sub(W.pelvis.p, W0.pelvis.p));
    else if (m === 'shoulderLineIncl') v = L.R.measures(W).shoulderLineIncl;
    pk = Math.max(pk, v); floor = Math.min(floor, L.shapeMinY(W).y);
  }
  return { peak: +pk.toFixed(1), floor: +floor.toFixed(2) };
}
module.exports = { wallSit, raise, pad, fail, setKin, limits, peak, armsSide, THIGH, WALL_KEYS };

/* ---------------- table (box props) and lean-row authors ---------------- */
// A table whose gripped edge is at x = edgeX (dir 1: the table runs from it toward +X, dir -1: toward -X), top surface at topY: a 3 cm top and four 5 cm legs.
function tableProps({ edgeX, topY, len = 90, width = 100, id = 'table', dir = 1 }) {
  const t = 3, x0 = dir > 0 ? edgeX : edgeX - len, x1 = dir > 0 ? edgeX + len : edgeX, z = width / 2, legH = topY - t;
  const out = [{ id: `${id}_top`, kind: 'box', center: [r1((x0 + x1) / 2), r1(legH), 0], size: [len, t, width] }];
  for (const [n, x] of [['a', x0 + 4], ['b', x1 - 4]]) for (const [m, zz] of [['r', z - 4], ['l', -z + 4]]) out.push({ id: `${id}_leg_${n}${m}`, kind: 'box', center: [r1(x), 0, r1(zz)], size: [5, r1(legH), 5] });
  return out;
}
module.exports.tableProps = tableProps;
