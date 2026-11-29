// Batch 8 package b8-46: helpers for the b8-46 authors. Builds on b4-curls2 (chestOnPad, handleArm, hingeCurl), b3-curls,
// b3-back, b6-04 (flyPathAx), b3-chest and b7-14 without changing them.
//   - padCurl(meta, opt): the chest-on-incline-pad curl of author-dumbbell-prone-incline-curl.js with a handle axis at the
//     bottom (axisB) and at the top (axisT), so the forearm can turn during the curl (twist curl).
//   - flyPathTw(pose, { dTop, dBot, elbow, n, palmAt(F, f) }): b6-04 flyPathAx with a palm wish that varies along the arc
//     (f = 0 top .. 1 bottom), for the twisted flys.
const L = require('../lib');
const { V, R, Q, r1, clone } = L;
const C = require('./b3-curls');
const B3 = require('./b3-back');
const K = require('./b4-curls2');
const D = require('./dumbbell');
const C3 = require('./b3-chest');

function padCurl(meta, { label, ang, along, foot, hangOut = 3, hx = 0.5, flexTop = 128, tgt = [6, 0, 2], neck = -14, head = -16, knee, hip, axisB = [0, 0, 1], axisT = null, pronEase, side = null, bodySkip = [], guesses = null }) {
  const P = K.chestOnPad({ ang, along, foot, neck, head, knee, hip });
  const { bench, contacts, body } = P;
  const base = clone(body);
  for (const s of ['r', 'l']) base.ch[`sc_${s}`] = { protract: 4, elevate: 0 };
  const W0 = L.fk(base, contacts), S = W0.shoulder_r.p;
  const FS = [0, 0.2, 0.4, 0.6, 0.8, 1];
  const reach = 61.3;
  const p0 = K.handleArm(base, [S[0] + hx, S[1] - Math.sqrt(reach * reach - hangOut * hangOut), S[2] + hangOut], { axis: axisB, guesses: guesses || [[60, 75, 20, 8, 0], [90, 60, 0, 8, 0], [30, 80, 40, 8, 0]], contacts, minElev: 8 });
  const keysR = K.hingeCurl(p0, { flexTop, target: V.add(S, tgt), axisB, axisT, FS, contacts, pronEase });
  const poses = {}, names = [];
  keysR.forEach((q, i) => {
    delete q.__cost; K.mirrorArmTo(q); B3.wrapPose(q); if (i) K.unwrapTo(q, poses[names[i - 1]]);
    poses[`c${i}`] = q; names.push(`c${i}`);
  });
  const top = names[names.length - 1];
  poses.squeeze = clone(poses[top]); for (const s of ['r', 'l']) poses.squeeze.ch[`elbow_${s}`].flex = r1(poses.squeeze.ch[`elbow_${s}`].flex + 2);
  const ph = (id) => C.phase(meta, id);
  const keyframes = K.keys(names, FS, { t0: ph('lift').start, t1: ph('lift').end, t2: ph('top').end, t3: ph('lower').end, D: meta.timeline.duration, squeeze: 'squeeze' });
  const props = [bench.prop, ...C.dumbbells(['r', 'l'])];
  const ex = K.assemble(meta, { contacts, poses, keyframes, props });
  const rep = K.report(ex, { boxes: P.boxes });
  const sw = B3.sweep(ex, { held: [{ side: 'r', grip: 'handle', size: D.DB }, { side: 'l', grip: 'handle', size: D.DB }], fixed: ['pelvis', 'ankle_r', 'ankle_l'], boxes: P.boxes, bodySkip: ['chest', 'pecs_r', 'pecs_l', 'ribcage', 'abdomen', ...bodySkip] }, 400);
  const Wb = L.fk(poses.c0, contacts), Wt = L.fk(poses.squeeze, contacts);
  C.fillCurlKin(ex, Wb, Wt, poses.c0, poses.squeeze, 'r', ['Arms hanging 0.8 s', '1.2 s up, 0.3 s squeeze, 2.3 s down, 1.0 s at the bottom']);
  C.setKin(ex, 'Bench angle', 'setup', `${ang}° back pad (80 cm), seat 45 cm`);
  C.setKin(ex, 'Bench angle', 'peak', `Trunk ≈${Math.round(90 - B3.trunkLean(Wb))}° above horizontal, along the pad`);
  C.setKin(ex, 'Chest on the pad', 'setup', `Chest on the pad; head ${r1(P.along(Wb, 'head_c1') - P.PAD)} cm past the top edge`);
  C.setKin(ex, 'Chest on the pad', 'peak', 'Unchanged (the trunk does not move)');
  const tf = B3.trunkLean(Wb);
  ex.checks.measure = { name: 'trunkFlexion', min: Math.floor(tf - 3), max: Math.ceil(tf + 3) };
  console.log(`${label}: wrote ${L.write(ex)}\n  ${JSON.stringify(Object.assign(rep, { sw: { dbBox: sw.dbBox, bodyBox: sw.bodyBox, drift: sw.drift, dbBody: sw.dbBody }, trunk: r1(tf), pron: [poses.c0.ch.wrist_r.pron, poses.squeeze.ch.wrist_r.pron] }))}`);
  K.fail(rep, label, [[sw.drift < 0.05, 'pelvis or feet drift'], [sw.dbBox >= 0, 'dumbbell into the bench']]);
  return { ex, poses, contacts, P };
}

// b6-04 flyPathAx with palmAt(F, f) (f = 0 at dTop .. 1 at dBot)
function flyPathTw(pose, { dTop, dBot, elbow = 20, n = 6, palmAt, seeds, wPalm = 6 }) {
  const W = L.fk(pose), F = C3.trunkFrame(W), S = W.shoulder_r.p, a = V.norm(dTop), b = V.norm(dBot);
  const out = []; let prev = null;
  for (let i = 0; i <= n; i++) {
    const f = i / n, d = C3.slerpV(a, b, f), d2 = C3.slerpV(a, b, Math.min(1, f + 0.01)), d1 = C3.slerpV(a, b, Math.max(0, f - 0.01));
    const tan = V.norm(V.sub(d2, d1)), bend = V.norm(V.sub(V.scale(tan, -1), V.scale(d, V.dot(V.scale(tan, -1), d))));
    const E = V.add(S, V.scale(d, L.UA)), prevCh = prev && clone(prev.ch);
    const extra = (Wx, qq) => [...V.sub(Wx.elbow_r.p, E).map((v) => v * 3), (V.dot(V.norm(V.sub(Wx.wrist_r.p, Wx.elbow_r.p)), bend) - Math.sin(elbow * R.DEG)) * 6]
      .concat(prev ? [(qq.ch.wrist_r.pron - prevCh.wrist_r.pron) * 0.01, (qq.ch.shoulder_r.axial - prevCh.shoulder_r.axial) * 0.01] : [])
      .concat((() => { const fa = V.norm(V.sub(Wx.wrist_r.p, Wx.elbow_r.p)), P0 = palmAt(F, f), tg = V.norm(V.sub(P0, V.scale(fa, V.dot(P0, fa)))); return V.sub(V.norm(Q.rot(Wx.wrist_r.q, [1, 0, 0])), tg).map((v) => v * wPalm); })());
    const sd = prev ? [{ shoulder_r: prevCh.shoulder_r, elbow_r: prevCh.elbow_r, wrist_r: prevCh.wrist_r }] : (seeds || [{ shoulder_r: { plane: 90, elev: 90, axial: 0 }, elbow_r: { flex: elbow }, wrist_r: { pron: 0, flex: 0, dev: 0 } }, { shoulder_r: { plane: 90, elev: 90, axial: 90 }, elbow_r: { flex: elbow }, wrist_r: { pron: 0, flex: 0, dev: 0 } }, { shoulder_r: { plane: 90, elev: 90, axial: -90 }, elbow_r: { flex: elbow }, wrist_r: { pron: 90, flex: 0, dev: 0 } }, { shoulder_r: { plane: 90, elev: 90, axial: 0 }, elbow_r: { flex: elbow }, wrist_r: { pron: 180, flex: 0, dev: 0 } }, { shoulder_r: { plane: 100, elev: 110, axial: 30 }, elbow_r: { flex: elbow }, wrist_r: { pron: -90, flex: 0, dev: 0 } }]);
    const q = C3.solveArmDB(pose, { c: null, ax: null, elbowFlex: elbow, seeds: sd, extra });
    out.push({ f, pose: q }); prev = q;
  }
  return out;
}

// Twisted fly on a flat or incline bench (author-dumbbell-fly.js layout): palms toward the feet with the handles in line at
// the top, turning to face each other early in the opening, palms up in the stretch; the reverse on the way up.
function twistFly(meta, { angle, elbow = 22, dip = 4, toFeet = 12, topOut = 0.06, label, twistEnd = 0.5 }) {
  const H = require('./hips');
  const T = C3.phaseT(meta), { B, base, contacts, foot } = C3.benchBase(angle);
  const W0 = L.fk(base, contacts), F0 = C3.trunkFrame(W0);
  const dTop = V.norm(V.add(V.scale(F0.v, 1), V.scale(F0.w, topOut))), dBot = C3.upperArmDir(F0, 90 - toFeet, dip);
  const palmAt = (F, f) => { const fly = C3.slerpV(V.scale(F.w, -1), F.v, f), tw = Math.max(0, 1 - f / twistEnd); return V.norm(V.add(V.scale(fly, 1 - tw), V.scale(F.u, -tw))); };
  const raw = flyPathTw(base, { dTop, dBot, elbow, n: 6, palmAt });
  const path = raw.map((k) => ({ f: 1 - k.f, pose: C3.mirrorArm(C3.strip(k.pose)) })).reverse();
  const settle = C3.mirrorArm(C3.strip(flyPathTw(base, { dTop, dBot: C3.upperArmDir(F0, 90 - toFeet, dip - 1.5), elbow, n: 1, palmAt, seeds: [{ shoulder_r: raw[0].pose.ch.shoulder_r, elbow_r: raw[0].pose.ch.elbow_r, wrist_r: raw[0].pose.ch.wrist_r }] })[1].pose));
  const { poses, keyframes } = C3.repKeys(path, T, settle);
  const ex = H.module_(meta, contacts, poses, keyframes);
  const bp = ex.props.find((p) => p.id === 'bench'); Object.assign(bp, B.prop, { id: 'bench' });
  let elbowR = [999, -999];
  const sw = C3.sweep(ex, B, { grips: [{ side: 'r', grip: 'handle' }, { side: 'l', grip: 'handle' }], probe: (W) => { const e = C3.elbowFlexOf(W); elbowR = [Math.min(elbowR[0], e), Math.max(elbowR[1], e)]; } });
  const Wt = L.fk(poses.top, contacts), Wb = L.fk(poses.bottom, contacts), set = H.setKin(ex), d = (v) => `≈${Math.round(v)}°`;
  const dbT = C3.dbAt(Wt, 'r'), dbB = C3.dbAt(Wb, 'r');
  const fromVert = (W) => V.angle(V.sub(W.elbow_r.p, W.shoulder_r.p), [0, 1, 0]);
  set('Bench angle', 'setup', angle ? `${angle}° back pad, flat seat` : 'Flat (0°)'); set('Bench angle', 'peak', angle ? 'Glutes in the crease, upper back and head on the pad' : 'Glutes on the seat, upper back and head on the pad');
  set('Elbow flexion', 'setup', `${d(C3.elbowFlexOf(Wt))} flexion`); set('Elbow flexion', 'peak', `${d(C3.elbowFlexOf(Wb))} at the bottom; ${r1(elbowR[0])}-${r1(elbowR[1])}° through the loop`);
  set('Arm opening', 'setup', `Upper arm ${d(fromVert(Wt))} from vertical`); set('Arm opening', 'peak', `${d(fromVert(Wb))} from vertical at the bottom, ${toFeet}° toward the hips`);
  set('Upper arm depth', 'setup', '–'); set('Upper arm depth', 'peak', `${d(C3.armDip(Wb))} below the back plane`);
  set('Grip', 'setup', `Palms toward the feet, handles in line (pron ${poses.top.ch.wrist_r.pron}); inner ends ${r1(2 * dbT.c[2] - 32)} cm apart`); set('Grip', 'peak', `Twisted to palms up in the stretch (pron ${poses.bottom.ch.wrist_r.pron}); dumbbell centres ${r1(2 * dbB.c[2])} cm apart`);
  set('Knee flexion', 'setup', `${d(H.kneeOf(W0, 'r'))}, feet ${2 * foot[2]} cm apart`); set('Knee flexion', 'peak', 'Unchanged (feet planted)');
  set('Tempo', 'setup', `Top ${T.h} s`); set('Tempo', 'peak', `${r1(T.b - T.h)} s down, ${r1(T.p - T.b)} s stretch, ${r1(T.r - T.p)} s up, ${r1(T.D - T.r)} s squeeze`);
  const tf = V.angle(V.sub(W0.neck_c7.p, W0.pelvis.p), [0, 1, 0]);
  ex.checks.measure = { name: 'trunkFlexion', min: Math.floor(tf - 3), max: Math.ceil(tf + 3) };
  const costs = raw.map((k) => +k.pose.__cost.toFixed(3));
  console.log(`${label}: wrote ${L.write(ex)}\n  costs ${costs} pron ${path.map((k) => k.pose.ch.wrist_r.pron)} elbow ${elbowR.map(r1)}\n  sweep ${JSON.stringify(sw)}`);
  if (sw.slide > 0.05) { console.error('FAIL: planted foot slides'); process.exitCode = 1; }
  if (sw.dbBody > 0.5 || sw.dbBench > 0 || sw.dbFloor < 0 || sw.dbGap < 0.5 || sw.bodyBench > 2.5 || Math.max(...costs) > 1) { console.error('FAIL: dumbbell or body collision / unsolved key'); process.exitCode = 1; }
  return ex;
}

module.exports = { padCurl, flyPathTw, twistFly };
