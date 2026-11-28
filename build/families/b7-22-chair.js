// Batch 7, package b7-22: chair helpers (a copy of the b7-21 package helpers, kept here so this package does not depend on an unmerged branch).
// Original note: chair exercises (seated leg and trunk work, chair-supported standing work, sit-to-stand).
// Helpers only; reuses the existing families (b5-cablepull seatedBox / leanTo, gear-g3attach meta / handsOn, hips, core-b)
// without changing them. The chair is drawn as two box props: the seat (floor to seat height) and a thin backrest panel.
const L = require('../lib');
const { R, V, Q, rig, r1, clone } = L;
const H = require('./hips');
const B = require('./b5-cablepull');
const G = require('./gear-g3attach');
const K = require('./b4-squats2');

/* ---------------- chair props ---------------- */
// Seat box from the floor to seatH; backrest panel 3 cm thick from the seat top to backTop (height above the floor).
// axis 'x': the backrest is the plane x = backX and the seat lies toward +X from it (sitting facing +X, or a chair standing
// in front of the athlete with its backrest toward them). axis 'z': the backrest is the plane z = backZ and the seat lies
// toward -Z (a chair beside the athlete's left side, backrest toward them); x is the panel centre.
function chair({ axis = 'x', backX = 0, backZ = 0, x = 0, z = 0, seatH = 46, depth = 42, width = 44, backTop = 90, id = 'chair' } = {}) {
  if (axis === 'x') return [
    { id: `${id}_seat`, kind: 'box', center: [r1(backX + 1.5 + depth / 2), 0, z], size: [depth, seatH, width] },
    { id: `${id}_back`, kind: 'box', center: [r1(backX), seatH, z], size: [3, r1(backTop - seatH), width] },
  ];
  return [
    { id: `${id}_seat`, kind: 'box', center: [x, 0, r1(backZ - 1.5 - depth / 2)], size: [width, seatH, depth] },
    { id: `${id}_back`, kind: 'box', center: [x, seatH, r1(backZ)], size: [width, r1(backTop - seatH), 3] },
  ];
}
// Body clearance from a box prop (cm, < 0 = inside), rig shapes sampled as capsule axes / ellipsoid centres with radii.
const BODY = rig.shapes.filter((s) => !/^(eye|brow|nose|ear|jaw)/.test(s.id));
function boxClear(W, box, { skip = null } = {}) {
  const [cx, cy, cz] = box.center, [sx, sy, sz] = box.size, lo = [cx - sx / 2, cy, cz - sz / 2], hi = [cx + sx / 2, cy + sy, cz + sz / 2];
  let best = { d: 1e9 };
  for (const s of BODY) {
    if (skip && skip.test(s.id)) continue;
    const g = R.shapeWorld(W, s), pts = [];
    if (g.kind === 'capsule') { for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push([V.add(g.a, V.scale(V.sub(g.b, g.a), t)), g.r[0] + (g.r[1] - g.r[0]) * t]); } }
    else {
      // ellipsoid: test the extreme point toward the box (closest box point direction)
      const q = g.c.map((v, i) => Math.max(lo[i], Math.min(hi[i], v))), dir = V.sub(q, g.c);
      if (V.len(dir) < 1e-6) { best = { d: -10, id: s.id }; continue; }
      const e = B.extreme(W, s.id, dir); pts.push([e, 0]);
    }
    for (const [p, r] of pts) {
      const q = p.map((v, i) => Math.max(lo[i], Math.min(hi[i], v))), inside = p.every((v, i) => v > lo[i] && v < hi[i]);
      let d;
      if (inside) d = -Math.min(...p.map((v, i) => Math.min(v - lo[i], hi[i] - v))) - r; else d = V.len(V.sub(p, q)) - r;
      if (d < best.d) best = { d: r1(d), id: s.id };
    }
  }
  return best;
}

/* ---------------- seated on the chair ---------------- */
// Sitting near the front half of the seat facing +X, feet flat (legs channel-driven: the floor contacts are solved once
// and stored as channels, so the feet stay exactly where they were placed while nothing moves the pelvis). lean: trunk
// lean (deg, + forward, - back) about the buttocks. Returns { pose, seat, seatPt, base, W }.
function seated({ seatH = 46, stance = 12, lean = 0, footAhead = 6, hipAbd = 6 } = {}) {
  const base = B.seatedBox({ feet: 'floor', seatH, stance, footAhead, hipAbd, seatDepth: 42, seatW: 44 });
  let p = lean ? B.leanTo(base, lean) : clone(base.pose);
  delete p.ik;
  return { pose: p, base, seatPt: base.seatPt, seatH, contacts: base.contacts };
}
// Chair props for a seated pose: seat front edge under the mid-thigh, backrest just behind the body's back at seat
// height (or `backX`).
function seatChair(S, { backX = null, gap = 1.5, backTop = 92 } = {}) {
  const W = L.fk(S.pose);
  let bx = backX;
  if (bx == null) { const back = Math.min(H.lowPoint(W, 'buttock_r')[0] - 10, B.extreme(W, 'pelvis', [-1, 0, 0])[0], B.extreme(W, 'buttock_r', [-1, 0, 0])[0]); bx = r1(back - gap - 1.5); }
  const front = W.hip_r.p[0] + 22, depth = r1(front - bx - 1.5);
  return chair({ axis: 'x', backX: bx, seatH: S.seatH, depth, width: 44, backTop });
}
// Hands on the seat beside the hips (palms down, fingers forward), planted arm contacts with constant targets.
const ARMS = ['r', 'l'].map((s) => H.handC(s, [-1, 0.1, s === 'r' ? 0.5 : -0.5]));
function handsOnSeat(p, S, { back = 4, z = 21 } = {}) {
  const W = L.fk(p), HAND = { r: [r1(W.hip_r.p[0] - back), S.seatH + 2.7, z], l: [r1(W.hip_r.p[0] - back), S.seatH + 2.7, -z] };
  return { pose: G.handsOn(clone(p), ARMS, HAND), HAND };
}
// Put hands at fixed targets on an already-solved pose (same targets every key: arm IK keeps them planted)
function withHands(p, HAND, sc = { protract: 2, elevate: 2 }) { return G.handsOn(clone(p), ARMS, HAND, sc); }

// set a leg by channels
function leg(p, s, hip, knee, { abd = null, rot = null, dorsi = null } = {}) {
  const h = p.ch[`hip_${s}`] || {};
  p.ch[`hip_${s}`] = { flex: r1(hip), abd: r1(abd ?? h.abd ?? 0), rot: r1(rot ?? h.rot ?? 0) };
  p.ch[`knee_${s}`] = { flex: r1(knee) };
  if (dorsi != null) p.ch[`ankle_${s}`] = { dorsi: r1(dorsi) };
  return p;
}
const legOf = (p, s) => ({ hip: clone(p.ch[`hip_${s}`]), knee: p.ch[`knee_${s}`].flex, ankle: clone(p.ch[`ankle_${s}`] || { dorsi: 0 }) });

// Free arm onto a wrist target (lib armToTarget on the right; the left is solved on the mirror image)
// limit-aware right-arm solve (shoulder plane / elev / axial, elbow unless fixed) onto a wrist target
function armToR(p, target, { wrist, guess, axial, flex }) {
  const q0 = clone(p); q0.ch.shoulder_r = { plane: guess[0], elev: guess[1], axial: guess[2] }; q0.ch.wrist_r = clone(wrist);
  const S = L.fk(q0).shoulder_r.p, fl = flex != null ? flex : r1(L.flexFor(Math.min(L.reach(0) - 0.01, V.len(V.sub(target, S)))));
  q0.ch.elbow_r = { flex: fl };
  const paths = ['ch.shoulder_r.plane', 'ch.shoulder_r.elev', 'ch.shoulder_r.axial'];
  const lim = (W, q) => { const sh = rig.byId.shoulder_r.limits, v = q.ch.shoulder_r; return [(Math.max(0, sh.plane[0] + 1 - v.plane) + Math.max(0, v.plane - sh.plane[1] + 1)) * 20, (Math.max(0, sh.elev[0] + 1 - v.elev) + Math.max(0, v.elev - sh.elev[1] + 1)) * 20]; };
  const sol = L.solvePose(q0, paths, [(W) => V.sub(W.wrist_r.p, target).map((v) => v * 3), lim, (W, q) => [(q.ch.shoulder_r.axial - axial) * 0.01, (q.ch.shoulder_r.plane - guess[0]) * 0.002]], { iters: 400 });
  const out = sol.pose; for (const c of ['plane', 'elev', 'axial']) out.ch.shoulder_r[c] = r1(out.ch.shoulder_r[c]);
  return out;
}
function armTo(p, s, target, { wrist = { pron: 0, flex: 0, dev: 0 }, guess = [60, 60, 0], axial = 0, flex = null } = {}) {
  if (s === 'r') return armToR(p, target, { wrist, guess, axial, flex });
  const m = mirror(p), q = armToR(m, [target[0], target[1], -target[2]], { wrist, guess, axial, flex }), out = clone(p);
  for (const j of ['shoulder', 'elbow', 'wrist']) out.ch[`${j}_l`] = clone(q.ch[`${j}_r`]);
  return out;
}
const setArm = (p, s, { plane, elev, axial = 0, elbow = 10, wrist = { pron: 0, flex: 0, dev: 0 } }) => { p.ch[`shoulder_${s}`] = { plane: r1(plane), elev: r1(elev), axial: r1(axial) }; p.ch[`elbow_${s}`] = { flex: r1(elbow) }; p.ch[`wrist_${s}`] = clone(wrist); return p; };
const lerp = (a, b, f) => a + (b - a) * f;
const lerpArm = (a, b, f) => ({ plane: lerp(a.plane, b.plane, f), elev: lerp(a.elev, b.elev, f), axial: lerp(a.axial ?? 0, b.axial ?? 0, f), elbow: lerp(a.elbow ?? 10, b.elbow ?? 10, f), wrist: { pron: lerp(a.pron ?? 0, b.pron ?? 0, f), flex: 0, dev: 0 } });
// spine: total rotation / flexion / side bend spread over L5, T12, T6 (added to the pose's own flexion)
function spine(p, { rot = 0, flex = 0, lat = 0 }, base = p) {
  const sp = { spine_l5: [0.15, 0.3, 0.2], spine_t12: [0.45, 0.4, 0.4], spine_t6: [0.4, 0.3, 0.4] };
  for (const j in sp) { const b = base.ch[j] || {}; p.ch[j] = { rot: r1(rot * sp[j][0]), flex: r1((b.flex || 0) + flex * sp[j][1]), latFlex: r1(lat * sp[j][2]) }; }
  return p;
}

/* ---------------- standing beside a chair, left hand on its backrest ---------------- */
// Standing tall facing +X, feet hip width (legs channel-driven, pelvis fixed), right hand on the hip, left hand resting
// on top of a tall chair's backrest beside the left hip (planted arm contact). Chair seat out to the left (-Z).
const B3 = require('./b3-shoulders');
const ARM_L = H.handC('l', [-1, 0.1, -0.5]);
function standBeside({ stance = 10, toe = 6, knee = 4, backTop = 88, handZ = -42, handX = 4, lean = 0 } = {}) {
  const st = B3.standing({ stance, toe, knee, lean });
  let p = st.pose; delete p.ik;
  const hips = H.handsOnHips(p); for (const j of ['shoulder_r', 'elbow_r', 'wrist_r', 'sc_r']) p.ch[j] = clone(hips.ch[j]);
  const HAND = [handX, backTop + 2.7, handZ];
  p.ch.sc_l = { protract: 2, elevate: 0 };
  p = H.fitArm(p, 'l', ARM_L, HAND, [{ shoulder_l: { plane: -10, elev: 25, axial: 0 }, elbow_l: { flex: 20 }, wrist_l: { pron: 0, flex: -60, dev: 0 } }, { shoulder_l: { plane: 20, elev: 30, axial: 40 }, elbow_l: { flex: 25 }, wrist_l: { pron: 80, flex: -60, dev: 0 } }]);
  const cost = p.__cost; delete p.__cost;
  p.ik = { arm_l: { target: HAND.slice(), weight: 1 } };
  const props = chair({ axis: 'z', x: handX, backZ: handZ, backTop, depth: 42, width: 44 });
  return { pose: p, HAND, contacts: [ARM_L], props, cost, legContacts: st.contacts };
}

/* ---------------- keyframes ---------------- */
const ease = (x) => x * x * (3 - 2 * x);
// Poses from a function poseAt(f) at eased fractions between two times (exclusive of the start)
function sweep(poseAt, name, t0, t1, n, { from = 0, to = 1 } = {}) {
  const poses = {}, kf = [];
  for (let i = 1; i <= n; i++) { const f = from + (to - from) * ease(i / n), k = `${name}${i}`; poses[k] = poseAt(f); kf.push({ t: +(t0 + ((t1 - t0) * i) / n).toFixed(3), pose: k }); }
  return { poses, kf };
}
// Mirror a pose left-right (b4-squats2 mirrorPose; arm contacts keep their ids swapped)
const mirror = (p) => K.mirrorPose(p);

// Rep loop from phase ids: plan = [[upId, holdId, downId, mirrored?], ...]; at(f) gives the right-side pose (f 0 = rest,
// 1 = top). Rest pose 'rest' between reps; mirrored reps use mirror(at(f)). Returns { poses, keyframes }.
function loop(meta, at, plan, { n = 4, holdF = 1.02, rest = null } = {}) {
  const ph = (id) => meta.timeline.phases.find((p) => p.id === id), D = meta.timeline.duration;
  const r0 = rest || at(0), poses = { rest: r0 }, kf = [{ t: 0, pose: 'rest' }];
  plan.forEach(([u, h, d, m], i) => {
    const fn = m ? (f) => mirror(at(f)) : at, tag = `s${i}`;
    kf.push({ t: ph(u).start, pose: 'rest' });
    const a = sweep(fn, `${tag}u`, ph(u).start, ph(u).end, n), b = sweep(fn, `${tag}d`, ph(d).start, ph(d).end, n, { from: 1, to: 0 });
    Object.assign(poses, a.poses, b.poses); delete poses[`${tag}d${n}`];
    poses[`${tag}top`] = fn(1);
    kf.push(...a.kf);
    if (h) { poses[`${tag}hold`] = fn(holdF); kf.push({ t: +((ph(h).start + ph(h).end) / 2).toFixed(3), pose: `${tag}hold` }, { t: ph(h).end, pose: `${tag}top` }); }
    kf.push(...b.kf.map((k, j) => (j === n - 1 ? { t: k.t, pose: 'rest' } : k)));
  });
  kf.push({ t: D, pose: 'rest' });
  const seen = new Set(), out = [];
  for (const k of kf.sort((a, b) => a.t - b.t)) { const key = k.t.toFixed(3); if (seen.has(key)) continue; seen.add(key); out.push(k); }
  for (const p of Object.values(poses)) delete p.__cost;
  return { poses, keyframes: out };
}

/* ---------------- loop scan ---------------- */
function scan(ex, { planted = [], boxes = [], skip = null, probe = null } = {}) {
  const box = { d: 1e9 }, extra = {};
  const rep = H.loopReport(ex, { planted, probe: (W, pz, t, out) => {
    for (const b of boxes) { const c = boxClear(W, b, { skip }); if (c.d < box.d) Object.assign(box, c, { box: b.id, t: +t.toFixed(2) }); }
    if (probe) probe(W, pz, t, extra);
  } });
  return Object.assign(rep, { box, extra });
}
function report(id, rep, fails = []) {
  const f = fails.filter(Boolean);
  if (rep.slide > 0.05) f.push(`planted contacts slide ${rep.slide}`);
  if (rep.floor < -0.5) f.push(`below the floor ${JSON.stringify(rep.floorAt)} ${rep.floor}`);
  if (f.length) { console.error(`FAIL ${id}: ${f.join('; ')}`); process.exitCode = 1; } else console.log(`OK ${id}`);
}

module.exports = { chair, boxClear, seated, seatChair, handsOnSeat, withHands, ARMS, leg, legOf, ease, sweep, mirror, loop, scan, report, armTo, setArm, lerp, lerpArm, spine, standBeside, ARM_L };
