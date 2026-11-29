// Batch 8, package b8-44 (mostly one-arm dumbbell work): shared helpers for the package's authors. Builds on
// b3-curls.js (standing curl arm channels, loop check), b7-13.js (compact meta through g3-meta, easeTimes, setMeasure)
// without changing them.
//   - meta(spec): b7-13 meta() with the one-arm defaults (laterality 'Unilateral', authored on the right).
//   - standingOneArm(meta, opt): a standing one-dumbbell curl family (right arm works, the free left arm hangs relaxed
//     at the side); keys are arm states named in opt.arms and placed with opt.keys [[t, name]].
//   - report(ex, rep, extra): writes the module and fails on slides, floor or dumbbell clearance problems.
const L = require('../lib');
const C = require('./b3-curls');
const M = require('./b7-13');

const meta = (spec) => M.meta(Object.assign({ laterality: 'Unilateral (one arm at a time)', side: 'right' }, spec));
// free arm hanging relaxed at the side (palm facing the thigh)
const FREE = { plane: 15, elev: 9, flex: 10, pron: 80 };

function standingOneArm(m, { arms, keys, free = FREE, stance, measurePad = 3, measure = 'kneeFlexion', kin }) {
  const set = {};
  for (const [n, a] of Object.entries(arms)) set[n] = { r: a, l: free };
  const { contacts, poses } = C.standing(set, stance ? { stance } : {});
  const keyframes = keys.map(([t, pose]) => ({ t: +t.toFixed(3), pose }));
  const ex = C.assemble(m, { contacts, poses, keyframes, props: C.dumbbells(['r']) });
  const rep = C.loopCheck(ex, { sides: ['r'] });
  M.setMeasure(ex, measure, measurePad);
  if (kin) C.fillCurlKin(ex, L.fk(poses[kin[0]], contacts), L.fk(poses[kin[1]], contacts), poses[kin[0]], poses[kin[1]], 'r', kin[2]);
  return { ex, rep, poses, contacts };
}

function report(ex, rep, extra = []) {
  console.log(`${ex.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify(rep)}`);
  const bad = [rep.slide > 0.05 && `planted slide ${rep.slide}`, rep.floor != null && rep.floor < -0.5 && `below floor ${rep.floor}`,
    rep.body && rep.body.d < 0 && `dumbbell in the body ${JSON.stringify(rep.body)}`, rep.dbFloor != null && rep.dbFloor < 0 && `dumbbell below floor ${rep.dbFloor}`, ...extra].filter(Boolean);
  for (const b of bad) console.error(`FAIL ${ex.exercise.id}: ${b}`);
  if (bad.length) process.exitCode = 1;
}

const CURL_KIN = (grip) => [['Elbow flexion', 'Nearly straight to about 130-140 degrees; mean elbow range in curls is about 117-123 degrees (Marcolin 2018)', ['marcolin2018']],
  ['Forearm rotation', grip, ['coratella2023']],
  ['Upper arm', 'By the side, little forward drift at the top (clinical opinion)'],
  ['Tempo', 'About 1.2 s up, short squeeze, 2-2.5 s down (clinical opinion)']];
const DB_ONE = { cautions: ['Keep the free arm relaxed and the trunk still; do not lean away from the dumbbell.'] };

module.exports = { meta, FREE, standingOneArm, report, CURL_KIN, DB_ONE, C, M, L };

/* ---------------- one-arm chest-on-pad curls (prone incline / spider) ---------------- */
// The batch 4 chest-on-pad curl builder (author-dumbbell-prone-incline-curl.js) with one dumbbell: the right arm curls
// about the elbow hinge, the free left arm hangs still beside the pad (its first-key pose). axisB: dumbbell axis at the
// bottom ([0,0,1] palm forward, [1,0,0] thumb forward / neutral, [0,0,-1] palm back / overhand); keepPron holds the forearm
// rotation of the bottom key through the curl (hammer and reverse grips).
function chestPadCurlOne(m, { ang, along, foot, hangOut = 3, flexTop = 128, tgt = [6, 0, 2], neck = -14, head = -16, axisB = [0, 0, 1], keepPron = false, tempo, gripWord, axial = 0, axialW = 0.005, axisT }) {
  const { V, r1, clone } = L;
  const B3 = require('./b3-back'), K = require('./b4-curls2'), D = require('./dumbbell');
  const P = K.chestOnPad({ ang, along, foot, neck, head });
  const { bench, contacts, body } = P;
  const base = clone(body);
  for (const s of ['r', 'l']) base.ch[`sc_${s}`] = { protract: 4, elevate: 0 };
  const W0 = L.fk(base, contacts), S = W0.shoulder_r.p;
  const FS = [0, 0.2, 0.4, 0.6, 0.8, 1], reach = 61.3;
  const p0 = K.handleArm(base, [S[0] + 0.5, S[1] - Math.sqrt(reach * reach - hangOut * hangOut), S[2] + hangOut], { axis: axisB, guesses: [[60, 75, 20, 8, 0], [90, 60, 0, 8, 0], [30, 80, 40, 8, 90], [60, 75, -20, 8, 170]], contacts, minElev: 8, axial, axialW });
  const keysR = K.hingeCurl(p0, { flexTop, target: V.add(S, tgt), axisB, axisT, FS, contacts, pronEase: keepPron ? () => 0 : (f) => f });
  const free = K.armOf(keysR[0], 'r'); free.wrist = { pron: 80, flex: 0, dev: 0 }; free.elbow = { flex: 10 };
  const poses = {}, names = [];
  keysR.forEach((q, i) => { delete q.__cost; K.putArm(q, 'l', free); B3.wrapPose(q); if (i) K.unwrapTo(q, poses[names[i - 1]]); poses[`c${i}`] = q; names.push(`c${i}`); });
  const top = names[names.length - 1];
  poses.squeeze = clone(poses[top]); poses.squeeze.ch.elbow_r.flex = r1(poses.squeeze.ch.elbow_r.flex + 2);
  const ph = (id) => C.phase(m, id);
  const keyframes = K.keys(names, FS, { t0: ph('lift').start, t1: ph('lift').end, t2: ph('top').end, t3: ph('lower').end, D: m.timeline.duration, squeeze: 'squeeze' });
  const ex = K.assemble(m, { contacts, poses, keyframes, props: [bench.prop, ...C.dumbbells(['r'])] });
  const rep = K.report(ex, { boxes: P.boxes });
  const sw = B3.sweep(ex, { held: [{ side: 'r', grip: 'handle', size: D.DB }], fixed: ['pelvis', 'ankle_r', 'ankle_l'], boxes: P.boxes, bodySkip: ['chest', 'pecs_r', 'pecs_l', 'ribcage', 'abdomen'] }, 400);
  const Wb = L.fk(poses.c0, contacts), Wt = L.fk(poses.squeeze, contacts);
  C.fillCurlKin(ex, Wb, Wt, poses.c0, poses.squeeze, 'r', tempo || ['Arm hanging 0.8 s', '1.2 s up, 0.3 s squeeze, 2.3 s down, 1.0 s at the bottom']);
  if (gripWord) { C.setKin(ex, 'Forearm rotation', 'setup', `${r1(poses.c0.ch.wrist_r.pron)}° (${gripWord})`); C.setKin(ex, 'Forearm rotation', 'peak', `${r1(poses.squeeze.ch.wrist_r.pron)}° (${gripWord})`); }
  C.setKin(ex, 'Upper arm', 'setup', `≈${Math.round(V.angle(V.norm(V.sub(Wb.elbow_r.p, Wb.shoulder_r.p)), [0, -1, 0]))}° from vertical (hanging)`);
  C.setKin(ex, 'Upper arm', 'peak', 'Unchanged: pure elbow hinge');
  C.setKin(ex, 'Bench angle', 'setup', `${ang}° back pad`); C.setKin(ex, 'Bench angle', 'peak', `Trunk ≈${Math.round(90 - B3.trunkLean(Wb))}° above horizontal, chest on the pad`);
  const tf = B3.trunkLean(Wb);
  ex.checks.measure = { name: 'trunkFlexion', min: Math.floor(tf - 3), max: Math.ceil(tf + 3) };
  console.log(`${m.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify(Object.assign(rep, { sw: { dbBox: sw.dbBox, bodyBox: sw.bodyBox, drift: sw.drift }, trunk: r1(tf) }))}`);
  K.fail(rep, m.exercise.name, [[sw.drift < 0.05, 'pelvis or feet drift'], [sw.dbBox >= 0, 'dumbbell into the bench']]);
  return ex;
}
const PAD_KIN = (grip) => [['Elbow flexion', 'Nearly straight to about 125-135 degrees (clinical opinion; Marcolin 2018 for curl ranges)', ['marcolin2018']],
  ['Forearm rotation', grip, ['coratella2023']], ['Upper arm', 'Hangs vertical and stays still: pure elbow hinge (clinical opinion)'],
  ['Bench angle', 'Chest supported on the incline pad (clinical opinion)'], ['Tempo', 'About 1.2 s up, short squeeze, 2.3 s down (clinical opinion)']];
Object.assign(module.exports, { chestPadCurlOne, PAD_KIN });

/* ---------------- lying around the world (flat or incline bench) ---------------- */
// b3-chest bench base (glutes on the seat, back and head on the pad, feet planted). Both arms (left mirrors right) sweep a
// half circle with a soft fixed elbow and the palms up: from beside the hips (upper arm toward the feet, a little out),
// out to the side about level with the bench, to overhead beside the head, and back. The handle follows the thumb
// (palm up: thumb = upper-arm direction x the chest normal), so the dumbbells face the ceiling the whole way.
function aroundWorld(m, { angle = 0, elbow = 14, hipOut = 18, sideDip = 6, topOut = 20, topUp = 8, n = 8, tempo }) {
  const { V, R, r1, clone } = L;
  const CH = require('./b3-chest'), H = require('./hips');
  const { B, base, contacts, foot } = CH.benchBase(angle);
  const W0 = L.fk(base, contacts), F = CH.trunkFrame(W0), S = W0.shoulder_r.p, D = R.DEG;
  const d0 = V.norm(V.add(V.scale(F.u, -Math.cos(hipOut * D)), V.scale(F.w, Math.sin(hipOut * D))));
  const d1 = V.norm(V.add(F.w, V.scale(F.v, -Math.tan(sideDip * D))));
  const d2 = V.norm(V.add(V.add(V.scale(F.u, Math.cos(topOut * D)), V.scale(F.w, Math.sin(topOut * D))), V.scale(F.v, Math.tan(topUp * D))));
  const dirAt = (f) => (f <= 0.5 ? CH.slerpV(d0, d1, f * 2) : CH.slerpV(d1, d2, f * 2 - 1));
  const keys = []; let prev = null;
  for (let i = 0; i <= n; i++) {
    const f = i / n, d = dirAt(f), E = V.add(S, V.scale(d, L.UA)), ax = V.norm(V.cross(d, F.v)), pc = prev && clone(prev.ch);
    const extra = (Wx, qq) => [...V.sub(Wx.elbow_r.p, E).map((v) => v * 3), (V.dot(V.norm(V.sub(Wx.wrist_r.p, Wx.elbow_r.p)), F.v) - Math.sin(elbow * D)) * 4]
      .concat(prev ? [(qq.ch.wrist_r.pron - pc.wrist_r.pron) * 0.01, (qq.ch.shoulder_r.axial - pc.shoulder_r.axial) * 0.01, (qq.ch.shoulder_r.plane - pc.shoulder_r.plane) * 0.003] : []);
    const seeds = prev ? [{ shoulder_r: pc.shoulder_r, elbow_r: pc.elbow_r, wrist_r: pc.wrist_r }]
      : [{ shoulder_r: { plane: 0, elev: 20, axial: 60 }, elbow_r: { flex: elbow }, wrist_r: { pron: 0, flex: 0, dev: 0 } }, { shoulder_r: { plane: 20, elev: 20, axial: 0 }, elbow_r: { flex: elbow }, wrist_r: { pron: 20, flex: 0, dev: 0 } }, { shoulder_r: { plane: -20, elev: 25, axial: 90 }, elbow_r: { flex: elbow }, wrist_r: { pron: -20, flex: 0, dev: 0 } }];
    const q = CH.solveArmDB(base, { c: null, ax, elbowFlex: elbow, seeds, extra });
    keys.push({ f, pose: CH.mirrorArm(CH.strip(q)), err: +V.len(V.sub(L.fk(q, contacts).elbow_r.p, E)).toFixed(2) }); prev = q;
  }
  const poses = {}, names = keys.map((k, i) => { poses[`a${i}`] = k.pose; return `a${i}`; });
  poses.hold = clone(poses[names[n]]); poses.hold.ch.elbow_r.flex = poses.hold.ch.elbow_l.flex = r1(poses.hold.ch.elbow_r.flex + 1.5);
  const ph = Object.fromEntries(m.timeline.phases.map((p) => [p.id, p]));
  const M2 = require('./b7-13');
  const up = M2.easeTimes(names.slice(1).map((_, i) => (i + 1) / n), ph.out.start, ph.out.end), dn = M2.easeTimes(names.slice(1).map((_, i) => (i + 1) / n), ph.back.start, ph.back.end);
  const keyframes = [{ t: 0, pose: 'a0' }, { t: ph.out.start, pose: 'a0' }, ...up.map((t, i) => ({ t, pose: names[i + 1] })), { t: +((ph.top.start + ph.top.end) / 2).toFixed(3), pose: 'hold' }, { t: ph.top.end, pose: names[n] },
    ...dn.map((t, i) => ({ t, pose: names[n - 1 - i] })), { t: m.timeline.duration, pose: 'a0' }];
  const ex = H.module_(m, contacts, poses, keyframes);
  ex.props = [clone(B.prop), ...C.dumbbells(['r', 'l'])];
  const sw = CH.sweep(ex, B, { grips: [{ side: 'r', grip: 'handle' }, { side: 'l', grip: 'handle' }] });
  const Wa = L.fk(poses.a0, contacts), Wm = L.fk(poses[names[n / 2]], contacts), Wt = L.fk(poses[names[n]], contacts), set = H.setKin(ex), dg = (v) => `≈${Math.round(v)}°`;
  const fromTrunk = (W) => V.angle(V.sub(W.elbow_r.p, W.shoulder_r.p), V.sub(W.pelvis.p, W.neck_c7.p));
  set('Bench angle', 'setup', angle ? `${angle}° back pad, flat seat` : 'Flat (0°)'); set('Bench angle', 'peak', 'Glutes on the seat, upper back and head on the pad');
  set('Shoulder abduction', 'setup', `Upper arm ${dg(fromTrunk(Wa))} from the trunk line, beside the hips`); set('Shoulder abduction', 'peak', `${dg(fromTrunk(Wm))} at the side, ${dg(fromTrunk(Wt))} overhead`);
  set('Elbow flexion', 'setup', `${dg(CH.elbowFlexOf(Wa))} (soft, fixed)`); set('Elbow flexion', 'peak', `${dg(CH.elbowFlexOf(Wt))} overhead`);
  set('Arm height', 'setup', 'About level with the bench'); set('Arm height', 'peak', `Upper arm ${dg(CH.armDip(Wm))} below the back plane at the side`);
  set('Knee flexion', 'setup', `${dg(H.kneeOf(W0, 'r'))}, feet ${2 * foot[2]} cm apart`); set('Knee flexion', 'peak', 'Unchanged (feet planted)');
  if (tempo) { set('Tempo', 'setup', tempo[0]); set('Tempo', 'peak', tempo[1]); }
  const tf = V.angle(V.sub(W0.neck_c7.p, W0.pelvis.p), [0, 1, 0]);
  ex.checks.measure = { name: 'trunkFlexion', min: Math.floor(tf - 3), max: Math.ceil(tf + 3) };
  console.log(`${m.exercise.name}: wrote ${L.write(ex)}\n  errs ${keys.map((k) => k.err)}\n  sweep ${JSON.stringify(sw)}`);
  const bad = [sw.slide > 0.05 && 'planted foot slides', sw.dbBody > 0.5 && `dumbbell in the body ${JSON.stringify(sw.dbBodyAt)}`, sw.dbBench > 0 && `dumbbell in the bench ${JSON.stringify(sw.dbBenchAt)}`, sw.dbFloor < 0 && 'dumbbell below the floor', sw.bodyBench > 2.5 && 'body in the bench', Math.max(...keys.map((k) => k.err)) > 1.5 && 'elbow off the arc'].filter(Boolean);
  for (const b of bad) console.error(`FAIL ${m.exercise.id}: ${b}`);
  if (bad.length) process.exitCode = 1;
  return ex;
}
Object.assign(module.exports, { aroundWorld });
