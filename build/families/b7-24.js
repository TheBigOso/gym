// Batch 7 package b7-24 helpers: body-weight calf and shin work (calf raises with arm drills, wall-sit heel lifts,
// wall-supported tibialis raises, a slow single-leg calf raise) plus a few upper-back drills.
//  - toesUp(): ankle IK target + foot rotation that keep the lowest point of the rigid foot shape at a fixed x on the
//    floor for a toes-up pitch (the heel rolls like the real heel does); the counterpart of b4-calvesglutes ballPivot
//  - backOf(): rearmost x of a set of rig shapes (where a wall behind the athlete touches)
//  - sampled(): poses and keyframes sampled from a time function (dense keys, so foot arcs and arm drills stay smooth)
//  - legsTo(): fitted leg channels for both leg contacts at their IK targets (stored channels match what is drawn)
//  - wallSit(): the wall squat body (back flat on the wall, thighs level, shins vertical) with heel-raise feet
const L = require('../lib');
const { R, V, Q, rig, r1, clone } = L;
const H = require('./hips');
const F = require('./b4-calvesglutes');

const NOTE = H.NOTE;
const ease = (u) => u * u * (3 - 2 * u);
const shapeOf = (id) => rig.shapes.find((x) => x.id === id);
const rearOf = (W, id) => { const g = R.shapeWorld(W, shapeOf(id)); return g.kind === 'capsule' ? Math.min(g.a[0] - g.r[0], g.b[0] - g.r[1]) : g.c[0] - Math.hypot(g.axes[0][0], g.axes[1][0], g.axes[2][0]); };
const BACK_IDS = () => rig.shapes.filter((s) => /^(buttock|traps|chest|ribcage|abdomen|pelvis|lats|spine|back|head|neck)/.test(s.id)).map((s) => s.id);
const backOf = (W, ids = BACK_IDS()) => { let m = 1e9, id = null; for (const s of ids) { const x = rearOf(W, s); if (x < m) { m = x; id = s; } } return { x: m, id }; };

// Toes-up foot: solve the ankle target so the foot shape's lowest point sits at x = heelX (y 0.1) for pitch (deg, < 0 = toes up)
function toesUp(st, s, pitch, heelX, z, yaw = 0) {
  const rot = H.footQ(pitch, yaw), c = H.legC(s, { rot, id: `tu_${s}` });
  const res = (x) => { const p = clone(st); p.ik = { [c.id]: { target: [x[0], x[1], z], weight: 1 } }; const lp = H.lowPoint(L.fk(p, [c]), `foot_${s}`); return [(lp[0] - heelX) * 3, (lp[1] - 0.1) * 3]; };
  const x = R.solveLM([heelX + 4.5, L.ANKLE_H + 1], res, { iters: 300 }).x;
  return { target: [+x[0].toFixed(2), +x[1].toFixed(2), z], handRot: H.qArr(rot) };
}
const heelXOf = (W, s) => H.lowPoint(W, `foot_${s}`)[0];
// Toes-up about a heel point: the foot turns about the sole point LX cm behind the ankle (foot frame), then the ankle is
// lifted or dropped so the lowest point of the foot shape stays on the floor (y 0, as the flat foot). pitch < 0 = toes up.
const FOOT = shapeOf('foot_r');
const soleY = (lx) => FOOT.c[1] - FOOT.r[1] * Math.sqrt(Math.max(0, 1 - ((lx - FOOT.c[0]) / FOOT.r[0]) ** 2));
function heelPivot(ankle0, yaw, LX = -2) {
  const P_LOCAL = [LX, soleY(LX), 0], P = V.add(ankle0, Q.rot(H.footQ(0, yaw), P_LOCAL));
  // lowest point of the foot ellipsoid for an ankle position A and foot rotation q (no IK needed)
  const lowY = (A, q) => { const c = V.add(A, Q.rot(q, FOOT.c)); let s2 = 0; for (let i = 0; i < 3; i++) { const e = [0, 0, 0]; e[i] = FOOT.r[i]; s2 += Q.rot(q, e)[1] ** 2; } return c[1] - Math.sqrt(s2); };
  const memo = new Map();
  const ankleFor = (pitch) => {
    const k = pitch.toFixed(3); if (memo.has(k)) return memo.get(k).slice();
    const q = H.footQ(pitch, yaw), A = V.sub(P, Q.rot(q, P_LOCAL));
    for (let i = 0; i < 3; i++) A[1] -= lowY(A, q);
    const out = A.map((v) => +v.toFixed(3)); memo.set(k, out); return out.slice();
  };
  return { P, ankleFor, rotFor: (pitch) => H.qArr(H.footQ(pitch, yaw)) };
}

// Fit both legs' channels to their contact targets (contacts named leg_r / leg_l, or given ids)
function legsTo(p, contacts, { ids = ['leg_r', 'leg_l'], toe = 5 } = {}) {
  let q = p;
  for (const id of ids) { const s = id.endsWith('_r') ? 'r' : 'l', k = p.ik[id]; if (!k || (k.weight ?? 1) < 0.5) continue; q = H.fitLeg(q, s, contacts.find((c) => c.id === id), k.target, { handRot: k.handRot, rot: s === 'r' ? -toe : toe }); delete q.__cost; }
  for (const j of ['hip_r', 'hip_l', 'knee_r', 'knee_l', 'ankle_r', 'ankle_l']) if (q.ch[j]) for (const c in q.ch[j]) q.ch[j][c] = r1(L.wrap(q.ch[j][c]));
  return q;
}
// Root height that gives leg `s` a knee flexion of `knee` (IK legs)
function rootFor(p, contacts, knee = 4, s = 'r', lo = 60, hi = 110) {
  let a = lo, b = hi;
  for (let i = 0; i < 45; i++) { const y = (a + b) / 2; p.root.pos[1] = y; if (H.kneeOf(L.fk(p, contacts), s) > knee) a = y; else b = y; }
  p.root.pos[1] = +((a + b) / 2).toFixed(2);
  return p;
}
// Dense sampling: times 0..D every dt (plus extra times), poses from fn(t) -> pose; names k0..kN
function sampled(D, dt, fn, extra = []) {
  const ts = new Set(); for (let t = 0; t <= D + 1e-9; t += dt) ts.add(+t.toFixed(3)); ts.add(+D.toFixed(3)); extra.forEach((t) => ts.add(+t.toFixed(3)));
  const times = [...ts].sort((a, b) => a - b), poses = {}, keyframes = [];
  const cache = new Map();
  times.forEach((t, i) => { const p = fn(t), key = JSON.stringify(p); let name = cache.get(key); if (!name) { name = `k${i}`; poses[name] = p; cache.set(key, name); } keyframes.push({ t, pose: name }); });
  return { poses, keyframes };
}
// Calf raise pitch over time: hold, eased rise, hold, eased lower, rest (seconds)
const raiseCurve = (top, { t0 = 0.8, t1 = 1.8, t2 = 2.6, t3 = 4.4 } = {}) => (t) => {
  if (t <= t0 || t >= t3) return 0;
  if (t < t1) return top * ease((t - t0) / (t1 - t0));
  if (t <= t2) return top;
  return top * (1 - ease((t - t2) / (t3 - t2)));
};
// Standing two-foot heel raise pose for a pitch: ball pivots for both feet, body rides forward over the balls a little
function twoFootRaise({ TOE = 5, HALF = 9.5 } = {}) {
  const st = L.POSES.standing({ stance: HALF, toeOut: TOE }).pose;
  const yaw = (s) => (s === 'r' ? -TOE : TOE);
  const contacts = ['r', 'l'].map((s) => H.legC(s, { rot: H.footQ(0, yaw(s)) }));
  const ball = { r: F.ballPivot([0, L.ANKLE_H, HALF], -TOE), l: F.ballPivot([0, L.ANKLE_H, -HALF], TOE) };
  const memo = new Map();
  function legsAt(pitch, top) {
    const k = pitch.toFixed(3); if (memo.has(k)) return clone(memo.get(k));
    const p = clone(st), f = top ? pitch / top : 0;
    p.ik = {}; for (const s of ['r', 'l']) p.ik[`leg_${s}`] = { target: ball[s].ankleFor(pitch), weight: 1, handRot: ball[s].rotFor(pitch) };
    p.root.pos = [+(p.ik.leg_r.target[0] + 2.5 * f).toFixed(2), 90, 0]; p.root.rot = { pitch: r1(-1.5 * f) };
    Object.assign(p.ch, { spine_l5: { rot: 0, flex: 0, latFlex: 0 }, spine_t12: { rot: 0, flex: 0, latFlex: 0 }, spine_t6: { rot: 0, flex: 0, latFlex: 0 } });
    p.ch.neck_c7 = { rot: 0, flex: r1(0.6 * f) }; p.ch.head_c1 = { rot: 0, flex: r1(0.7 * f) };
    rootFor(p, contacts, 4);
    const q = legsTo(p, contacts, { toe: TOE });
    memo.set(k, clone(q));
    return q;
  }
  return { st, contacts, ball, legsAt, TOE, HALF };
}
// Wall sit: pelvis fixed, back on the wall, thighs about level, shins vertical with the feet flat.
// heel(s) = heel-up pitch of each foot (ball pivots). Arms: hands resting on the thighs (FK) unless armsFn given.
function wallSit({ TOE = 5, HALF = 11, HIP = 88, KNEE = 88 } = {}) {
  const st = L.POSES.standing({ stance: HALF, toeOut: TOE }).pose;
  const yaw = (s) => (s === 'r' ? -TOE : TOE);
  const contacts = ['r', 'l'].map((s) => H.legC(s, { rot: H.footQ(0, yaw(s)) }));
  const base = clone(st);
  base.root.pos = [0, 60, 0]; base.root.rot = { pitch: 0 };
  Object.assign(base.ch, { spine_l5: { rot: 0, flex: 0, latFlex: 0 }, spine_t12: { rot: 0, flex: 0, latFlex: 0 }, spine_t6: { rot: 0, flex: 0, latFlex: 0 }, neck_c7: { rot: 0, flex: 0 }, head_c1: { rot: 0, flex: 0 } });
  for (const s of ['r', 'l']) { base.ch[`hip_${s}`] = { flex: HIP, abd: 4, rot: 0 }; base.ch[`knee_${s}`] = { flex: KNEE }; base.ch[`ankle_${s}`] = { dorsi: 0 }; }
  const W0 = L.fk(base);
  base.root.pos[1] = r1(base.root.pos[1] - (W0.ankle_r.p[1] - L.ANKLE_H));
  const W1 = L.fk(base), A = { r: W1.ankle_r.p.map((v) => +v.toFixed(2)), l: W1.ankle_l.p.map((v) => +v.toFixed(2)) };
  A.r[1] = A.l[1] = L.ANKLE_H;
  const ball = { r: F.ballPivot(A.r, yaw('r')), l: F.ballPivot(A.l, yaw('l')) };
  const memo = new Map();
  function at(pr, pl) {
    const k = `${pr.toFixed(3)}|${pl.toFixed(3)}`; if (memo.has(k)) return clone(memo.get(k));
    const p = clone(base);
    p.ik = { leg_r: { target: ball.r.ankleFor(pr), weight: 1, handRot: ball.r.rotFor(pr) }, leg_l: { target: ball.l.ankleFor(pl), weight: 1, handRot: ball.l.rotFor(pl) } };
    const q = legsTo(p, contacts, { toe: TOE });
    thighHands(q, contacts);
    memo.set(k, clone(q));
    return q;
  }
  return { base, contacts, ball, at, A };
}
// Hands resting on the front of the thighs just above the knees (FK arms solved onto the thigh top, palms down)
function thighHands(q, contacts, { back = 12, lift = 1.5 } = {}) {
  const W = L.fk(q, contacts);
  for (const s of ['r', 'l']) {
    const K = W[`knee_${s}`].p, Hp = W[`hip_${s}`].p, d = V.norm(V.sub(Hp, K));
    const tgt = V.add(V.add(K, V.scale(d, back)), [0, 7.5 + lift, 0]);
    const p2 = L.solvePose(q, [`ch.shoulder_${s}.plane`, `ch.shoulder_${s}.elev`, `ch.shoulder_${s}.axial`, `ch.elbow_${s}.flex`, `ch.wrist_${s}.flex`], [L.obj.at(`wrist_${s}`, tgt, 3),
      (Wx) => [(Q.rot(Wx[`wrist_${s}`].q, [0, 1, 0])[1] + 0.2) * 0, (V.sub(Wx[`elbow_${s}`].p, Wx[`shoulder_${s}`].p)[2] * (s === 'r' ? 1 : -1) - 8) * 0.2],
      L.obj.reg(`ch.shoulder_${s}.axial`, 0, 0.02), L.obj.reg(`ch.wrist_${s}.flex`, 0, 0.05)], { iters: 300 }).pose;
    for (const j of [`shoulder_${s}`, `elbow_${s}`, `wrist_${s}`]) q.ch[j] = p2.ch[j];
  }
  for (const s of ['r', 'l']) { if (!q.ch[`wrist_${s}`]) q.ch[`wrist_${s}`] = {}; q.ch[`wrist_${s}`].pron = q.ch[`wrist_${s}`].pron ?? 0; q.ch[`wrist_${s}`].dev = q.ch[`wrist_${s}`].dev ?? 0; for (const j of [`shoulder_${s}`, `elbow_${s}`, `wrist_${s}`]) for (const c in q.ch[j]) q.ch[j][c] = r1(q.ch[j][c]); }
  return q;
}
// Minimum distance between the hand/forearm shapes and the thigh shapes (rough FK arm vs leg check), via shape centres
const limitScan = (ex) => { const out = []; for (const [n, p] of Object.entries(ex.poses)) for (const j in p.ch) { const lim = rig.byId[j] && rig.byId[j].limits; if (!lim) continue; for (const c in p.ch[j]) if (lim[c] && (p.ch[j][c] < lim[c][0] - 0.5 || p.ch[j][c] > lim[c][1] + 0.5)) out.push(`${n}.${j}.${c}=${p.ch[j][c]}`); } return out; };
function guard(label, rep, extra = []) {
  const bad = [...limitScan(rep.ex || { poses: {} }), ...extra.filter(Boolean)];
  if (rep.floor != null && rep.floor < -0.5) bad.push(`floor ${rep.floor} (${rep.floorAt})`);
  if (bad.length) { console.error(`FAIL ${label}: ${bad.slice(0, 6).join('; ')}`); process.exitCode = 1; }
}
module.exports = { NOTE, ease, rearOf, backOf, toesUp, heelXOf, heelPivot, legsTo, rootFor, sampled, raiseCurve, twoFootRaise, wallSit, thighHands, limitScan, guard };
