// Batch 7, package b7-36: shared helpers for the bodyweight core modules of this package.
//   twist(p, base, k)          spine curl + rotation (+ = upper trunk turns toward the LEFT knee, right shoulder forward),
//                              split as the twisting crunch (thoracic segments carry the turn), plus neck flexion
//   reachBoth(p, F, k, refs)   both straight arms reach from the mat by the sides (k.reach 0) toward a point (k.target)
//   restWrist(W, s)            wrist rest point beside the hip on the mat
//   kinRow(ex, measure, setup, peak)
// Units: cm, world axes (+X forward (toward the feet when lying), +Y up, +Z the figure's right).
const L = require('../lib');
const { V, r1, clone } = L;
const CA = require('./core-a');
const CB = require('./core-b');
const F6 = require('./b6-17');

const SPLIT = { spine_l5: 0.08, spine_t12: 0.46, spine_t6: 0.46 };
function twist(p0, base, k) {
  const p = CA.spine(clone(p0), base, { l5: k.l5 || 0, t12: k.t12 || 0, t6: k.t6 || 0 });
  for (const j of Object.keys(SPLIT)) Object.assign(p.ch[j], { rot: r1(-(k.rot || 0) * SPLIT[j]), latFlex: r1(-(k.lat || 0) * (j === 'spine_l5' ? 0 : 0.5)) });
  if (k.neck != null) CB.neck(p, k.neck, -(k.rot || 0) * 0.35);
  return p;
}
const restWrist = (W, s) => { const S = W[`shoulder_${s}`].p, sg = s === 'r' ? 1 : -1; return [S[0] + 52, 3.2, S[2] + 6 * sg]; };
// k: { reach 0..1, target(W, s) -> point the arm points at, tipDist (wrist distance along the line; default full reach) }
function reachArm(p, s, k, ref) {
  const W0 = L.fk(p, k.contacts), S = W0[`shoulder_${s}`].p;
  const rest = restWrist(W0, s), tgt = k.target(W0, s);
  const dRest = V.norm(V.sub(rest, S)), dT = V.norm(V.sub(tgt, S));
  const dir = V.norm(V.add(V.scale(dRest, 1 - k.reach), V.scale(dT, k.reach)));
  const wrist = V.add(S, V.scale(dir, L.reach(4)));
  if (k.reach === 0) wrist[1] = 3.2;
  const palm = V.norm(V.sub([0, -1, 0], V.scale(dir, -dir[1])));
  const g = ref ? { [`shoulder_${s}`]: ref.shoulder, [`elbow_${s}`]: ref.elbow, [`wrist_${s}`]: ref.wrist, [`sc_${s}`]: ref.sc } : null;
  const q = F6.armReach(p, s, { wrist, palm, fingers: dir, elbow: 4, floor: k.reach === 0 ? 0 : 0.5, guess: g, ref: g, protract: (k.protract ?? 4) * k.reach,
    extra: [(W) => [`deltoid_${s}`, `biceps_${s}`, `upperarm_${s}`, `hand_${s}`, `thumb_${s}`].map((id) => Math.min(0, CA.bottomOf(W, id) - (k.reach === 0 ? 0.1 : 0.6)) * 4), ...(k.extra || [])] });
  delete q.__cost;
  return q;
}
const armRef = (p, s) => ({ shoulder: clone(p.ch[`shoulder_${s}`]), elbow: clone(p.ch[`elbow_${s}`]), wrist: clone(p.ch[`wrist_${s}`]), sc: clone(p.ch[`sc_${s}`]) });
const kinRow = (ex, measure, setup, peak) => { const k = ex.exercise.kinematics.find((x) => x.measure.startsWith(measure)); if (!k) throw new Error(`no kinematics row ${measure}`); k.setup = setup; k.peak = peak; };
const d = (v) => `≈${Math.round(v)}°`;


// High plank on the hands built from the b6-18 forearm plank (same contacts and foot spots): hands under the shoulders
// (palm spots HT), arms nearly straight, legs fitted. Returns { hp, plank0, contacts, HT, WT, AT, E, raw }.
function highPlank() {
  const B6 = require('./b6-18'), P = require('./prone');
  const F = B6.forearmPlank();
  const { plank0, raw, contacts, E, WT, AT } = F;
  const HT = { r: [B6.r3(E.r[0] + 4), P.PALM, B6.r3(E.r[2] + 1)], l: [B6.r3(E.l[0] + 4), P.PALM, B6.r3(E.l[2] - 1)] };
  const ik = (r, l) => ({ arm_r: { target: r.slice(), weight: 1 }, arm_l: { target: l.slice(), weight: 1 }, leg_r: { target: AT.r.slice(), weight: 1 }, leg_l: { target: AT.l.slice(), weight: 1 } });
  const LEGLEN = V.len(L.rig.byId.knee_r.offset) + V.len(L.rig.byId.ankle_r.offset);
  const p = clone(raw); p.ik = ik(HT.r, HT.l);
  for (const j of ['spine_l5', 'spine_t12', 'spine_t6']) p.ch[j] = Object.assign({ rot: 0, flex: 0, latFlex: 0 }, p.ch[j]);
  const objs = [...['r', 'l'].map((s) => (W) => [(V.len(V.sub(W[`shoulder_${s}`].p, HT[s])) - L.reach(5)) * 6]),
    (W) => ['r', 'l'].map((s) => Math.max(0, V.len(V.sub(W[`hip_${s}`].p, AT[s])) - LEGLEN + 1) * 6), (W) => [(W.shoulder_r.p[0] - HT.r[0]) * 0.5]];
  let hp = B6.solve(p, ['root.pos.0', 'root.pos.1', 'root.rot.pitch'], objs, contacts, 800).pose;
  hp = P.fitLeg(P.fitLeg(P.fitArm(P.fitArm(hp, 'r', contacts, 'arm_r'), 'l', contacts, 'arm_l'), 'r', contacts), 'l', contacts);
  hp.ik = ik(HT.r, HT.l);
  return { hp, plank0, raw, contacts, HT, WT, AT, E, ik };
}


// Standing on the left leg with the hands behind the head (elbows wide), right leg and trunk driven by f = 0..1:
//   o.leg(f) -> { hip:{flex,abd,rot}, knee, ankle }, o.spine(f) -> { flex, rot, lat } (degrees over the three segments,
//   + rot = upper trunk turns to the RIGHT (left shoulder forward), + lat = side bend to the RIGHT), o.hinge(f), o.kneeL.
// Returns { poseAt, contacts, planted } (G.standLeg base; arms solved with core-b cradle, carried key to key).
function standCrunch(o) {
  const G = require('./gear-g3attach');
  const S = G.standLeg({ hinge: o.hinge || 0, kneeL: o.kneeL ?? 8, hands: 'free', leg: o.leg, lift: o.lift ?? 1.5, half: o.half ?? 9, shiftZ: o.shiftZ ?? -3.5 });
  let prevArm = null;
  function poseAt(f) {
    let p = S.poseAt(f, { arms: false });
    const sp = o.spine(f), segs = { spine_l5: 0.2, spine_t12: 0.4, spine_t6: 0.4 };
    for (const [j, w] of Object.entries(segs)) p.ch[j] = { flex: r1((sp.flex || 0) * w), rot: r1((sp.rot || 0) * (j === 'spine_l5' ? 0.1 : 0.45)), latFlex: r1((sp.lat || 0) * { spine_l5: 0.42, spine_t12: 0.33, spine_t6: 0.25 }[j]) };
    CB.neck(p, sp.neck ?? 0, (sp.rot || 0) * 0.2);
    for (const s of ['r', 'l']) {
      let best = null;
      const seeds = prevArm ? [prevArm[s]] : [-130, -70].flatMap((axial) => [-30, 30, 90].map((pron) => ({ shoulder: { plane: -5, elev: 126, axial }, elbow: { flex: 136 }, wrist: { pron, flex: 16, dev: -20 }, sc: { protract: -2, elevate: 2 } })));
      for (const g of seeds) { const q = CB.cradle(p, { side: s, floor: 1.0, elbowAnt: o.elbowAnt ?? -3, elbowOut: 18, guess: g, ref: prevArm ? g : null }); if (!best || q.__cost < best.__cost) best = q; }
      p = best; delete p.__cost;
    }
    prevArm = { r: CB.armOf(p, 'r'), l: CB.armOf(p, 'l') };
    return p;
  }
  return { poseAt, contacts: S.contacts, planted: S.planted, reset: () => { prevArm = null; } };
}

module.exports = { SPLIT, twist, restWrist, reachArm, armRef, kinRow, d, highPlank, standCrunch };
