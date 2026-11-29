// Package b8-49 helpers (suspension straps, rings, stability and medicine balls). Units: cm, world axes (+X forward,
// +Y up, +Z the figure's right). Builds on b7-17.js (leanRowX), b7-18.js (ring holds, heel cradles) and
// gear-g3-bars.js (feet in cradles).
//
// API:
//   armPath({ reach(f), dir(f, d0) })   leanRowX solveKey: the grip sits reach(f) from the right shoulder along dir(f)
//                                       (trunk frame [u toward the head, n out of the chest, z right]; d0 = where the
//                                       arm points at the anchor at the start); each key's body angle is found so the
//                                       grip lies on its strap sphere
//   cradleKey(RP, p, opt)               feet-in-cradles plank (gear-g3-bars.js ringPlank RP): solve `paths` (default
//                                       root x / y / pitch) so the arms reach the planted hands at elbow flex opt.elbow,
//                                       the shoulders sit opt.offX ahead of the wrists and the cradles of opt.sides sit
//                                       on their strap spheres; arms then matched to the hand targets
//   slerp(a, b, f), unit(v)
const L = require('../lib');
const { V, clone } = L;

const unit = (v) => { const l = V.len(v); return l > 1e-9 ? V.scale(v, 1 / l) : [0, 0, 0]; };
const slerp = (a, b, f) => { a = unit(a); b = unit(b); const om = Math.acos(Math.max(-1, Math.min(1, V.dot(a, b)))); if (om < 1e-6) return a; const sn = Math.sin(om); return unit(V.add(V.scale(a, Math.sin((1 - f) * om) / sn), V.scale(b, Math.sin(f * om) / sn))); };

function armPath({ reach, dir }) {
  const frame = (W) => { const u = unit(V.sub(W.neck_c7.p, W.pelvis.p)), n = unit(V.cross(u, [0, 0, 1])); return { u, n }; };
  const world = (W, d) => { const { u, n } = frame(W); return unit(V.add(V.scale(u, d[0]), V.add(V.scale(n, d[1]), [0, 0, d[2]]))); };
  let d0 = null;
  return (f, c) => {
    const bodyF = (a) => { const p = c.bodyAt(a); p.ch.sc_r = c.sc(f); p.ch.sc_l = clone(p.ch.sc_r); return L.fk(p, c.contacts); };
    if (!d0) { const W = bodyF(c.alphaB), w = unit(V.sub(c.anchor, W.shoulder_r.p)), { u, n } = frame(W); d0 = unit([V.dot(w, u), V.dot(w, n), w[2]]); }
    const d = unit(dir(f, d0)), r = reach(f);
    const err = (a) => { const W = bodyF(a); return V.len(V.sub(V.add(W.shoulder_r.p, V.scale(world(W, d), r)), c.anchor)) - c.Ls; };
    let lo = Math.min(c.alphaB, c.alphaT) - 20, hi = Math.max(c.alphaB, c.alphaT) + 20; const sLo = Math.sign(err(lo));
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (Math.sign(err(m)) === sLo) lo = m; else hi = m; }
    const alpha = (lo + hi) / 2, W = bodyF(alpha);
    return { alpha, g: V.add(W.shoulder_r.p, V.scale(world(W, d), r)), err: err(alpha) };
  };
}

function cradleKey(RP, p0, { paths = ['root.pos.0', 'root.pos.1', 'root.rot.pitch'], elbow = 6, offX = 0, sides = ['r', 'l'], extra = [], iters = 600 } = {}) {
  const X = require('./gear-g3-bars'), FP = require('./b4-floorpush');
  const p = clone(p0); delete p.ik; delete p.__cost;
  const reach = L.reach(elbow);
  const s = L.solvePose(p, paths, [(W) => [(V.len(V.sub(W.shoulder_r.p, RP.WR)) - reach) * 4], (W) => [(W.shoulder_r.p[0] - RP.WR[0] - offX) * 2], ...sides.map((sd) => (W) => [(V.len(V.sub(X.cradlePoint(W, sd), RP.anchors[sd])) - RP.Ls) * 3]), ...extra], { iters });
  let q = s.pose; q.ik = { arm_r: { target: RP.WR.slice(), weight: 1 }, arm_l: { target: RP.WL.slice(), weight: 1 } };
  for (const sd of ['r', 'l']) q = FP.matchArm(q, sd, RP.contacts);
  q.__cost = s.cost; return q;
}
// shared loop check for the cradle planks: strap length, strap clearance, hand slide, floor, chest height
function cradleCheck(ex, RP, { sides = ['r', 'l'], n = 200 } = {}) {
  const X = require('./gear-g3-bars'), H = require('./hips'), FP = require('./b4-floorpush'), EQ = require('./equip');
  const tl = L.R.buildTimeline(ex), D = ex.timeline.duration, Ws = [];
  for (let i = 0; i <= n; i++) Ws.push(L.R.evalPose(L.rig, tl.pose((i / n) * D), ex.contacts));
  const out = { len: [1e9, -1e9], clear: { d: 1e9 } };
  Ws.forEach((W, i) => { for (const sd of sides) { const c = X.cradlePoint(W, sd), l = V.len(V.sub(c, RP.anchors[sd])); out.len = [Math.min(out.len[0], l), Math.max(out.len[1], l)]; const cl = EQ.segmentClear(W, RP.anchors[sd], c, 1.2, { skip: /^(foot|toe|shank|calf)_/, n: 16 }); if (cl.d < out.clear.d) out.clear = { d: +cl.d.toFixed(1), id: cl.id, i }; } });
  const rep = H.loopReport(ex, { planted: ['arm_r', 'arm_l'] });
  const chestLow = Math.min(...Ws.map((W) => FP.chestMinY(W)));
  const fails = [];
  if (out.len[1] - out.len[0] > 1.5) fails.push(`foot straps change length ${(out.len[1] - out.len[0]).toFixed(1)}`);
  if (out.clear.d < 0) fails.push(`foot strap through the body ${JSON.stringify(out.clear)}`);
  if (rep.slide > 0.05) fails.push(`hands slide ${rep.slide}`);
  if (rep.floor < -0.5 || chestLow < 1) fails.push(`floor ${rep.floor} chest ${chestLow.toFixed(1)}`);
  return { Ws, cl: out, rep, chestLow, fails };
}


/* ---------------- prone over a stability ball ---------------- */
// proneBall({ d, x, on, pitch0, hip0, feetZ, extra, paths }) -> { pose, ball } : face down (head toward +X) with the
// shape `on` (default 'abdomen') resting on top of a floor ball of diameter d at x; the other trunk and thigh shapes stay
// out of it. Solves root x / y / pitch and both hip flexions (equal) so the toes rest on the floor, plus `extra`
// objectives. Arms are left as given in the base.
const TRUNK = ['pelvis', 'buttock_r', 'buttock_l', 'abdomen', 'ribcage', 'chest', 'pecs_r', 'pecs_l', 'thigh_r', 'thigh_l', 'quad_r', 'quad_l', 'head', 'jaw', 'nose'];
function proneBall({ d = 55, x = 0, on = 'abdomen', pitch0 = -100, hip0 = 40, feetAbd = 6, ankle = 15, knee = 2, extra = [], arms = null, toeFloor = true, rootX = null } = {}) {
  const H = require('./hips'), GA = require('./gear-attach');
  const ball = GA.stabilityBall({ x, d, squash: 0.04 });
  const z0 = () => ({ rot: 0, flex: 0, latFlex: 0 });
  const p = { root: { pos: [x - 10, ball.c[1] + ball.ry + 14, 0], rot: { pitch: pitch0 } }, ch: { spine_l5: z0(), spine_t12: z0(), spine_t6: z0(), neck_c7: { rot: 0, flex: -6 }, head_c1: { rot: 0, flex: -8 } } };
  for (const s of ['r', 'l']) { p.ch[`hip_${s}`] = { flex: hip0, abd: feetAbd, rot: 0 }; p.ch[`knee_${s}`] = { flex: knee }; p.ch[`ankle_${s}`] = { dorsi: ankle }; p.ch[`sc_${s}`] = { protract: 4, elevate: 0 }; p.ch[`shoulder_${s}`] = { plane: 90, elev: 80, axial: 0 }; p.ch[`elbow_${s}`] = { flex: 8 }; p.ch[`wrist_${s}`] = { pron: 0, flex: 0, dev: 0 }; }
  if (arms) arms(p);
  const gapOf = (W, id) => GA.shapeBallGap(W, ball, id);
  const objs = [
    (W) => { const ons = [].concat(on), g = ons.map((id) => gapOf(W, id)); return [Math.min(...g) * 4, ...g.map((v) => Math.min(0, v + 0.3) * 6), ...TRUNK.filter((id) => !ons.includes(id)).map((id) => Math.min(0, gapOf(W, id)) * 6)]; },
    (W) => (toeFloor ? [H.bottomOf(W, 'foot_r') * 3, H.bottomOf(W, 'foot_l') * 3] : []),
    (W, q) => [(q.root.rot.pitch - pitch0) * 0.05, (q.ch.hip_l.flex - q.ch.hip_r.flex) * 3, rootX == null ? 0 : (q.root.pos[0] - rootX) * 0.5],
    ...extra,
  ];
  const sol = L.solvePose(p, ['root.pos.0', 'root.pos.1', 'root.rot.pitch', 'ch.hip_r.flex', 'ch.hip_l.flex'], objs, { iters: 800 });
  const q = sol.pose; q.root.pos = q.root.pos.map((v) => +v.toFixed(2)); q.root.rot.pitch = +q.root.rot.pitch.toFixed(2);
  for (const s of ['r', 'l']) q.ch[`hip_${s}`].flex = +q.ch[`hip_${s}`].flex.toFixed(1);
  return { pose: q, ball, cost: sol.cost, gapOf };
}

module.exports = { armPath, slerp, unit, cradleKey, cradleCheck, proneBall, TRUNK };
