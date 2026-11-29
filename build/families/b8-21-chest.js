// b8-21: incline twisted fly (b3-chest flyPath with the handle axis turning through the arc).
const L = require('../lib');
const { V, R, r1, clone } = L;
const C = require('./b3-chest');
const H = require('./hips');

// path like b3-chest flyPath; axOf(f, F) = handle axis at fraction f (0 top .. 1 bottom)
function twistPath(pose, { dTop, dBot, elbow = 22, n = 6, axOf }) {
  const W = L.fk(pose), F = C.trunkFrame(W), S = W.shoulder_r.p, a = V.norm(dTop), b = V.norm(dBot);
  const out = []; let prev = null;
  for (let i = 0; i <= n; i++) {
    const f = i / n, d = C.slerpV(a, b, f), d2 = C.slerpV(a, b, Math.min(1, f + 0.01)), d1 = C.slerpV(a, b, Math.max(0, f - 0.01));
    const tan = V.norm(V.sub(d2, d1)), bend = V.norm(V.sub(V.scale(tan, -1), V.scale(d, V.dot(V.scale(tan, -1), d))));
    const E = V.add(S, V.scale(d, L.UA)), prevCh = prev && clone(prev.ch);
    const extra = (Wx, qq) => [...V.sub(Wx.elbow_r.p, E).map((v) => v * 3), (V.dot(V.norm(V.sub(Wx.wrist_r.p, Wx.elbow_r.p)), bend) - Math.sin(elbow * R.DEG)) * 6]
      .concat(prev ? [(qq.ch.wrist_r.pron - prevCh.wrist_r.pron) * 0.004, (qq.ch.shoulder_r.axial - prevCh.shoulder_r.axial) * 0.004] : []);
    const seeds = prev ? [{ shoulder_r: prevCh.shoulder_r, elbow_r: prevCh.elbow_r, wrist_r: prevCh.wrist_r }] : [{ shoulder_r: { plane: 90, elev: 90, axial: 0 }, elbow_r: { flex: elbow }, wrist_r: { pron: 160, flex: 0, dev: 0 } }, { shoulder_r: { plane: 90, elev: 90, axial: -60 }, elbow_r: { flex: elbow }, wrist_r: { pron: 120, flex: 0, dev: 0 } }, { shoulder_r: { plane: 90, elev: 90, axial: 40 }, elbow_r: { flex: elbow }, wrist_r: { pron: 90, flex: 0, dev: 0 } }];
    const q = C.solveArmDB(pose, { c: null, ax: axOf(f, F), elbowFlex: elbow, seeds, extra });
    out.push({ f, pose: q }); prev = q;
  }
  return out;
}

function twistFly(meta, { angle = 30, elbow = 22, dip = 4, toFeet = 12, topOut = 0.2, label }) {
  const T = C.phaseT(meta), { B, base, contacts, foot } = C.benchBase(angle);
  const W0 = L.fk(base, contacts), F = C.trunkFrame(W0);
  const dTop = V.norm(V.add([0, 1, 0], V.scale(F.w, topOut))), dBot = C.upperArmDir(F, 90 - toFeet, dip);
  // top: handles in line across the body (palms toward the feet); turning to neutral (along the trunk) by mid-arc
  const axOf = (f, Fr) => { const u = Math.min(1, f / 0.6), k = u * u * (3 - 2 * u); return V.norm(C.slerpV(V.norm(Fr.w), V.norm(Fr.u), k)); };
  const path = twistPath(base, { dTop, dBot, elbow, n: 6, axOf }).map((k) => ({ f: 1 - k.f, pose: C.mirrorArm(C.strip(k.pose)) })).reverse();
  const { poses, keyframes } = C.repKeys(path, T, null);
  const ex = H.module_(meta, contacts, poses, keyframes);
  ex.props.find((p) => p.id === 'bench').center = B.prop.center;
  const sw = C.sweep(ex, B, { grips: [{ side: 'r', grip: 'handle' }, { side: 'l', grip: 'handle' }] });
  const Wt = L.fk(poses.top, contacts), Wb = L.fk(poses.bottom, contacts), set = H.setKin(ex), d = (v) => `≈${Math.round(v)}°`;
  const dbT = C.dbAt(Wt, 'r'), dbB = C.dbAt(Wb, 'r');
  const fromVert = (W) => V.angle(V.sub(W.elbow_r.p, W.shoulder_r.p), [0, 1, 0]);
  set('Bench angle', 'setup', `${angle}° back pad, flat seat`); set('Bench angle', 'peak', 'Glutes on the seat, upper back and head on the pad');
  set('Elbow flexion', 'setup', `${d(C.elbowFlexOf(Wt))} flexion`); set('Elbow flexion', 'peak', `${d(C.elbowFlexOf(Wb))} at the bottom`);
  set('Arm opening', 'setup', `Upper arm ${d(fromVert(Wt))} from vertical`); set('Arm opening', 'peak', `${d(fromVert(Wb))} from vertical at the bottom`);
  set('Upper arm depth', 'setup', '–'); set('Upper arm depth', 'peak', `${d(C.armDip(Wb))} below the back plane`);
  set('Grip', 'setup', `Pronated at the top: palms toward the feet, handles in line, inner ends ${r1(2 * dbT.c[2] - 32)} cm apart`); set('Grip', 'peak', `Turned to neutral by mid-arc, palms up in the stretch; centres ${r1(2 * dbB.c[2])} cm apart`);
  set('Knee flexion', 'setup', `${d(H.kneeOf(W0, 'r'))}, feet ${2 * foot[2]} cm apart`); set('Knee flexion', 'peak', 'Unchanged (feet planted)');
  set('Tempo', 'setup', `Top ${T.h} s`); set('Tempo', 'peak', `${r1(T.b - T.h)} s down, ${r1(T.p - T.b)} s stretch, ${r1(T.r - T.p)} s up, ${r1(T.D - T.r)} s squeeze`);
  const tf = V.angle(V.sub(W0.neck_c7.p, W0.pelvis.p), [0, 1, 0]);
  ex.checks.measure = { name: 'trunkFlexion', min: Math.floor(tf - 3), max: Math.ceil(tf + 3) };
  console.log(`${label}: wrote ${L.write(ex)}\n  pron ${Object.entries(poses).map(([k, q]) => `${k}:${r1(q.ch.wrist_r.pron)}`).join(' ')}\n  sweep ${JSON.stringify(sw)}`);
  if (sw.slide > 0.05) { console.error('FAIL: planted foot slides'); process.exitCode = 1; }
  if (sw.dbBody > 0.5 || sw.dbBench > 0 || sw.dbFloor < 0 || sw.dbGap < 1 || sw.bodyBench > 2.5) { console.error('FAIL: dumbbell or body collision'); process.exitCode = 1; }
  return ex;
}
module.exports = { twistFly, twistPath };
