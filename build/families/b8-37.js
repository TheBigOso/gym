// Batch 8, package b8-37: shared helpers for the band package (hip rotations, leg band work, arm band work).
// Builds on gear-g3attach.js (seated / prone / standing one-leg bases, rhythm, band-loop probe), b7-08.js (meta with the
// five standard phases, final checks), b5-bandcore.js (rack uprights, band props) and gear-attach.js (mini band loop)
// without changing them.
//  - ankleBand / ankleProbe: a band from a fixed anchor to a cuff 7 cm up the shin (body-mounted band end) and its
//    strand scan (clearance from the body, strand length).
//  - proneRot(m, dir): prone hip rotation, knee bent 90 degrees, band to the ankle from a rack upright at the side.
//  - seatedRot(m, dir): seated hip rotation on the end of a bench (external: band from the side; internal: mini band).
const L = require('../lib');
const { V, Q, r1, clone } = L;
const H = require('./hips');
const EQ = require('./equip');
const GA = require('./gear-attach');
const G = require('./gear-g3attach');
const BC = require('./b5-bandcore');
const K = require('./b7-08');

const OFF = [0, 7, 0]; // in the ankle frame: 7 cm up the shin
const BAND_COLOR = '#d9534f';
const ENV = (k, d) => +(process.env[k] ?? d);
function ankleBand(anchor, { off = OFF, side = 'r', id = 'band' } = {}) {
  return { id, kind: 'band', color: BAND_COLOR, anchor: anchor.map(r1), attach: { joint: `ankle_${side}`, offset: off.slice() } };
}
function ankleProbe(anchor, { off = OFF, side = 'r', skip = null } = {}) {
  const sk = skip || new RegExp(`^(shank|calf|foot)_${side}$`);
  const o = { line: { d: 1e9 }, len: [1e9, -1e9] };
  o.end = (W) => V.add(W[`ankle_${side}`].p, Q.rot(W[`ankle_${side}`].q, off));
  o.probe = (W, pz, t = 0) => {
    const e = o.end(W), c = EQ.lineClear(W, anchor, e, 0.6, { skip: sk });
    if (c.d < o.line.d) o.line = { d: +c.d.toFixed(2), id: c.id, t: +t.toFixed(2) };
    const l = V.len(V.sub(e, anchor)); o.len = [Math.min(o.len[0], l), Math.max(o.len[1], l)];
  };
  return o;
}
const fail = (id, msg) => { console.error(`FAIL ${id}: ${msg}`); process.exitCode = 1; };
// shin rotation from the start, seen along the thigh: angle of the knee->ankle vector about the thigh axis
function shinTurn(W0, W) {
  const ax = V.norm(V.sub(W.knee_r.p, W.hip_r.p));
  const pr = (v) => V.norm(V.sub(v, V.scale(ax, V.dot(v, ax))));
  const a = pr(V.sub(W0.ankle_r.p, W0.knee_r.p)), b = pr(V.sub(W.ankle_r.p, W.knee_r.p));
  return V.angle(a, b);
}

// Prone hip rotation. dir 'ext': the foot swings in (toward and over the other leg), band from an upright on the right;
// dir 'int': the foot swings out, band from an upright on the left (strand over the resting leg).
function proneRot(m, dir) {
  const base = G.armsOverhead(G.proneLie());
  const R0 = dir === 'ext' ? ENV('R0', 4) : ENV('R0', -4), R1 = dir === 'ext' ? ENV('R1', -36) : ENV('R1', 36);
  function poseAt(f) {
    const p = clone(base);
    p.ch.knee_r = { flex: 90 }; p.ch.ankle_r = { dorsi: 0 };
    p.ch.hip_r = Object.assign({}, p.ch.hip_r, { rot: r1(R0 + (R1 - R0) * f) });
    return p;
  }
  const { poses, keyframes } = G.rep(poseAt);
  const ex = H.module_(m, [], poses, keyframes);
  const W0 = L.fk(poses.rest), Wm = L.fk(poseAt(0.5)), Wt = L.fk(poses.top);
  const mat = ex.props.find((p) => p.kind === 'mat'); if (mat) mat.center = [r1((W0.head_c1.p[0] + W0.ankle_r.p[0]) / 2 + 10), 0, 0];
  const e0 = V.add(W0.ankle_r.p, Q.rot(W0.ankle_r.q, OFF)), em = V.add(Wm.ankle_r.p, Q.rot(Wm.ankle_r.q, OFF));
  const sgn = dir === 'ext' ? 1 : -1, UZ = r1(e0[2] + sgn * ENV('AZD', 70));
  const rk = BC.uprightZ(r1(em[0]), UZ, { toward: sgn, hookY: 140 }), ANCHOR = rk.anchor(r1(em[1] - (dir === 'ext' ? 8 : 0)));
  ex.props = ex.props.concat([rk.prop, ankleBand(ANCHOR)]);
  const P = ankleProbe(ANCHOR);
  let footMin = 1e9;
  const rep = H.loopReport(ex, { probe: (W, pz, t) => { P.probe(W, pz, t); footMin = Math.min(footMin, H.bottomOf(W, 'foot_r')); } });
  const set = H.setKin(ex);
  set('Knee flexion', 'setup', `≈${Math.round(H.kneeOf(W0, 'r'))}°, shin vertical`); set('Knee flexion', 'peak', 'Unchanged');
  set('Hip rotation', 'setup', `Shin ${Math.abs(R0)}° ${(R0 > 0) === (dir === 'ext') ? 'out' : 'in'} of vertical`); set('Hip rotation', 'peak', `Shin turned ${Math.round(shinTurn(W0, Wt))}° ${dir === 'ext' ? 'in (external rotation)' : 'out (internal rotation)'}, knee on the mat`);
  set('Band', 'setup', `Looped round a rack upright ${Math.abs(r1(UZ - e0[2]))} cm to the ${dir === 'ext' ? 'right' : 'left'} at ${ANCHOR[1]} cm, cuffed 7 cm above the ankle; strand ${Math.round(P.len[0])} cm`); set('Band', 'peak', `Strand ${Math.round(P.len[1])} cm; at least ${r1(P.line.d)} cm from the body`);
  set('Tempo', 'setup', 'Lie 0.8 s'); set('Tempo', 'peak', '1.2 s turn, 0.5 s hold, 1.8 s back');
  if (P.line.d < 0.3) fail(m.exercise.id, `band through the body ${JSON.stringify(P.line)}`);
  if (footMin < 2) fail(m.exercise.id, `foot low ${footMin}`);
  const out = K.finish(ex, rep, { measure: 'kneeFlexion' });
  console.log(`${m.exercise.name}: wrote ${out}\n  ${JSON.stringify(rep)} line ${JSON.stringify(P.line)} len ${P.len.map(Math.round)} foot ${footMin.toFixed(1)}`);
  return ex;
}

// Seated hip rotation on the end of a bench, knee bent 90 degrees, the right foot hovering. dir 'ext': the foot swings in
// against a band from a rack upright on the right; dir 'int': the foot swings out against a mini band round both ankles.
function seatedRot(m, dir) {
  const S = G.seatedBase({ seatH: +(process.env.SH ?? 49), half: dir === 'ext' ? 19 : 14, toe: 2, hipAbd: 5, pitch: +(process.env.PT ?? 0), handBack: 15, handZ: 13, benchLen: 70 });
  const contacts = [...S.contacts.arms, S.contacts.legs[1]];
  const R0 = dir === 'ext' ? ENV('R0', 4) : ENV('R0', -2), R1 = dir === 'ext' ? ENV('R1', -34) : ENV('R1', 34);
  function poseAt(f) {
    let p = clone(S.pose);
    p.ik = { leg_l: { target: S.FOOT.l.slice(), weight: 1 } };
    p = H.fitLeg(p, 'l', S.contacts.legs[1], S.FOOT.l, { rot: -2 });
    p.ch.hip_r = { flex: 90, abd: 6, rot: r1(R0 + (R1 - R0) * f) }; p.ch.knee_r = { flex: 90 }; p.ch.ankle_r = { dorsi: 0 };
    return G.handsOn(p, S.contacts.arms, S.HAND, { protract: -8, elevate: -8 });
  }
  const { poses, keyframes } = G.rep(poseAt);
  const ex = H.module_(m, contacts, poses, keyframes);
  const W0 = L.fk(poses.rest, contacts), Wm = L.fk(poseAt(0.5), contacts), Wt = L.fk(poses.top, contacts);
  let P = null, B = null, ANCHOR = null, UZ = 0;
  if (dir === 'ext') {
    const em = V.add(Wm.ankle_r.p, Q.rot(Wm.ankle_r.q, OFF));
    UZ = r1(em[2] + ENV('AZD', 75));
    const rk = BC.uprightZ(r1(em[0]), UZ, { toward: 1, hookY: 140 }); ANCHOR = rk.anchor(r1(em[1]));
    ex.props = [S.bench.prop, rk.prop, ankleBand(ANCHOR)];
    P = ankleProbe(ANCHOR);
  } else {
    const band = GA.bandLoop({ where: 'ankles', id: 'miniband' });
    ex.props = [S.bench.prop, band]; B = G.bandProbe(band);
  }
  let footMin = 1e9, legGap = 1e9;
  const rep = H.loopReport(ex, { planted: ['arm_r', 'arm_l', 'leg_l'], probe: (W, pz, t) => {
    if (P) P.probe(W, pz, t); if (B) B.probe(W);
    footMin = Math.min(footMin, H.bottomOf(W, 'foot_r'));
    legGap = Math.min(legGap, EQ.segmentClear(W, W.ankle_r.p, W.knee_r.p, 5, { skip: /_r$/ }).d);
  } });
  const set = H.setKin(ex);
  set('Knee flexion', 'setup', `≈${Math.round(H.kneeOf(W0, 'r'))}°, thigh on the bench`); set('Knee flexion', 'peak', 'Unchanged');
  set('Hip rotation', 'setup', 'Shin about vertical, foot just off the floor'); set('Hip rotation', 'peak', `Shin turned ${Math.round(shinTurn(W0, Wt))}° ${dir === 'ext' ? 'in (external rotation)' : 'out (internal rotation)'}, knee still`);
  if (P) { set('Band', 'setup', `Looped round a rack upright ${r1(UZ - W0.ankle_r.p[2])} cm to the right at ${ANCHOR[1]} cm, cuffed 7 cm above the ankle; strand ${Math.round(P.len[0])} cm`); set('Band', 'peak', `Strand ${Math.round(P.len[1])} cm; at least ${r1(P.line.d)} cm from the body`); }
  else { set('Band', 'setup', `Mini loop round both ankles (${Math.round(B.gap[0])} cm apart)`); set('Band', 'peak', `Stretched to ${Math.round(B.gap[1])} cm as the right foot swings out`); }
  set('Tempo', 'setup', 'Seated 0.8 s'); set('Tempo', 'peak', '1.2 s turn, 0.5 s hold, 1.8 s back');
  if (P && P.line.d < 0.3) fail(m.exercise.id, `band through the body ${JSON.stringify(P.line)}`);
  if (B && B.clear < 0) fail(m.exercise.id, 'legs overlap inside the band');
  if (footMin < 0.5) fail(m.exercise.id, `foot scuffs the floor ${footMin}`);
  if (legGap < 0) fail(m.exercise.id, `right shin into the left leg ${legGap}`);
  const out = K.finish(ex, rep, { measure: 'kneeFlexion' });
  console.log(`${m.exercise.name}: wrote ${out}\n  ${JSON.stringify(rep)} ${P ? 'line ' + JSON.stringify(P.line) : 'band ' + G.fmt(B.gap)} foot ${footMin.toFixed(1)} legGap ${legGap.toFixed(1)}`);
  return ex;
}


// Side step out and back in a half squat holding a Pallof press: the stepping body of b7-08 stepOut (b4-power lunge-family
// body; right foot out and back, then the left) with both hands pressed out at arm's length in front of the chest on one
// band from a rack upright on the right (b5-bandcore armSide on each pose, grip fixed relative to the shoulders).
// Phase ids: setup, outR, inR, outL, inL. opt: { half, step, knee, wide, lift, pitch, reach, drop, gz, anchorZ }
function stepPallof(m, opt = {}) {
  const P = require('./b4-power');
  const BCo = require('./b5-bandcore');
  const o = Object.assign({ half: 13, step: 26, knee: 40, wide: 46, lift: 5, pitch: -10, reach: 50.5, drop: 10, gz: 2.2, anchorZ: 95 }, opt);
  const F = P.makeFamily({ toe: 8, half: o.half });
  const fl = (z, x = {}) => Object.assign({ c: 'flat', x: 0, z }, x);
  const up = (z, lift = o.lift) => fl(z, { lift, w: 0 });
  const cfg = (r, l, z, side, knee) => ({ feet: { r, l }, z, side, knee, pitch: o.pitch, spine: { l5: -2, t12: 0, t6: 1 }, shX: 4 + o.pitch * -0.1, sc: { protract: 4, elevate: 0 }, neck: P.levelNeck(-o.pitch + 1) });
  const Z = { r0: o.half, l0: -o.half, r1: o.half + o.step, l1: -o.half - o.step };
  const Bd = {
    s0: cfg(fl(Z.r0), fl(Z.l0), 0, 'r', o.knee),
    rUp: cfg(up(Z.r0 + o.step * 0.5), fl(Z.l0), -3, 'l', o.knee + 3), rReach: cfg(up(Z.r1 - 1.5, 1.2), fl(Z.l0), 3, 'l', o.knee + 2), rDn: cfg(fl(Z.r1), fl(Z.l0), o.step / 2, 'r', o.wide),
    rUpB: cfg(up(Z.r0 + o.step * 0.5), fl(Z.l0), -3, 'l', o.knee + 3), rInB: cfg(up(Z.r0 + 1.5, 1.2), fl(Z.l0), -2, 'l', o.knee + 2),
    lUp: cfg(fl(Z.r0), up(Z.l0 - o.step * 0.5), 3, 'r', o.knee + 3), lReach: cfg(fl(Z.r0), up(Z.l1 + 1.5, 1.2), -3, 'r', o.knee + 2), lDn: cfg(fl(Z.r0), fl(Z.l1), -o.step / 2, 'r', o.wide),
    lUpB: cfg(fl(Z.r0), up(Z.l0 - o.step * 0.5), 3, 'r', o.knee + 3), lInB: cfg(fl(Z.r0), up(Z.l0 - 1.5, 1.2), 2, 'r', o.knee + 2),
  };
  // grip in front of the chest at arm's length, fixed relative to the mid-shoulder point
  const spec = (W) => {
    const S = W.shoulder_r.p, M = V.scale(V.add(W.shoulder_r.p, W.shoulder_l.p), 0.5), g = [M[0] + o.reach, M[1] - o.drop, M[2] + o.gz];
    const d = V.sub(g, S), e = V.add(S, V.scale(V.norm(V.add(d, [0, -2, 0.5])), L.UA));
    return { grip: g, axis: [0, 1, 0], palm: [0, 0, -1], wPalm: 2, elbow: e, wElbow: 0.1, guess: { plane: 80, elev: 80, axial: 20, pron: 40, flex: 10 } };
  };
  const poses = {}, err = {};
  for (const [n, c] of Object.entries(Bd)) {
    const b = P.body(F, c); delete b.__spec;
    let q = BCo.armSide(b, F.contacts, 'r', spec); err[n] = q.__err;
    q = BCo.armSide(q, F.contacts, 'l', spec); delete q.__err;
    poses[n] = q;
  }
  poses.rDnH = clone(poses.rDn); poses.lDnH = clone(poses.lDn); poses.s1 = clone(poses.s0); poses.s2 = clone(poses.s0);
  const ph = Object.fromEntries(m.timeline.phases.map((p) => [p.id, p])), D = m.timeline.duration;
  const at = (p, k) => +(p.start + (p.end - p.start) * k).toFixed(3);
  const keyframes = [{ t: 0, pose: 's0' }, { t: ph.setup.end, pose: 's0' },
    { t: at(ph.outR, 0.3), pose: 'rUp' }, { t: at(ph.outR, 0.6), pose: 'rReach' }, { t: at(ph.outR, 0.78), pose: 'rDn' }, { t: ph.outR.end, pose: 'rDnH' },
    { t: at(ph.inR, 0.3), pose: 'rUpB' }, { t: at(ph.inR, 0.6), pose: 'rInB' }, { t: at(ph.inR, 0.8), pose: 's1' },
    { t: at(ph.outL, 0.3), pose: 'lUp' }, { t: at(ph.outL, 0.6), pose: 'lReach' }, { t: at(ph.outL, 0.78), pose: 'lDn' }, { t: ph.outL.end, pose: 'lDnH' },
    { t: at(ph.inL, 0.3), pose: 'lUpB' }, { t: at(ph.inL, 0.6), pose: 'lInB' }, { t: at(ph.inL, 0.8), pose: 's2' }, { t: D, pose: 's0' }];
  const ex = H.module_(m, F.contacts, poses, keyframes);
  const W0 = L.fk(poses.s0, F.contacts), g0 = EQ.barAt(W0).c;
  const rk = BCo.uprightX(r1(g0[0] - 12), o.anchorZ, { toward: -1, hookY: 175 }), ANCHOR = rk.anchor(r1(g0[1]));
  ex.props = (ex.props || []).concat([rk.prop, BCo.band('band', { joint: 'wrist_r', with: 'wrist_l' }, ANCHOR)]);
  const lr = F.report(ex);
  let footMin = 1e9, band = { d: 1e9 }, len = [1e9, -1e9], gw = [1e9, -1e9];
  const tl = L.R.buildTimeline(ex);
  for (let i = 0; i <= 800; i++) {
    const t = (i / 800) * D, pz = tl.pose(t), W = L.R.evalPose(L.rig, pz, ex.contacts);
    for (const s of ['r', 'l']) if ((pz.ik[`leg_${s}`].weight ?? 1) < 0.5) footMin = Math.min(footMin, H.bottomOf(W, `foot_${s}`));
    for (const st of BCo.strands(W, ex.props.filter((p) => p.kind === 'band'))) {
      const c = EQ.lineClear(W, st[0], st[1], 0.6, { skip: /^(hand|thumb|forearm)_(r|l)$/ }); if (c.d < band.d) band = { d: +c.d.toFixed(2), id: c.id, t: +t.toFixed(2) };
      const l = V.len(V.sub(st[1], st[0])); len = [Math.min(len[0], l), Math.max(len[1], l)];
    }
    const w = EQ.barAt(W).width; gw = [Math.min(gw[0], w), Math.max(gw[1], w)];
  }
  const rep = H.loopReport(ex, {});
  rep.slide = lr.slide;
  if (lr.slide > 0.05) fail(m.exercise.id, `planted feet slide ${lr.slide}`);
  if (footMin < -0.3) fail(m.exercise.id, `swinging foot into the floor ${footMin}`);
  if (band.d < 0.3) fail(m.exercise.id, `band through the body ${JSON.stringify(band)}`);
  return { ex, rep, err, footMin, band, len, gw, ANCHOR, poses, W0, Ww: L.fk(poses.rDn, F.contacts), o };
}

module.exports = { stepPallof, OFF, ENV, ankleBand, ankleProbe, fail, shinTurn, proneRot, seatedRot };
