// Batch 8 package b8-33 (single-arm and attachment cable variations): shared helpers for the b8-33 authors. Builds on
// build/families/b7-06.js (K: compact meta writer, target-driven keys, loop assembly, loop checks, props), b3-shoulders.js
// (standing / seated-bench bases), b4-shoulders2.js (left hand on the hip), b5-cablepull.js (seated box, lean about the
// seat), b5-bandpush.js (staggered stance), b6-08.js (lean about the hips) and gear-attach.js (bosu) without changing them.
//  - meta(spec): K.writeMeta with package defaults (breathing, prescription, safety lists merged).
//  - stand / standHip / stagger / leanHips / seatBox / incline / flat / kneel / bosuStand: bases { pose, contacts, ... }.
//  - keys(opt): K.solveKeys with linear-timed eased keys (right arm on grip / elbow / palm targets).
//  - finish(id, name, ex, rep, rows, err): kinematics rows, write, log.
const L = require('../lib');
const { V, R, r1, clone } = L;
const K = require('./b7-06');
const F = require('./b3-shoulders');
const S2 = require('./b4-shoulders2');
const B = require('./b5-cablepull');
const BP = require('./b5-bandpush');
const X8 = require('./b6-08');
const GA = require('./gear-attach');
const CA = require('./b5-cablearms');
const CH = require('./b3-chest');
const H = require('./hips');
const EQ = require('./equip');

function meta(spec) {
  const s = Object.assign({
    breathing: ['Breathe out on the effort, breathe in on the way back.', 'About 1.5 s out, short hold, 2 s back'],
    rx: ['3-4', '10-15', '1.5-0.4-2-0.5 (lift-hold-return-pause, seconds)', '1-3 times a week', 'Add reps, then load'],
    difficulty: 'Intermediate',
  }, spec);
  if (s.uni) s.rx = [`${s.rx[0]} per side`, ...s.rx.slice(1)];
  s.safety = Object.assign({ cautions: [], modify: [], regressions: ['Lighter stack.'], progressions: ['Slower return (3 s).'] }, spec.safety || {});
  return K.writeMeta(s);
}

/* ---------------- bases ---------------- */
const stand = (o = {}) => F.standing({ stance: 12, knee: 6, ...o });
const standHip = (o = {}) => { const st = stand(o); return { pose: S2.leftOnHip(st.pose), contacts: st.contacts }; };
// staggered: left foot forward (front cm ahead), right foot back
const stagger = ({ front = 22, back = 22, stance = 13, knee = 10 } = {}) => BP.staggered({ front: -back, back: -front, stance, knee });
// lean the trunk forward `lean` deg about the hip joints (pelvis pitched, legs re-planted)
const leanHips = (st, lean, o = {}) => ({ pose: X8.kneelLean(st, lean, o), contacts: st.contacts });
const onHip = (b) => ({ ...b, pose: S2.leftOnHip(b.pose) });
// seated on a box seat (feet flat or braced on a plate), optional lean (+ forward) about the seat
function seatBox(o = {}) { const b = B.seatedBox({ feet: 'floor', stance: 16, seatH: 46, ...o }); const pose = o.lean ? B.leanTo(b, o.lean) : b.pose; return { ...b, pose }; }
const incline = (angle, o = {}) => { const b = F.seated({ angle, ...o }); return { pose: b.pose, contacts: b.contacts, bench: b.bench }; };
const flat = (o = {}) => { const b = CH.benchBase(0, o); return { pose: b.base, contacts: b.contacts, B: b.B }; };
const kneel = (o = {}) => CA.tallKneel(o);
// both feet on a bosu dome (dome up): the standing body raised so the soles rest on the dome (sink cm into the rubber)
function bosuStand({ stance = 10, knee = 8, sink = 1.2 } = {}) {
  const st = stand({ stance, knee }), bosu = GA.bosu({ x: 3, z: 0 });
  const W0 = L.fk(st.pose, st.contacts);
  const lift = Math.max(...['r', 'l'].map((s) => { const lp = H.lowPoint(W0, `foot_${s}`); return bosu.surfaceY(lp[0], lp[2]) - lp[1]; })) - sink;
  const p = clone(st.pose); p.root.pos[1] = r1(p.root.pos[1] + lift);
  for (const s of ['r', 'l']) p.ik[`leg_${s}`].target[1] = r1(p.ik[`leg_${s}`].target[1] + lift);
  return { pose: F.plantLegs(p, st.contacts), contacts: st.contacts, bosu, lift: r1(lift) };
}
// gap of each sole point (heel, mid, toe) above the dome; min and max
function soleGap(W, bosu) {
  let lo = 1e9, hi = -1e9;
  for (const s of ['r', 'l']) for (const t of [0, 0.5, 1]) { const p = V.lerp(W[`ankle_${s}`].p, W[`toe_${s}`].p, t); const g = GA.bosuGap(bosu, [p[0], H.bottomOf(W, `foot_${s}`), p[2]]); if (g != null) { lo = Math.min(lo, g); hi = Math.max(hi, g); } }
  return [r1(lo), r1(hi)];
}

/* ---------------- keys ---------------- */
const keys = (o) => K.solveKeys({ N: 8, mirror: false, wElbowAt: () => 0.3, ...o });
// unit vectors in the sagittal plane of a leaning trunk
function trunkFrame(W) { const up = V.norm(V.sub(W.neck_c7.p, W.pelvis.p)); return { up, fw: V.norm([up[1], -up[0], 0]) }; }
const at = (S, fr, u, f, z = 0) => V.add(V.add(S, V.scale(fr.up, u)), V.add(V.scale(fr.fw, f), [0, 0, z]));
const vbarZ = () => K.VBAR.half;

function finish(id, name, ex, rep, rows, err) {
  K.fill(ex, rows);
  console.log(K.summary(name, ex, rep), '\n  err', JSON.stringify(err || {}));
}

module.exports = { meta, stand, standHip, stagger, leanHips, onHip, seatBox, incline, flat, kneel, bosuStand, soleGap, keys, trunkFrame, at, vbarZ, finish, K, F, S2, B, BP, X8, GA, CA, CH, H, EQ, L, V, R, r1, clone };
// set ex.checks.measure around the authored peak (verify formula), +-pad
function autoMeasure(ex, pad = 4) { const pk = X8.measurePeak(ex); if (pk != null) ex.checks.measure = { ...ex.checks.measure, min: Math.max(0, Math.floor(pk - pad)), max: Math.ceil(pk + pad) }; return pk; }
module.exports.autoMeasure = autoMeasure;

// Straight-arm scapular row (one arm, right): the arm stays long in line with the cable while only the shoulder blade
// moves from sc0 [protract, elevate] to sc1. b: seated box base (seatBox) or { pose, contacts }; up: cable angle above
// horizontal (deg, negative = below); dist: pulley distance from the shoulder (cm).
function scapRow({ ID, meta, b, up, dist, sc0, sc1, seat = false, extraProps = [] }) {
  const contacts = b.contacts, base = S2.leftOnHip(b.pose);
  const trunkAt = (f, k) => { const p = clone(base); p.ch.sc_r = { protract: r1(sc0[0] + (sc1[0] - sc0[0]) * k), elevate: r1(sc0[1] + (sc1[1] - sc0[1]) * k) }; return p; };
  const W0 = L.fk(trunkAt(0, 0), contacts), S0 = W0.shoulder_r.p, a = up * R.DEG;
  const ANCHOR = V.add(S0, [dist * Math.cos(a), dist * Math.sin(a), 3]).map(r1), d = V.norm(V.sub(ANCHOR, S0)), RE = L.reach(5) + 7;
  const { keys: ks, err } = keys({ base: W0, contacts, trunkAt, flexAt: () => 5, guess: { plane: 88, elev: 90 + up, axial: 0, pron: 90, flex: 5 },
    gripAt: (f, k, W) => V.add(W.shoulder_r.p, V.scale(d, RE)), palmAt: () => [0, 0, -1], wPalm: 1 });
  const props = [...(seat ? [b.seat] : []), ...extraProps, K.tower(ANCHOR, [14, 0], 'tower', Math.max(215, ANCHOR[1] + 12)), K.handle(ANCHOR)];
  const ex = K.assemble(meta, contacts, ks, props, { linear: true });
  autoMeasure(ex);
  let seatLow = 1e9;
  const rep = K.check(ID, ex, { minLine: 1, items: [K.handleClear('r')], probe: (W) => { if (seat) seatLow = Math.min(seatLow, B.thighOnSeat(W, b.seat)); } });
  if (seat && seatLow < -1.5) { console.error(`FAIL ${ID}: thighs into the seat ${seatLow}`); process.exitCode = 1; }
  const Wb = L.fk(ks[0], contacts), Wt = L.fk(ks[ks.length - 1], contacts);
  finish(ID, meta.exercise.name, ex, rep, {
    'Shoulder blade': [`Forward and up (clavicle protraction ${sc0[0]}°, elevation ${sc0[1]}°)`, `Back and down (${sc1[0]}°, ${sc1[1]}°); handle moved ${r1(V.len(V.sub(EQ.gripPoint(Wt, 'r').p, EQ.gripPoint(Wb, 'r').p)))} cm`],
    'Elbow flexion': [K.deg(K.elbowAng(Wb)), K.deg(K.elbowAng(Wt))], 'Shoulder elevation': [K.deg(K.humElev(Wb)), K.deg(K.humElev(Wt))],
    Cable: [`Pulley ${ANCHOR[1]} cm high, ${r1(ANCHOR[0] - S0[0])} cm in front of the shoulder`, `Clear of the body by at least ${rep.lines.handle_r.d} cm`], Tempo: K.tempoText(meta),
  }, Object.fromEntries(Object.entries(err).map(([k, e]) => [k, e.grip])));
  return ex;
}
module.exports.scapRow = scapRow;

// Elbow-hinge curl keys (right arm; mirror for two hands): the elbow held at E (world) while the grip point travels on a
// circle about it, from the forearm along u0 (flex 0) toward u1 (unit, square to u0) at the elbow angles in flexes.
// gz: fixed grip z (two-hand bar: constant width when mirrored). palm(th, c) -> palm direction (c = in-plane forearm dir).
function curlKeys({ base, contacts, trunkAt = null, E, u0, u1, flexes, gz = null, palm, guess, mirror = false, wPalm = 1.2, wElbow = 2 }) {
  const W = L.fk(base, contacts);
  const FA = V.len(L.rig.byId.wrist_r.offset), GR = V.len(V.sub(EQ.gripPoint(W, 'r').p, W.wrist_r.p)), RR = FA + GR;
  const n = flexes.length - 1;
  const dirAt = (th) => V.add(V.scale(u0, Math.cos(th * R.DEG)), V.scale(u1, Math.sin(th * R.DEG)));
  // with gz set, the circle is taken in the horizontal-normal plane through E (u0, u1 with z dropped), radius shortened
  const gripOf = (th) => { const c = dirAt(th); if (gz == null) return V.add(E, V.scale(c, RR)); const s = Math.sqrt(Math.max(1, RR * RR - (gz - E[2]) ** 2)), cc = V.norm([c[0], c[1], 0]); return [E[0] + cc[0] * s, E[1] + cc[1] * s, gz]; };
  const ths = flexes;
  const r = keys({ base: W, contacts, mirror, N: n, trunkAt: trunkAt || (() => clone(base)), guess, wPalm,
    gripAt: (f) => gripOf(ths[Math.round(f * n)]), elbowAt: () => E, wElbowAt: () => wElbow,
    palmAt: (f) => { const th = ths[Math.round(f * n)]; return V.norm(palm(th, dirAt(th))); } });
  return { ...r, RR, gripOf };
}
module.exports.curlKeys = curlKeys;
