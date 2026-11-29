// Batch 8, package b8-57: shared helpers for the package's authors (body-weight bridges, reverse tabletop, neck work,
// floor core, calves, plyometrics).
//  - bm(spec): meta through families/b7-29 meta (g3-meta generator) with bridge defaults (mat, side camera, sources).
//  - run(meta, contacts, poses, keyframes, opt): module, loop scan (floor, slide, still joints, limits), kinematics rows
//    from opt.kin ({ row: [setup, peak] }), measure at its sampled peak, write (families/b7-29 finish).
//  - bridge legs: legCh / setLeg / lerpCh copy, set and blend one leg's channels; hugArms puts both hands on the front of
//    the left shin below the knee as FK arms (fitted channels, contact weight 0, so no planted hand moves).
const L = require('../lib');
const { R, V, Q, rig, r1, clone } = L;
const H = require('./hips');
const F = require('./b7-29');
const X = require('./b6-14');

const MAT = F.MAT;
function bm(spec) {
  const s = Object.assign({
    bodyPart: 'Hips (glutes)', secondary: ['Thighs (hamstrings)', 'Core'], equipment: ['Body weight', 'Exercise mat'], difficulty: 'Beginner', plane: 'Sagittal',
    laterality: 'Bilateral, symmetric', side: 'bilateral', camera: 'side', sources: ['lehecka2017', 'neto2020'], props: [MAT(0, 180, 70)],
  }, spec);
  return F.meta(s);
}

// leg channel helpers
const legCh = (p, s) => ({ hip: clone(p.ch[`hip_${s}`]), knee: clone(p.ch[`knee_${s}`]), ankle: clone(p.ch[`ankle_${s}`]) });
function setLeg(p0, s, ch, weight = 0) {
  const p = clone(p0);
  p.ch[`hip_${s}`] = { flex: r1(ch.hip.flex), abd: r1(ch.hip.abd ?? 0), rot: r1(ch.hip.rot ?? 0) }; p.ch[`knee_${s}`] = { flex: r1(ch.knee.flex) }; p.ch[`ankle_${s}`] = { dorsi: r1(ch.ankle.dorsi) };
  if (p.ik && p.ik[`leg_${s}`]) p.ik[`leg_${s}`].weight = weight;
  return p;
}
const lerp = (a, b, f) => a + (b - a) * f;
const lerpCh = (a, b, f) => ({ hip: { flex: lerp(a.hip.flex, b.hip.flex, f), abd: lerp(a.hip.abd ?? 0, b.hip.abd ?? 0, f), rot: lerp(a.hip.rot ?? 0, b.hip.rot ?? 0, f) }, knee: { flex: lerp(a.knee.flex, b.knee.flex, f) }, ankle: { dorsi: lerp(a.ankle.dorsi, b.ankle.dorsi, f) } });

// both hands on the front of the left shin just below the knee (FK arms: fitted channels, contact weight 0)
function hugArms(p0, contacts, { down = 7, out = 4.5, z = 4 } = {}) {
  let p = clone(p0);
  const W = L.fk(p, contacts), K = W.knee_l.p, A = W.ankle_l.p, sh = V.norm(V.sub(A, K));
  let n = V.norm(V.cross(sh, [0, 0, 1])); if (n[1] < 0) n = V.scale(n, -1);
  const base = V.add(V.add(K, V.scale(sh, down)), V.scale(n, out));
  const T = { r: V.add(base, [0, 0, z]).map(r1), l: V.add(base, [0, 0, -z]).map(r1) };
  for (const s of ['r', 'l']) {
    const c = contacts.find((cc) => cc.id === `arm_${s}`);
    p = H.fitArm(p, s, c, T[s], [{ [`shoulder_${s}`]: { plane: 70, elev: 70, axial: 0 }, [`elbow_${s}`]: { flex: 40 }, [`wrist_${s}`]: { pron: 0, flex: 0, dev: 0 } }, { [`shoulder_${s}`]: { plane: 90, elev: 60, axial: 30 }, [`elbow_${s}`]: { flex: 70 }, [`wrist_${s}`]: { pron: 0, flex: 0, dev: 0 } }]);
    delete p.__cost; p.ik[`arm_${s}`] = { target: T[s], weight: 0 };
  }
  return p;
}

// module + scan + kinematics + finish
function run(meta, contacts, poses, keyframes, { kin = {}, measure = 'hipFlexion', pad = 2, extra = [], probe = {}, props = null } = {}) {
  for (const p of Object.values(poses)) { delete p.__cost; delete p.__err; }
  const ex = H.module_(meta, contacts, poses, keyframes);
  if (props) ex.props = props;
  X.wrapPoses(ex.poses);
  const rep = F.CA.scan(ex, probe);
  const set = H.setKin(ex);
  for (const [row, [a, b]] of Object.entries(kin)) { set(row, 'setup', a); set(row, 'peak', b); }
  const ext = typeof extra === 'function' ? extra(rep, ex) : extra;
  F.finish(ex, rep, { measure, pad, extra: ext });
  return { ex, rep };
}
const keys = F.keys;
const deg = (v) => `≈${Math.round(v)}°`;

// free-leg lowest point over the loop where that leg's contact weight is below 0.5
function freeFootMin(ex, s) {
  const tl = R.buildTimeline(ex); let m = 1e9;
  for (let i = 0; i <= 600; i++) { const pz = tl.pose((i / 600) * ex.timeline.duration); if (pz.ik && pz.ik[`leg_${s}`] && pz.ik[`leg_${s}`].weight > 0.5) continue; const W = R.evalPose(rig, pz, ex.contacts); m = Math.min(m, H.bottomOf(W, `foot_${s}`)); }
  return m;
}


/* ---------------- reverse tabletop (hands behind the shoulders, fingers forward; feet flat; hips up) ---------------- */
// tableTop({ trunk, wide, footZ, flex }): crab set-up of author-crab-knee-to-elbow.js with the trunk about level. Returns
// { contacts, HT, FT, S0, at(trunk, { FT }) }: at() rotates the trunk about the fixed shoulder point S0 (trunk angle
// from the floor, positive = hips below the shoulders), refits the legs to their ankle targets and the hands to HT.
function tableTop({ trunk = 6, wide = 20, footZ = 12, flex = 8, neck = 18 } = {}) {
  const C = require('./core-a'), T39 = require('./b7-39');
  const HC = C.handContacts().map((c) => Object.assign(c, { pole: [1, 0.2, c.id.endsWith('_r') ? 0.4 : -0.4] }));
  const FC = C.footContacts();
  const contacts = [...HC, ...FC];
  const bodyAt = (tr) => T39.body({ trunk: tr, curl: { l5: 0, t12: 1, t6: 1 }, neck, legs: { r: { thigh: tr, knee: 90 }, l: { thigh: tr, knee: 90 } }, ground: false });
  let p = bodyAt(trunk);
  const rr = L.reach(flex);
  for (let i = 0; i < 30; i++) { const W = L.fk(p), dy = W.shoulder_r.p[1] - 2.6 - 0.9 * rr; if (Math.abs(dy) < 0.05) break; p.root.pos[1] = r1(p.root.pos[1] - dy); }
  const W = L.fk(p), S0 = W.shoulder_r.p.slice();
  const dy = S0[1] - 2.6, hx = Math.sqrt(Math.max(0, rr * rr - dy * dy - wide * wide));
  const HT = { r: [r1(S0[0] - hx), 2.6, r1(S0[2] + wide)] }; HT.l = [HT.r[0], 2.6, -HT.r[2]];
  const FT = { r: [r1(W.knee_r.p[0] + 2), L.ANKLE_H, footZ] }; FT.l = [FT.r[0], L.ANKLE_H, -footZ];
  function at(tr, { ft = FT, legW = 1, sc = { protract: -4, elevate: 4 } } = {}) {
    let q = bodyAt(tr);
    const Wq = L.fk(q); q.root.pos = V.add(q.root.pos, V.sub(S0, Wq.shoulder_r.p)).map(r1);
    q.ch.sc_r = clone(sc); q.ch.sc_l = clone(sc);
    for (const s of ['r', 'l']) q = C.fitLeg(q, s, ft[s], FC);
    q = C.plantHands(q, HT, HC);
    q.ik = { arm_r: { target: HT.r.slice(), weight: 1 }, arm_l: { target: HT.l.slice(), weight: 1 }, leg_r: { target: ft.r.slice(), weight: legW }, leg_l: { target: ft.l.slice(), weight: legW } };
    for (const s of ['r', 'l']) q = T39.matchArm(q, s, contacts);
    for (const s of ['r', 'l']) q = T39.matchLeg(q, s, contacts);
    delete q.__cost;
    return q;
  }
  return { contacts, HC, FC, HT, FT, S0, at, C, T39 };
}

module.exports = { tableTop, L, R, V, Q, rig, r1, clone, H, F, X, MAT, bm, legCh, setLeg, lerpCh, hugArms, run, keys, deg, freeFootMin, ease: F.ease };

/* ---------------- prone neck extension (lying face down, arms by the sides, forehead on a folded towel) ---------------- */
// proneNeck(): base pose (g3attach proneLie, arms along the body palms up, hands resting on the mat), the towel prop
// under the forehead, and head(ext) -> pose with the neck extended ext degrees (split C7 55 % / C1 45 %) from the rest tuck.
function proneNeck({ tuck = -8 } = {}) {
  const G3 = require('./gear-g3attach');
  let p = G3.proneLie({ neck: tuck });
  p.ch.shoulder_r = { plane: 10, elev: 14, axial: 0 }; p.ch.elbow_r = { flex: 8 }; p.ch.wrist_r = { pron: 0, flex: 0, dev: 0 };
  p = L.solvePose(p, ['ch.shoulder_r.elev', 'ch.shoulder_r.plane', 'ch.shoulder_r.axial'], [
    (W) => [(H.bottomOf(W, 'hand_r') - 0.2) * 3, Math.min(0, H.bottomOf(W, 'upperarm_r') - 0.1) * 6, Math.min(0, H.bottomOf(W, 'forearm_r') - 0.1) * 6, Math.min(0, H.bottomOf(W, 'thumb_r') - 0.1) * 6],
    (W) => { const hz = W.wrist_r.p[2] - W.hip_r.p[2]; return [Math.min(0, hz - 8) * 2]; },
    L.obj.reg('ch.shoulder_r.axial', 0, 0.05)], { iters: 300 }).pose;
  for (const j of ['shoulder', 'elbow', 'wrist']) { p.ch[`${j}_l`] = clone(p.ch[`${j}_r`]); }
  p.ch.shoulder_l.axial = -p.ch.shoulder_r.axial;
  const W = L.fk(p), brow = Math.min(H.bottomOf(W, 'brow_r'), H.bottomOf(W, 'brow_l'));
  // folded towel under the forehead only (face down, the top of the head toward +X: the towel starts past the nose)
  const bx = R.shapeWorld(W, rig.shapes.find((sh) => sh.id === 'brow_r')).c[0];
  const towel = { id: 'towel', kind: 'box', center: [r1(bx + 4), 0, 0], size: [11, r1(brow - 0.1), 24] };
  const C7 = p.ch.neck_c7.flex, C1 = p.ch.head_c1.flex;
  const head = (ext) => { const q = clone(p); q.ch.neck_c7 = { rot: 0, flex: r1(C7 - ext * 0.55) }; q.ch.head_c1 = { rot: 0, flex: r1(C1 - ext * 0.45) }; return q; };
  return { base: p, towel, head, C7, C1 };
}
module.exports.proneNeck = proneNeck;

// prone neck extension module: seq of [poseName, t] over poses rest / e50 / top / topH (topH: 1 degree more)
function proneNeckRun(meta, seq, { ext = 26 } = {}) {
  const P = proneNeck();
  const poses = { rest: P.head(0), e25: P.head(ext * 0.25), e50: P.head(ext * 0.5), e75: P.head(ext * 0.75), top: P.head(ext), topH: P.head(ext + 1.5) };
  const Wr = L.fk(poses.rest), Wt = L.fk(poses.top);
  const ang = (W) => { const d = V.sub(W.nose ? W.nose.p : R.shapeWorld(W, rig.shapes.find((s) => s.id === 'nose')).c, W.head_c1.p); return Math.atan2(d[1], d[0]) / R.DEG; };
  meta.props = [MAT(10, 190, 70), P.towel];
  return run(meta, [], poses, keys(seq), {
    measure: 'trunkFlexion', pad: 2, props: meta.props,
    kin: {
      'Neck extension': [`Forehead on the towel, neck ${r1(P.C7 + P.C1)}° (C7 ${P.C7}°, C1 ${P.C1}°)`, `Neck extended ${ext}° more (C7 ${poses.top.ch.neck_c7.flex}°, C1 ${poses.top.ch.head_c1.flex}°)`],
      'Head lift': [`Brow ${r1(Math.min(H.bottomOf(Wr, 'brow_r'), H.bottomOf(Wr, 'brow_l')))} cm up (on the towel)`, `Brow ${r1(Math.min(H.bottomOf(Wt, 'brow_r'), H.bottomOf(Wt, 'brow_l')))} cm up; face still toward the floor`],
      'Trunk': ['Chest, belly and pelvis resting on the mat', 'Unchanged (only the head moves)'],
    },
    extra: (rep, ex) => { const tl = R.buildTimeline(ex); let m = 1e9; for (let i = 0; i <= 300; i++) { const W = R.evalPose(rig, tl.pose((i / 300) * ex.timeline.duration), []); m = Math.min(m, H.bottomOf(W, 'nose')); } return [m < 0.3 && `nose into the mat ${m}`]; },
  });
}
module.exports.proneNeckRun = proneNeckRun;
