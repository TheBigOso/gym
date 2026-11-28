// Batch 7, package b7-02: helpers for the lever / belt-machine modules of this package.
//   barLever(id, baseId, opt)  a free-weight hinge (barbell or dumbbell module) moved onto a plate-loaded belt squat lever:
//                              the hands hold a bar or V-handle carried by the lever end (gear-g3lower leverFromBase, the
//                              lever following the hands' grip midpoint; each key's root shifted over the planted feet so
//                              the grips stay on the lever arc)
//   standingFly(meta, cfg)     gear-g3m fly() for a standing athlete (no seat, no back pad)
//   sideFly(meta, cfg)         one-arm rear-delt fly seated side-on to the machine (one lever, axle over the right shoulder)
//   kinRow(ex, measure, setup, peak)
// Units: cm, world axes (+X forward, +Y up, +Z the figure's right).
const L = require('../lib');
const { V, r1, clone } = L;
const H = require('./hips');
const C = require('./eq-cable');
const EQ = require('./equip');
const CH = require('./b3-chest');
const GL = require('./gear-lever');
const G3 = require('./gear-g3m');
const GLo = require('./gear-g3lower');

const kinRow = (ex, measure, setup, peak) => { const k = ex.exercise.kinematics.find((x) => x.measure.startsWith(measure)); if (k) { k.setup = setup; k.peak = peak; } };

/* ---------------- free-weight hinge on a belt squat lever, hands on the lever's bar ---------------- */
// opt: { grip: 'bar' | 'handle', handleZ (half the grip width), handleRot (endRot), fit / pivotRel, rows (edit) }
function barLever(id, baseId, opt = {}) {
  const grip = opt.grip || 'bar';
  return GLo.leverFromBase(id, baseId, Object.assign({
    type: 'calf_raise', follow: { grip }, fit: opt.fit, pivotRel: opt.pivotRel,
    params: { armZ: 0, endKind: 'handles', endSize: [opt.handleLen ?? 14, 1.6], endRot: opt.handleRot || [0, 0, 0], handleZ: opt.handleZ, range: opt.range || [-70, 70], load: 'plates', plateAt: opt.plateAt ?? 0.3, pads: [] },
    skipClear: /^(hand|thumb|forearm)_/,
    edit: (ex, { rep, piv, M }) => {
      const T0 = M.P.end;
      kinRow(ex, 'Belt and lever', `${opt.what || 'Bar'} on the lever end; pivot ${r1(piv[0] - T0[0])} cm ahead of and ${r1(T0[1] - piv[1])} cm below the hands at the start`, `Lever swings ${r1(rep.arms.arm.range[1] - rep.arms.arm.range[0])}°; grips within ${rep.arms.arm.offArc} cm of the lever end`);
      if (opt.edit) opt.edit(ex, { rep, piv, M });
      G3.fillDash(ex);
    },
  }, opt.extra || {}));
}

/* ---------------- standing fly (gear-g3m fly without the seat) ---------------- */
// cfg: { planeStart, planeTurn, elbow, elev, N, stance, toe, handles: true, reverse }
function standingFly(meta, cfg) {
  const { planeStart, planeTurn, elbow = 15, elev = 90, N = 8, reverse = false } = cfg;
  const st = L.POSES.standing({ stance: cfg.stance ?? 14, toeOut: cfg.toe ?? 6 });
  const base = clone(st.pose);
  base.ch.neck_c7 = { rot: 0, flex: 0 }; base.ch.head_c1 = { rot: 0, flex: 3 };
  base.ch.sc_r = { protract: reverse ? 4 : 0, elevate: 0 }; base.ch.sc_l = clone(base.ch.sc_r);
  const at = (plane) => { const p = clone(base); p.ch.shoulder_r = { plane: r1(plane), elev, axial: -90 }; p.ch.elbow_r = { flex: elbow }; p.ch.wrist_r = { pron: 90, flex: 0, dev: 0 }; return C.mirrorArm(p); };
  const Wt = L.fk(at(planeTurn), st.contacts), S = Wt.shoulder_r.p;
  const end = EQ.gripPoint(Wt, 'r').p.map(r1);
  const params = { pivot: [r1(S[0]), r1(S[1] + 60), r1(S[2])], end, armY: r1(end[1] + 14), endKind: 'handles', endSize: [14, 1.6], endRot: [90, 0, 0], follow: { grip: 'handle' }, seat: null, back: null, stack: { x: r1(S[0] - 45), z: 0, h: 120 }, columns: [[r1(S[0] - 30), 45]] };
  const M1 = GL.machine('pec_deck', { ...params, range: [-179, 179] });
  const A1 = r1(GL.angleOf(M1, L.fk(at(planeStart), st.contacts), 'arm_r'));
  const M = GL.machine('pec_deck', { ...params, range: G3.rangeOf(0, A1, 4) });
  const path = []; for (let i = 0; i <= N; i++) { const f = i / N; path.push({ f, pose: at(planeTurn + (planeStart - planeTurn) * f) }); }
  const T = CH.phaseT(meta), { poses, keyframes } = CH.repKeys(path, T, null);
  const ex = H.module_(meta, st.contacts, poses, keyframes);
  ex.props = [M.prop, ...GL.handProps()];
  const rep = GL.track(ex, M, { planted: ['leg_r', 'leg_l'] });
  GL.gate(meta.exercise.id, rep, { maxOffArc: cfg.maxOffArc ?? 0.8, minClear: -1.5 });
  C.limits(ex.poses);
  return { ex, M, rep, poses, base, st, A1, S, set: H.setKin(ex), Wt: L.fk(poses.top, st.contacts), Wb: L.fk(poses.bottom, st.contacts) };
}

/* ---------------- one-arm rear-delt fly, seated side-on ---------------- */
// Seated on the machine's seat with the left side toward the machine; the right arm reaches across the chest to the
// handle and sweeps out and back at shoulder height (shoulder plane planeTurn -> planeStart). One lever arm on a vertical
// axle over the right shoulder; the left hand rests on the left thigh. cfg: { planeStart, planeTurn, elbow, elev, N }
function sideFly(meta, cfg) {
  const { planeStart, planeTurn, elbow = 12, elev = 90, N = 8 } = cfg;
  const M0 = GL.machine('pec_deck', { back: null });
  const st = GL.seated(M0, { feet: 'floor', knee: 90, stance: 16, footAhead: 6, lean: 0 });
  let base = clone(st.pose);
  base.ch.neck_c7 = { rot: 0, flex: 0 }; base.ch.head_c1 = { rot: 0, flex: 6 };
  base = G3.restHandOnThigh(base, st.contacts);
  const at = (plane) => { const p = clone(base); p.ch.shoulder_r = { plane: r1(plane), elev, axial: -90 }; p.ch.elbow_r = { flex: elbow }; p.ch.wrist_r = { pron: 90, flex: 0, dev: 0 }; return p; };
  const Wt = L.fk(at(planeTurn), st.contacts), S = Wt.shoulder_r.p;
  const end = EQ.gripPoint(Wt, 'r').p.map(r1);
  const params = { pivot: [r1(S[0]), r1(S[1] + 60), r1(S[2])], end, armY: r1(end[1] + 14), endKind: 'handles', endSize: [14, 1.6], endRot: [90, 0, 0], follow: { grip: 'handle' }, only: 'r', back: null, stack: { x: r1(S[0]), z: -75, h: 120 }, columns: [[r1(S[0]), -45]] };
  const M1 = GL.machine('pec_deck', { ...params, range: [-179, 179] });
  const A1 = r1(GL.angleOf(M1, L.fk(at(planeStart), st.contacts), 'arm_r'));
  const M = GL.machine('pec_deck', { ...params, range: G3.rangeOf(0, A1, 4) });
  const path = []; for (let i = 0; i <= N; i++) { const f = i / N; path.push({ f, pose: at(planeTurn + (planeStart - planeTurn) * f) }); }
  const T = CH.phaseT(meta), { poses, keyframes } = CH.repKeys(path, T, null);
  const ex = H.module_(meta, st.contacts, poses, keyframes);
  ex.props = [M.prop, ...GL.handProps(['r'])];
  const rep = GL.track(ex, M, { planted: ['leg_r', 'leg_l'], partSkip: { seat: /^(hand|thumb|forearm)_/ } });
  G3.gateArms(meta.exercise.id, rep, { maxOffArc: cfg.maxOffArc ?? 0.8, minClear: -1.5, ignore: ['arm_l'], ignoreParts: [/^arm_l:/] });
  C.limits(ex.poses);
  return { ex, M, rep, poses, base, st, A1, S, set: H.setKin(ex), Wt: L.fk(poses.top, st.contacts), Wb: L.fk(poses.bottom, st.contacts) };
}

/* ---------------- free leg pushing a lever foot pad (glute press / rear kick machines) ---------------- */
// The base module's motion (resampled densely) is kept; the right foot's sole (under the ball of the foot, plus half the
// pad) is followed by a pad on one lever arm (lever_machine, arms 'split', only 'r', axis 'z'). The pivot is fitted so the
// arc best matches the sole path; then every key's right knee flexion is nudged (bisection, at most +-maxNudge deg) so
// the sole point sits exactly on the arc. opt: { fit: { x, y } (pivot relative to the first sole point), padT, padLen,
// padW, maxNudge, keepProps (RegExp), extraPads, planted, stack, edit }
const { R: RR, Q } = L;
function footLever(id, baseId, opt = {}) {
  const meta = require(`../meta/${id}.json`), base = GLo.fromBase(baseId), contacts = base.contacts;
  const { poses, keyframes } = GLo.resample(base, opt.dt ?? 0.05);
  const names = keyframes.map((k) => k.pose);
  const padT = opt.padT ?? 3, TOE = L.rig.byId.toe_r.offset, lf = GLo.lineFollow(TOE, [opt.footX ?? TOE[0], -L.ANKLE_H - padT / 2 - (opt.gap ?? 0.4)]), follow = { joints: ['ankle_r', 'toe_r'], t: lf.t, off: lf.off };
  const W0 = L.fk(poses[names[0]], contacts), fz = r1(W0.ankle_r.p[2]);
  const mk = (extra) => GL.machine('leg_press', Object.assign({ arms: 'split', only: 'r', armZ: r1(fz + 9), endKind: 'pad', follow, seat: null, back: null, pads: opt.extraPads || [], load: 'plates', plateAt: 0.45 }, extra));
  const M0 = mk({ end: [0, 0, fz], pivot: [0, 100, 0], range: [-179, 179] });
  const tgt = (W) => GL.targetOf(M0, W, 'arm_r');
  const T0 = tgt(W0), pts = names.map((nm) => tgt(L.fk(poses[nm], contacts)));
  let best = null;
  for (let x = opt.fit.x[0]; x <= opt.fit.x[1]; x += 1) for (let y = opt.fit.y[0]; y <= opt.fit.y[1]; y += 1) {
    const q = [T0[0] + x, T0[1] + y], R0 = Math.hypot(T0[0] - q[0], T0[1] - q[1]); if (R0 < (opt.minR ?? 50) || q[1] < (opt.minY ?? 8)) continue; let w = 0; for (const pt of pts) w = Math.max(w, Math.abs(Math.hypot(pt[0] - q[0], pt[1] - q[1]) - R0));
    if (!best || w < best.w) best = { w, q, R0 };
  }
  const piv = [r1(best.q[0]), r1(best.q[1]), 0], Rr = Math.hypot(T0[0] - piv[0], T0[1] - piv[1]);
  // pad along the sole at the first key
  const fx = Q.rot(W0.ankle_r.q, [1, 0, 0]), rz = r1(Math.atan2(fx[1], fx[0]) / RR.DEG);
  const M1 = mk({ pivot: piv, end: [r1(T0[0]), r1(T0[1]), fz], endSize: [opt.padLen ?? 24, padT, opt.padW ?? 16], endRot: [0, 0, rz], range: [-179, 179], stack: null });
  // knee nudge so the sole point lies on the arc
  const radial = (p) => { const T = GL.targetOf(M1, L.fk(p, contacts), 'arm_r'); return Math.hypot(T[0] - piv[0], T[1] - piv[1]) - Rr; };
  let nudge = 0;
  const footAng = (p) => { const W = L.fk(p, contacts), x = Q.rot(W.ankle_r.q, [1, 0, 0]); return Math.atan2(x[1], x[0]) / RR.DEG; };
  const wrapD = (a) => ((a + 540) % 360) - 180;
  for (let round = 0; round < (opt.alignFoot ? 3 : 1); round++) for (const nm of names) {
    if (opt.alignFoot && round > 0) { // sole parallel to the pad: ankle dorsiflexion so the foot axis turns with the lever
      const p = poses[nm], want = rz + GL.angleOf(M1, L.fk(p, contacts), 'arm_r'), d0 = p.ch.ankle_r.dorsi, g = (d) => { const q = clone(p); q.ch.ankle_r.dorsi = d; return wrapD(footAng(q) - want); };
      let a = -60, b = 30; const ga = g(a); if (ga * g(b) < 0) { for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if ((g(m) < 0) === (ga < 0)) a = m; else b = m; } p.ch.ankle_r.dorsi = +((a + b) / 2).toFixed(2); } else p.ch.ankle_r.dorsi = d0;
    }
    const p = poses[nm], k0 = p.ch.knee_r.flex, f = (d) => { const q = clone(p); q.ch.knee_r.flex = k0 + d; return radial(q); };
    const lim = opt.maxNudge ?? 8, fa = f(-lim), fb = f(lim);
    if (Math.abs(f(0)) < 0.02 || fa * fb > 0) continue;
    let a = -lim, b = lim; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if ((f(m) < 0) === (fa < 0)) a = m; else b = m; }
    const d = (a + b) / 2; p.ch.knee_r.flex = +(k0 + d).toFixed(2); nudge = Math.max(nudge, Math.abs(d));
  }
  if (opt.alignFoot) for (const nm of names) { const p = poses[nm]; if (Math.abs(radial(p)) > 0.05) console.warn(`  key ${nm} off the arc ${radial(p).toFixed(2)}`); }
  const angs = names.map((nm) => GL.angleOf(M1, L.fk(poses[nm], contacts), 'arm_r'));
  const M = mk({ pivot: piv, end: M1.P.end, endSize: M1.P.endSize, endRot: M1.P.endRot, range: G3.rangeOf(Math.min(...angs), Math.max(...angs), 4), ...(opt.stack ? { load: 'stack', stack: typeof opt.stack === 'function' ? opt.stack(piv) : opt.stack } : {}) });
  const ex = GLo.attachMeta(clone(base), meta); ex.poses = poses; ex.keyframes = keyframes; ex.contacts = contacts;
  ex.props = [...(base.props || []).filter((pp) => (opt.keepProps || /^(bench|box|mat|wall)$/).test(pp.kind) && !pp.attach), M.prop, ...(opt.props || [])];
  const rep = GL.track(ex, M, { planted: opt.planted || ex.checks.plantedContacts || [], skip: /^(hand|thumb)_/, n: 800 });
  GLo.kinFromBase(ex, base);
  if (opt.edit) opt.edit(ex, { M, rep, piv, Rr, nudge, fitW: best.w });
  G3.fillDash(ex);
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  pivot ${piv} R ${r1(Rr)} fit ${best.w.toFixed(2)} knee nudge <= ${nudge.toFixed(1)}°\n  ${JSON.stringify({ floor: rep.floor, slide: rep.slide, arms: rep.arms, clear: rep.clear })}`);
  G3.gateArms(id, rep, Object.assign({ maxOffArc: 0.8, minClear: -1.5, ignore: ['arm_l'], ignoreParts: [/^arm_l:/] }, opt.gate || {}));
  return { ex, M, rep };
}

module.exports = { kinRow, barLever, standingFly, sideFly, footLever };
