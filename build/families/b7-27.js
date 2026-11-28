// Family b7-27 (batch 7): body-weight hip work. Builders for the package's authors; each takes the meta, writes the
// module and runs its own checks (planted contacts, floor, joint limits, measure band). Builds on hips.js (module,
// loop report, leg/arm fits), b6-14.js (glute bridge solve, measure fit), b6-16.js (prone lying), b6-18.js (forearm
// plank, standing), prone.js (all fours), g3-benches.js (45-degree bench) and core-b.js (pose mirror).
const L = require('../lib');
const { R, V, Q, rig, r1, clone } = L;
const H = require('./hips');
const X = require('./b6-14');

const dg = (v) => `≈${Math.round(v)}°`;
const NOTE = X.NOTE;
// keyframes from [pose, phaseId, fraction] triples using the meta phase table
function kf(meta, list) {
  const ph = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, p]));
  return list.map(([pose, id, f]) => ({ t: id === 'end' ? meta.timeline.duration : +(ph[id].start + (ph[id].end - ph[id].start) * f).toFixed(3), pose }));
}
function finish(ex, id, rep, extra = []) {
  X.wrapPoses(ex.poses);
  X.finishChecks(ex, id, rep);
  const bad = extra.filter(([ok]) => !ok).map(([, m]) => m);
  if (bad.length) { console.error(`FAIL ${id}: ${bad.join('; ')}`); process.exitCode = 1; }
}
const MAT = (x = -5, len = 180) => ({ id: 'mat', kind: 'mat', center: [x, 0, 0], size: [len, 0.6, 62] });

/* ===================================================================================================================
   Bridges (b6-14 makeBridge): heel bridge (toes up), single straight-leg bridge hold, foot-elevated single-leg thrust
   =================================================================================================================== */
const Bf = require('./b4-floorpush');
function heelBridge(meta) {
  const id = meta.exercise.id, PITCH = -30, KNEE_TOP = 88;
  const qR = H.footQ(PITCH, 0), rot = (s) => (s === 'r' ? qR : Q.mirrorZ(qR));
  const ankleY = (s) => { const A = [0, 20, s === 'r' ? 10 : -10]; return +(20 - Bf.footMin(A, rot(s), s) + 0.03).toFixed(2); };
  const Bq = X.makeBridge({ kneeTop: KNEE_TOP, footRot: rot, ankleY });
  const poses = { lie: Bq.poseAt(0), u25: Bq.poseAt(0.25), u50: Bq.poseAt(0.5), u75: Bq.poseAt(0.75), top: Bq.poseAt(1), squeeze: Bq.poseAt(1.03), touch: Bq.poseAt(0.03) };
  const keyframes = kf(meta, [['lie', 'setup', 0], ['lie', 'setup', 1], ['u25', 'lift', 0.3], ['u50', 'lift', 0.55], ['u75', 'lift', 0.78], ['top', 'lift', 1], ['squeeze', 'squeeze', 0.5], ['top', 'squeeze', 1],
    ['u75', 'lower', 0.25], ['u50', 'lower', 0.5], ['u25', 'lower', 0.75], ['touch', 'lower', 1], ['lie', 'reset', 0.4], ['lie', 'end']]);
  X.wrapPoses(poses);
  const ex = H.module_(meta, Bq.contacts, poses, keyframes); ex.props = [MAT(-20)];
  const rep = H.loopReport(ex, { planted: ['leg_r', 'leg_l', 'arm_r', 'arm_l'] });
  const Wl = L.fk(poses.lie, Bq.contacts), Wt = L.fk(poses.top, Bq.contacts);
  const set = H.setKin(ex);
  set('Hip flexion', 'setup', `${dg(poses.lie.ch.hip_r.flex)} (lying)`); set('Hip flexion', 'peak', `${dg(poses.top.ch.hip_r.flex)} (knee-hip-shoulder line ${dg(Bq.lineAt(Wt))})`);
  set('Knee flexion', 'setup', dg(H.kneeOf(Wl, 'r'))); set('Knee flexion', 'peak', `${dg(H.kneeOf(Wt, 'r'))} at the top`);
  set('Ankle', 'setup', `Toes up ${-PITCH}° off the floor, heel down`); set('Ankle', 'peak', 'Unchanged (feet fixed on the heels)');
  set('Hip height', 'setup', `Hip joint ${r1(Wl.hip_r.p[1])} cm above the floor`); set('Hip height', 'peak', `${r1(Wt.hip_r.p[1])} cm`);
  set('Tempo', 'setup', 'Lying 0.8 s'); set('Tempo', 'peak', '1.5 s up, 1 s squeeze, 2 s down');
  const pk = X.fitMeasure(ex, 'rootTravel', 2);
  console.log(`${meta.exercise.name}: feet x ${Bq.AX} roll ${Bq.DP_TOP} wrote ${L.write(ex)}\n  ${JSON.stringify(rep)} travel ${pk.toFixed(1)}`);
  finish(ex, id, rep);
  return ex;
}

// Single-leg bridge hold: the left leg straightens in line with the right thigh, the hips lift on the right foot, hold.
function straightLegBridgeHold(meta) {
  const id = meta.exercise.id;
  const Bq = X.makeBridge({ kneeTop: 90 });
  // free leg in line with the planted thigh: hip channel equal to the right hip, knee straight, toes softly pointed
  const freeAt = (f, ext) => { const p0 = Bq.poseAt(f); const h = p0.ch.hip_r.flex, base = p0.ch.hip_l, k0 = p0.ch.knee_l.flex, a0 = p0.ch.ankle_l.dorsi;
    const e = ext; return Bq.poseAt(f, { lift: { s: 'l', ch: { hip: { flex: r1(base.flex + (h - base.flex) * e), abd: r1(base.abd * (1 - e)), rot: r1(base.rot * (1 - e)) }, knee: { flex: r1(k0 + (2 - k0) * e) }, ankle: { dorsi: r1(a0 + (-20 - a0) * e) } } } }); };
  const rel = Bq.poseAt(0); rel.ik.leg_l.weight = 0;
  const poses = { lie: Bq.poseAt(0), rel, e1: freeAt(0, 0.35), e2: freeAt(0, 0.7), ext: freeAt(0, 1), u25: freeAt(0.25, 1), u50: freeAt(0.5, 1), u75: freeAt(0.75, 1), top: freeAt(1, 1), hold: freeAt(1.02, 1), touch: freeAt(0.03, 1) };
  const keyframes = kf(meta, [['lie', 'setup', 0], ['lie', 'setup', 0.9], ['rel', 'setup', 1], ['e1', 'extend', 0.35], ['e2', 'extend', 0.7], ['ext', 'extend', 1], ['u25', 'lift', 0.3], ['u50', 'lift', 0.55], ['u75', 'lift', 0.78], ['top', 'lift', 1],
    ['hold', 'hold', 0.25], ['top', 'hold', 0.5], ['hold', 'hold', 0.75], ['top', 'hold', 1], ['u75', 'lower', 0.25], ['u50', 'lower', 0.5], ['u25', 'lower', 0.75], ['touch', 'lower', 1], ['ext', 'reset', 0.2], ['e1', 'reset', 0.6], ['rel', 'reset', 0.85], ['lie', 'reset', 1], ['lie', 'end']]);
  // drop duplicate end key
  const kfs = keyframes.filter((k, i) => i === 0 || k.t > keyframes[i - 1].t);
  X.wrapPoses(poses);
  const ex = H.module_(meta, Bq.contacts, poses, kfs); ex.props = [MAT(-20)];
  let footMin = 1e9;
  const rep = H.loopReport(ex, { planted: ['leg_r', 'arm_r', 'arm_l'], probe: (W, pz) => { if (pz.ik.leg_l.weight < 0.5 && H.kneeOf(W, 'l') < 80) footMin = Math.min(footMin, H.bottomOf(W, 'foot_l'), H.bottomOf(W, 'calf_l')); } });
  const Wl = L.fk(poses.lie, Bq.contacts), Wt = L.fk(poses.top, Bq.contacts);
  const set = H.setKin(ex);
  set('Hip flexion', 'setup', `${dg(poses.lie.ch.hip_r.flex)} (lying)`); set('Hip flexion', 'peak', `${dg(poses.top.ch.hip_r.flex)} on the planted side (line ${dg(Bq.lineAt(Wt))})`);
  set('Knee flexion', 'setup', dg(H.kneeOf(Wl, 'r'))); set('Knee flexion', 'peak', `${dg(H.kneeOf(Wt, 'r'))} on the planted side`);
  set('Lifted leg', 'setup', 'Both feet planted'); set('Lifted leg', 'peak', `Left knee ${dg(H.kneeOf(Wt, 'l'))}, hip channel equal to the right (leg in line with the right thigh)`);
  set('Hip height', 'setup', `Hip joint ${r1(Wl.hip_r.p[1])} cm above the floor`); set('Hip height', 'peak', `${r1(Wt.hip_r.p[1])} cm, held 5 s`);
  set('Tempo', 'setup', 'Lying 0.8 s, 0.6 s to straighten the leg'); set('Tempo', 'peak', '1.2 s up, 5 s hold, 1.4 s down');
  const pk = X.fitMeasure(ex, 'rootTravel', 2);
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify(rep)} free foot min ${r1(footMin)} travel ${pk.toFixed(1)}`);
  finish(ex, id, rep, [[footMin > 0.5, `free leg on the floor ${r1(footMin)}`]]);
  return ex;
}

// Foot-elevated single-leg hip thrust: shoulders on the floor, right foot flat on a bench, left knee held up over the hip.
function elevatedSingleThrust(meta, { benchH = 32 } = {}) {
  const id = meta.exercise.id;
  const Bq = X.makeBridge({ kneeTop: 90, ankleY: benchH + L.ANKLE_H });
  const LIFT = { hip: 70, knee: 95, ankle: -10 };
  const lifted = (f, e = 1) => { const p0 = Bq.poseAt(f), b = { hip: p0.ch.hip_l, knee: p0.ch.knee_l.flex, ankle: p0.ch.ankle_l.dorsi };
    return Bq.poseAt(f, { lift: { s: 'l', ch: { hip: { flex: r1(b.hip.flex + (LIFT.hip - b.hip.flex) * e), abd: r1(b.hip.abd * (1 - e)), rot: 0 }, knee: { flex: r1(b.knee + (LIFT.knee - b.knee) * e) }, ankle: { dorsi: r1(b.ankle + (LIFT.ankle - b.ankle) * e) } } } }); };
  const B0 = 0.3;
  const poses = { bot: lifted(B0), u25: lifted(0.25), u50: lifted(0.5), u75: lifted(0.75), top: lifted(1), squeeze: lifted(1.02), d50: lifted(0.5), low: lifted(B0 + 0.03) };
  const keyframes = kf(meta, [['bot', 'setup', 0], ['bot', 'setup', 1], ['u25', 'lift', 0.3], ['u50', 'lift', 0.55], ['u75', 'lift', 0.78], ['top', 'lift', 1], ['squeeze', 'squeeze', 0.5], ['top', 'squeeze', 1],
    ['u75', 'lower', 0.25], ['u50', 'lower', 0.5], ['u25', 'lower', 0.75], ['low', 'lower', 1], ['bot', 'reset', 0.5], ['bot', 'end']]);
  X.wrapPoses(poses);
  const ex = H.module_(meta, Bq.contacts, poses, keyframes);
  const FX = Bq.AX, BD = 36;
  const bench = { id: 'bench', kind: 'bench', center: [r1(FX - 7 + BD / 2), 0, 0], size: [BD, benchH, 40] };
  ex.props = [bench, MAT(-40, 150)];
  const HB = require('./b6-16');
  let benchGap = 1e9, footMin = 1e9;
  const rep = H.loopReport(ex, { planted: ['leg_r', 'arm_r', 'arm_l'], probe: (W) => { benchGap = Math.min(benchGap, HB.boxClear(W, { center: bench.center, size: bench.size }, HB.shapeIdsAll.filter((s) => !/foot_r|toe/.test(s))).d); footMin = Math.min(footMin, H.bottomOf(W, 'foot_l')); } });
  const Wb = L.fk(poses.bot, Bq.contacts), Wt = L.fk(poses.top, Bq.contacts);
  const sole = H.bottomOf(Wt, 'foot_r') - benchH;
  const set = H.setKin(ex);
  set('Hip flexion', 'setup', `${dg(poses.bot.ch.hip_r.flex)} at the bottom`); set('Hip flexion', 'peak', `${dg(poses.top.ch.hip_r.flex)} (line ${dg(Bq.lineAt(Wt))})`);
  set('Knee flexion', 'setup', dg(H.kneeOf(Wb, 'r'))); set('Knee flexion', 'peak', `${dg(H.kneeOf(Wt, 'r'))} at the top`);
  set('Hip height', 'setup', `Hip joint ${r1(Wb.hip_r.p[1])} cm above the floor; foot on a ${benchH} cm bench`); set('Hip height', 'peak', `${r1(Wt.hip_r.p[1])} cm`);
  set('Free leg', 'setup', `Left hip ${LIFT.hip}°, knee ${LIFT.knee}° (thigh about vertical)`); set('Free leg', 'peak', 'Held through the rep');
  set('Tempo', 'setup', 'Hips low 0.8 s'); set('Tempo', 'peak', '1.2 s up, 0.8 s squeeze, 2 s down');
  const pk = X.fitMeasure(ex, 'rootTravel', 2);
  console.log(`${meta.exercise.name}: feet x ${FX} roll ${Bq.DP_TOP} wrote ${L.write(ex)}\n  ${JSON.stringify(rep)} benchGap ${r1(benchGap)} sole ${r1(sole)} footL ${r1(footMin)} travel ${pk.toFixed(1)}`);
  finish(ex, id, rep, [[benchGap > -1, `body into the bench ${r1(benchGap)}`], [Math.abs(sole) < 1.5, `foot off the bench ${r1(sole)}`]]);
  return ex;
}

// Supine straight leg raise with the other knee bent (foot planted): the right leg lifts from the mat until the knees are level.
function supineSLR(meta) {
  const id = meta.exercise.id;
  const Bq = X.makeBridge({ kneeTop: 90 });
  const base = Bq.poseAt(0);
  const legAt = (hip, knee = 2, dorsi = 0) => Bq.poseAt(0, { lift: { s: 'r', ch: { hip: { flex: r1(hip), abd: 0, rot: 0 }, knee: { flex: knee }, ankle: { dorsi } } } });
  // resting: straight leg with the heel just on the mat
  let a = -15, b = 30; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (Math.min(H.bottomOf(L.fk(legAt(m), Bq.contacts), 'foot_r'), H.bottomOf(L.fk(legAt(m), Bq.contacts), 'calf_r')) > 0.3) b = m; else a = m; }
  const REST = r1(b + 0.2), TOP = r1(base.ch.hip_l.flex - 2);
  const at = (f) => legAt(REST + (TOP - REST) * f, 2 + 2 * Math.sin(Math.PI * f), r1(-4 + 6 * f));
  const poses = { rest: at(0), u25: at(0.25), u50: at(0.5), u75: at(0.75), top: at(1), hold: at(1.02) };
  const keyframes = kf(meta, [['rest', 'setup', 0], ['rest', 'setup', 1], ['u25', 'raise', 0.3], ['u50', 'raise', 0.55], ['u75', 'raise', 0.78], ['top', 'raise', 1], ['hold', 'hold', 0.5], ['top', 'hold', 1],
    ['u75', 'lower', 0.3], ['u50', 'lower', 0.55], ['u25', 'lower', 0.8], ['rest', 'lower', 1], ['rest', 'end']]);
  X.wrapPoses(poses);
  const ex = H.module_(meta, Bq.contacts, poses, keyframes); ex.props = [MAT(-20)];
  const rep = H.loopReport(ex, { planted: ['leg_l', 'arm_r', 'arm_l'] });
  const Wr = L.fk(poses.rest, Bq.contacts), Wt = L.fk(poses.top, Bq.contacts);
  const thigh = (W, s) => Math.atan2(W[`knee_${s}`].p[1] - W[`hip_${s}`].p[1], W[`knee_${s}`].p[0] - W[`hip_${s}`].p[0]) / R.DEG;
  const set = H.setKin(ex);
  set('Hip flexion', 'setup', `${dg(REST)} (leg on the mat)`); set('Hip flexion', 'peak', `${dg(TOP)}; right thigh ${dg(thigh(Wt, 'r'))} from the floor, left thigh ${dg(thigh(Wt, 'l'))}`);
  set('Knee', 'setup', dg(H.kneeOf(Wr, 'r'))); set('Knee', 'peak', `${dg(H.kneeOf(Wt, 'r'))} (straight)`);
  set('Other leg', 'setup', `Left knee ${dg(H.kneeOf(Wr, 'l'))}, foot flat`); set('Other leg', 'peak', 'Unchanged');
  set('Pelvis', 'setup', 'On the mat'); set('Pelvis', 'peak', 'Unchanged (pelvis fixed)');
  set('Tempo', 'setup', 'Rest 0.6 s'); set('Tempo', 'peak', '1.2 s up, 0.6 s hold, 1.6 s down');
  const pk = X.fitMeasure(ex, 'hipFlexion', 3);
  console.log(`${meta.exercise.name}: rest ${REST} top ${TOP} wrote ${L.write(ex)}\n  ${JSON.stringify(rep)} peak ${pk.toFixed(1)}`);
  finish(ex, id, rep);
  return ex;
}

/* ===================================================================================================================
   Prone leg work (b6-16 proneLie, arms overhead on the mat): swimmer kicks and alternating prone hip extension.
   No planted contacts: pelvis, chest and arms rest on the mat; the straight legs extend at the hips (FK).
   =================================================================================================================== */
function proneBase() {
  const HB = require('./b6-16');
  const lie = HB.proneLie({ neck: -10 });
  const arms = HB.proneArms(lie, { mode: 'I', handY: 0.2 }); delete arms.__cost;
  return arms;
}
const legSet = (p, s, hip, knee, dorsi) => { p.ch[`hip_${s}`] = { flex: r1(hip), abd: p.ch[`hip_${s}`].abd, rot: 0 }; p.ch[`knee_${s}`] = { flex: r1(knee) }; p.ch[`ankle_${s}`] = { dorsi: r1(dorsi) }; return p; };
function proneLegs(meta, mode) {
  const id = meta.exercise.id, base = proneBase(), H0 = base.ch.hip_r.flex, K0 = base.ch.knee_r.flex, A0 = base.ch.ankle_r.dorsi;
  const at = (hr, hl) => { const p = clone(base); legSet(p, 'r', hr, hr < H0 - 0.5 ? 1 : K0, A0); legSet(p, 'l', hl, hl < H0 - 0.5 ? 1 : K0, A0); return p; };
  let poses, list;
  if (mode === 'swim') {
    const HOV = H0 - 8, AMP = 5;
    poses = { rest: at(H0, H0), hover: at(HOV, HOV), a: at(HOV - AMP, HOV + AMP), b: at(HOV + AMP, HOV - AMP) };
    list = [['rest', 'setup', 0], ['rest', 'setup', 1], ['hover', 'lift', 1]];
    const n = 16; for (let i = 1; i <= n; i++) list.push([i === n ? 'hover' : (i % 2 ? 'a' : 'b'), 'kick', i / n]);
    list.push(['rest', 'lower', 1], ['rest', 'end']);
  } else {
    const TOP = H0 - 14;
    poses = { rest: at(H0, H0) };
    for (const [k, f] of [['1', 0.35], ['2', 0.7], ['3', 1], ['h', 1.04]]) { poses[`r${k}`] = at(H0 + (TOP - H0) * f, H0); poses[`l${k}`] = at(H0, H0 + (TOP - H0) * f); }
    list = [['rest', 'setup', 0], ['rest', 'setup', 1], ['r1', 'liftR', 0.4], ['r2', 'liftR', 0.75], ['r3', 'liftR', 1], ['rh', 'holdR', 0.6], ['r3', 'holdR', 1], ['r2', 'lowerR', 0.35], ['r1', 'lowerR', 0.7], ['rest', 'lowerR', 1],
      ['l1', 'liftL', 0.4], ['l2', 'liftL', 0.75], ['l3', 'liftL', 1], ['lh', 'holdL', 0.6], ['l3', 'holdL', 1], ['l2', 'lowerL', 0.35], ['l1', 'lowerL', 0.7], ['rest', 'lowerL', 1], ['rest', 'end']];
  }
  const keyframes = kf(meta, list);
  X.wrapPoses(poses);
  const ex = H.module_(meta, [], poses, keyframes); ex.props = [MAT(10, 200)];
  let footMax = -1e9, pelvisMove = 0; const W0 = L.fk(poses.rest);
  const rep = H.loopReport(ex, { probe: (W) => { footMax = Math.max(footMax, W.ankle_r.p[1] - W0.ankle_r.p[1]); pelvisMove = Math.max(pelvisMove, V.len(V.sub(W.pelvis.p, W0.pelvis.p))); } });
  const pk = mode === 'swim' ? poses.a : poses.r3, Wp = L.fk(pk);
  const set = H.setKin(ex);
  if (mode === 'swim') {
    set('Hip extension', 'setup', `Hips ${dg(H0)} (lying), legs hover at ${dg(H0 - poses.hover.ch.hip_r.flex)} of extension`); set('Hip extension', 'peak', `Kicks between ${dg(H0 - poses.a.ch.hip_l.flex)} and ${dg(H0 - poses.a.ch.hip_r.flex)} past the lying angle`);
    set('Knee', 'setup', dg(K0)); set('Knee', 'peak', `${dg(poses.a.ch.knee_r.flex)} (straight)`);
    set('Kick amplitude', 'setup', 'Feet together on the mat'); set('Kick amplitude', 'peak', `Ankles up to ${r1(footMax)} cm above the resting position`);
    set('Trunk', 'setup', 'Chest, pelvis and arms on the mat'); set('Trunk', 'peak', `Unchanged (pelvis moves ${r1(pelvisMove)} cm)`);
    set('Tempo', 'setup', 'Lying 0.8 s, 0.6 s to lift'); set('Tempo', 'peak', '16 beats in 4 s (2 kicks per second each leg)');
  } else {
    set('Hip extension', 'setup', `Hips ${dg(H0)} (lying)`); set('Hip extension', 'peak', `${dg(H0 - pk.ch.hip_r.flex)} past the lying angle (hip channel ${dg(pk.ch.hip_r.flex)})`);
    set('Knee', 'setup', dg(K0)); set('Knee', 'peak', `${dg(pk.ch.knee_r.flex)} (straight)`);
    set('Pelvis', 'setup', 'On the mat'); set('Pelvis', 'peak', `Unchanged (moves ${r1(pelvisMove)} cm); ankle lifts ${r1(footMax)} cm`);
    set('Head and arms', 'setup', 'Arms overhead on the mat, palms down'); set('Head and arms', 'peak', 'Unchanged');
    set('Tempo', 'setup', 'Lying 0.6 s'); set('Tempo', 'peak', 'Per leg: 1 s up, 0.4 s hold, 1 s down');
  }
  const m = X.fitMeasure(ex, 'hipFlexion', 2);
  console.log(`${meta.exercise.name}: H0 ${H0} wrote ${L.write(ex)}\n  ${JSON.stringify(rep)} footMax ${r1(footMax)} pelvis ${r1(pelvisMove)} measure ${m.toFixed(1)}`);
  finish(ex, id, rep, [[rep.floor > -0.5, 'below the floor']]);
  return ex;
}
const swimmerKicks = (meta) => proneLegs(meta, 'swim');
const proneAltHipExt = (meta) => proneLegs(meta, 'alt');

/* ===================================================================================================================
   All fours (prone.js allFours, as author-donkey-kick.js): straight-leg kickback
   =================================================================================================================== */
function straightKickback(meta) {
  const id = meta.exercise.id, P = require('./prone'), F = require('./b4-calvesglutes');
  const { fours, contacts, Wf } = P.allFours();
  const h0 = fours.ch.hip_r, k0 = fours.ch.knee_r.flex, a0 = fours.ch.ankle_r.dorsi;
  // hip flexion that puts the straight leg level (ankle at hip height)
  const LEVEL = (() => { const q = clone(fours); q.ik.leg_r.weight = 0; q.ch.knee_r = { flex: 3 }; let a = -20, b = 60; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; q.ch.hip_r = { flex: m, abd: 0, rot: 0 }; const W = L.fk(q); if (W.ankle_r.p[1] > W.hip_r.p[1]) a = m; else b = m; } return r1((a + b) / 2); })();
  const HIP_TOP = Math.max(-19, LEVEL);
  const sm = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  function kick(f) {
    const q = clone(fours);
    const fh = sm(f / 0.9);
    q.ch.hip_r = { flex: r1(h0.flex + (HIP_TOP - h0.flex) * fh), abd: r1(h0.abd * (1 - fh)), rot: r1(h0.rot * (1 - fh)) };
    q.ch.knee_r = { flex: r1(k0 + (3 - k0) * sm((f - 0.25) / 0.65)) };
    q.ch.ankle_r = { dorsi: r1(a0 + (-35 - a0) * sm(f / 0.6)) };
    q.ik.leg_r.weight = f > 0 ? 0 : 1;
    return q;
  }
  const poses = { fours, peel: kick(0.06), k1: kick(0.25), k2: kick(0.5), k3: kick(0.75), top: kick(1), squeeze: kick(1.03), near: kick(0.03) };
  const keyframes = kf(meta, [['fours', 'setup', 0], ['fours', 'setup', 1], ['peel', 'kick', 0.12], ['k1', 'kick', 0.38], ['k2', 'kick', 0.6], ['k3', 'kick', 0.8], ['top', 'kick', 1], ['squeeze', 'squeeze', 0.5], ['top', 'squeeze', 1],
    ['k3', 'return', 0.25], ['k2', 'return', 0.5], ['k1', 'return', 0.75], ['near', 'return', 0.92], ['fours', 'return', 1], ['fours', 'end']]);
  F.wrapAll(poses);
  const ex = H.module_(meta, contacts, poses, keyframes); ex.props = [MAT(-5)];
  const sw = P.sweep(ex, [{ joint: 'knee_l', p: Wf.knee_l.p }]);
  let footMin = 1e9; const rep = H.loopReport(ex, { planted: ['arm_r', 'arm_l', 'leg_l'], probe: (W, pz) => { if (pz.ik.leg_r.weight < 0.999 && pz.ch.hip_r.flex < h0.flex - 5) footMin = Math.min(footMin, H.bottomOf(W, 'foot_r'), pz.ch.hip_r.flex < h0.flex - 15 ? H.bottomOf(W, 'shank_r') : 99); } });
  const Wt = L.fk(poses.top, contacts);
  const legAng = (W) => Math.atan2(W.ankle_r.p[1] - W.hip_r.p[1], W.hip_r.p[0] - W.ankle_r.p[0]) / R.DEG;
  const set = H.setKin(ex);
  set('Hands and knees', 'setup', `Hands under the shoulders, knees under the hips (hip ${dg(h0.flex)}, knee ${dg(k0)})`); set('Hands and knees', 'peak', 'Hands and the left knee stay planted');
  set('Hip extension', 'setup', `Hip ${dg(h0.flex)} flexion (thigh vertical)`); set('Hip extension', 'peak', `Hip ${dg(HIP_TOP)}; leg ${dg(legAng(Wt))} from level`);
  set('Knee flexion', 'setup', dg(P.kneeAngle(Wf, 'r'))); set('Knee flexion', 'peak', `${dg(P.kneeAngle(Wt, 'r'))} (straight)`);
  set('Pelvis and trunk', 'setup', `Trunk ${dg(-fours.root.rot.pitch)} from vertical, neutral spine`); set('Pelvis and trunk', 'peak', 'Unchanged (pelvis fixed)');
  set('Tempo', 'setup', '0.8 s on all fours'); set('Tempo', 'peak', '1.2 s up, 0.6 s squeeze, 1.4 s down');
  const m = X.fitMeasure(ex, 'hipFlexion', 3);
  console.log(`${meta.exercise.name}: level ${LEVEL} wrote ${L.write(ex)}\n  sweep ${JSON.stringify(sw)} ${JSON.stringify(rep)} footMin ${r1(footMin)} leg ${r1(legAng(Wt))} m ${r1(m)}`);
  finish(ex, id, rep, [[sw.slide <= 0.05 && sw.drift <= 0.05, 'planted hand or knee slides'], [footMin > 0.3, `lifted foot scrapes the floor ${r1(footMin)}`]]);
  return ex;
}

/* ===================================================================================================================
   High plank (push.js makePush top pose): spider plank, right knee drawn out to the right elbow
   =================================================================================================================== */
function spiderPlank(meta) {
  const id = meta.exercise.id, { makePush } = require('./push');
  const F = makePush({ handY: 0, handZ: 25, ankleZ: 8, footTilt: -8, flarePole: [-1, 0.4, 0.45] });
  const plank = F.rep(46, { topElbow: 8, botChest: 11, T: { hold: 0.8, down: 1.8, pause: 0.3, up: 1.1, D: 5.0 } }).poses.top;
  const h0 = plank.ch.hip_r, k0 = plank.ch.knee_r.flex, a0 = plank.ch.ankle_r.dorsi;
  const TOP = { flex: 118, abd: 38, rot: 18, knee: 132, dorsi: -25 };
  const sm = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  function draw(f) {
    const q = clone(plank), fk1 = sm(f / 0.55), fa = sm(f / 0.7), ff = sm((f - 0.1) / 0.9);
    q.ch.hip_r = { flex: r1(h0.flex + (TOP.flex - h0.flex) * ff), abd: r1(h0.abd + (TOP.abd - h0.abd) * fa), rot: r1(h0.rot + (TOP.rot - h0.rot) * fa) };
    q.ch.knee_r = { flex: r1(k0 + (TOP.knee - k0) * fk1) }; q.ch.ankle_r = { dorsi: r1(a0 + (TOP.dorsi - a0) * fk1) };
    q.ik.leg_r.weight = f > 0 ? 0 : 1;
    return q;
  }
  const poses = { plank, peel: draw(0.05), d1: draw(0.25), d2: draw(0.5), d3: draw(0.75), top: draw(1), hold: draw(1.02), near: draw(0.03) };
  const keyframes = kf(meta, [['plank', 'setup', 0], ['plank', 'setup', 1], ['peel', 'draw', 0.1], ['d1', 'draw', 0.35], ['d2', 'draw', 0.6], ['d3', 'draw', 0.8], ['top', 'draw', 1], ['hold', 'hold', 0.5], ['top', 'hold', 1],
    ['d3', 'return', 0.2], ['d2', 'return', 0.45], ['d1', 'return', 0.7], ['near', 'return', 0.92], ['plank', 'return', 1], ['plank', 'end']]);
  X.wrapPoses(poses);
  const ex = H.module_(meta, F.contacts, poses, keyframes); ex.props = [MAT(10, 200)];
  const HB = require('./b6-16');
  let legMin = 1e9, legBody = 1e9;
  const rep = H.loopReport(ex, { planted: ['arm_r', 'arm_l', 'leg_l'], probe: (W, pz) => { if (pz.ik.leg_r.weight < 0.999 && pz.ch.knee_r.flex > k0 + 10) legMin = Math.min(legMin, ...['foot_r', 'shank_r', 'calf_r'].map((s) => H.bottomOf(W, s)));
    for (const a of ['knee_r', 'ankle_r']) for (const b of ['elbow_r', 'wrist_r', 'shoulder_r']) legBody = Math.min(legBody, V.len(V.sub(W[a].p, W[b].p))); } });
  const W0 = L.fk(plank, F.contacts), Wt = L.fk(poses.top, F.contacts);
  const set = H.setKin(ex);
  set('Hip flexion', 'setup', `${dg(h0.flex)} (plank)`); set('Hip flexion', 'peak', `${dg(TOP.flex)} with the knee ${r1(V.len(V.sub(Wt.knee_r.p, Wt.elbow_r.p)))} cm from the elbow`);
  set('Hip abduction', 'setup', dg(h0.abd)); set('Hip abduction', 'peak', `${dg(TOP.abd)} (knee ${r1(Wt.knee_r.p[2] - Wt.elbow_r.p[2])} cm outside the elbow)`);
  set('Body line', 'setup', `${dg(require('./b6-18').bodyLine(W0))} off straight`); set('Body line', 'peak', 'Unchanged (pelvis fixed)');
  set('Support', 'setup', 'Both hands and feet planted'); set('Support', 'peak', 'Hands and the left foot planted');
  set('Tempo', 'setup', '1 s plank'); set('Tempo', 'peak', '0.9 s in, 0.5 s hold, 0.9 s back');
  const m = X.fitMeasure(ex, 'hipFlexion', 3);
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify(rep)} legMin ${r1(legMin)} legBody ${r1(legBody)} m ${r1(m)}`);
  finish(ex, id, rep, [[legMin > 0.5, `moving leg near the floor ${r1(legMin)}`], [legBody > 7, `leg into the arm ${r1(legBody)}`]]);
  return ex;
}

/* ===================================================================================================================
   Standing on the left leg (as author-back-forward-leg-swings.js): side to side leg swings
   =================================================================================================================== */
function sideLegSwings(meta) {
  const id = meta.exercise.id, TOE = 6, HALF = 9, HIKE = -3;
  const contacts = [H.legC('r', { rot: H.footQ(0, -TOE) }), H.legC('l', { rot: H.footQ(0, TOE) })];
  const FOOT = { r: [0, L.ANKLE_H, HALF], l: [0, L.ANKLE_H, -HALF] };
  const st = L.POSES.standing({ stance: HALF, toeOut: TOE }).pose;
  // abd: right hip abduction (deg, - = across the front of the left leg); the pelvis rolls a few degrees with the swing
  function poseAt(abd, { planted = false, shift = 1, clr = 1.5 } = {}) {
    const p = clone(st);
    const flex = abd < 0 ? Math.min(28, -abd * 1.6) + 4 : 4 + abd * 0.08;   // the leg passes in front of the standing leg
    const roll = -abd * 0.06 + (planted ? 0 : HIKE * Math.max(0, 1 - Math.abs(abd) / 15));
    p.root.pos = [0, 90, r1(-3.4 * shift)]; p.root.rot = { pitch: 0, roll: r1(roll) };
    Object.assign(p.ch, { spine_l5: { rot: 0, flex: 0, latFlex: r1(-roll * 0.5) }, spine_t12: { rot: 0, flex: 0, latFlex: r1(-roll * 0.5) }, spine_t6: { rot: 0, flex: 0, latFlex: 0 } });
    p.ch.hip_r = { flex: r1(flex), abd: r1(abd), rot: 0 }; p.ch.knee_r = { flex: 4 }; p.ch.ankle_r = { dorsi: r1(-10 + 22 * Math.max(0, 1 - Math.abs(abd) / 18)) };
    p.ik = { leg_l: { target: FOOT.l.slice(), weight: 1 }, leg_r: { target: FOOT.r.slice(), weight: planted ? 1 : 0 } };
    let a = 70, b = 100;
    for (let i = 0; i < 50; i++) { const y = (a + b) / 2; p.root.pos[1] = y; if (H.kneeOf(L.fk(p, contacts), 'l') > 5) a = y; else b = y; }
    p.root.pos[1] = r1((a + b) / 2);
    p.ch.sc_r = { protract: 4, elevate: 2 }; p.ch.sc_l = { protract: 4, elevate: 2 };
    let q = H.handsOnHips(p);
    q = H.fitLeg(q, 'l', contacts[1], FOOT.l, { rot: -TOE });
    if (planted) q = H.fitLeg(q, 'r', contacts[0], FOOT.r, { rot: TOE });
    else if (H.bottomOf(L.fk(q, contacts), 'foot_r') < clr) {
      let k0 = q.ch.knee_r.flex, k1 = 60;
      for (let i = 0; i < 40; i++) { q.ch.knee_r.flex = (k0 + k1) / 2; if (H.bottomOf(L.fk(q, contacts), 'foot_r') < clr) k0 = q.ch.knee_r.flex; else k1 = q.ch.knee_r.flex; }
      q.ch.knee_r.flex = r1(k1 + 0.2);
    }
    q.ik = clone(p.ik);
    return q;
  }
  const poses = { stand: poseAt(0, { planted: true, shift: 0 }), shiftFK: poseAt(0, { planted: true }) };
  poses.shiftFK.ik.leg_r.weight = 0;
  // dense swing keys: abd(t) on a sine with a growing envelope (out to OUT[k], across to IN[k] on swing k), clear of the floor
  const OUT = [26, 34, 40], IN = [12, 16, 18], T0 = 0.9, T1 = 6.0, N = 3, per = (T1 - T0) / N, STEP = 8;
  const keyframes = [{ t: 0, pose: 'stand' }, { t: 0.5, pose: 'shiftFK' }];
  let names = [];
  for (let k = 0; k < N; k++) for (let i = 0; i < STEP; i++) {
    const u = i / STEP, sv = Math.sin(2 * Math.PI * u), abd = sv >= 0 ? OUT[k] * sv : IN[k] * sv, n = `s${k}_${i}`;
    poses[n] = poseAt(r1(abd), { clr: 1.2 }); keyframes.push({ t: +(T0 + per * (k + u)).toFixed(3), pose: n }); names.push(n);
  }
  poses.end = poseAt(0, { clr: 1.2 }); keyframes.push({ t: T1, pose: 'end' }, { t: 6.3, pose: 'shiftFK' }, { t: 6.6, pose: 'stand' }, { t: 6.8, pose: 'stand' });
  poses.o3 = poses[`s2_${STEP / 4}`]; poses.i3 = poses[`s2_${(3 * STEP) / 4}`];
  const mids = [`s0_0`, `s1_0`, `s2_0`];
  X.wrapPoses(poses);
  const ex = H.module_(meta, contacts, poses, keyframes);
  let footMin = 1e9, trunkMax = 0, footGap = 1e9;
  const trunkLean = (W) => V.angle(V.sub(W.neck_c7.p, W.pelvis.p), [0, 1, 0]);
  const rep = H.loopReport(ex, { planted: ['leg_l', 'leg_r'], probe: (W, pz, t) => { if (t > 0.9 && t < 6.1) { footMin = Math.min(footMin, H.bottomOf(W, 'foot_r')); footGap = Math.min(footGap, V.len(V.sub(W.ankle_r.p, W.ankle_l.p)), V.len(V.sub(W.knee_r.p, W.knee_l.p))); } trunkMax = Math.max(trunkMax, trunkLean(W)); } });
  const Wo = L.fk(poses.o3, contacts), Wi = L.fk(poses.i3, contacts), Ws = L.fk(poses.stand, contacts);
  const set = H.setKin(ex);
  set('Hip abduction', 'setup', dg(0)); set('Hip abduction', 'peak', `${dg(poses.o3.ch.hip_r.abd)} on the third swing out`);
  set('Hip adduction', 'setup', dg(0)); set('Hip adduction', 'peak', `${dg(-poses.i3.ch.hip_r.abd)} across (hip flexed ${dg(poses.i3.ch.hip_r.flex)} so the leg passes in front of the standing leg)`);
  set('Knee', 'setup', `Standing knee ${dg(H.kneeOf(Ws, 'l'))}`); set('Knee', 'peak', `Swinging knee ${dg(H.kneeOf(Wo, 'r'))}-${dg(Math.max(...mids.map((n) => poses[n].ch.knee_r.flex)))} (softens as the foot passes under the hip)`);
  set('Trunk', 'setup', 'Tall'); set('Trunk', 'peak', `Within ${dg(trunkMax)} of vertical`);
  set('Tempo', 'setup', 'Stand 0.8 s'); set('Tempo', 'peak', 'Three swings out and across, about 1.6 s each, building the range');
  const m = X.fitMeasure(ex, 'hipFlexion', 3);
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify(rep)} footMin ${r1(footMin)} legGap ${r1(footGap)} trunk ${r1(trunkMax)} m ${r1(m)}`);
  finish(ex, id, rep, [[footMin > -0.3, 'swinging foot scrapes'], [footGap > 11, `legs collide ${r1(footGap)}`]]);
  return ex;
}

/* ===================================================================================================================
   Standing at a wall (as author-standing-hip-extension.js): opposite arm and leg raise. Left foot and right hand planted;
   the straight right leg sweeps back while the left arm reaches up the wall overhead.
   =================================================================================================================== */
function wallOppositeRaise(meta) {
  const id = meta.exercise.id, TOE = 6, HALF = 9, SHIFT_Z = -3.5, HIP_EXT = -18, PITCH = -5;
  const contacts = [H.legC('l', { rot: H.footQ(0, TOE) }), H.wallHand('r'), H.wallHand('l')];
  const legOnly = [contacts[0]];
  const st = L.POSES.standing({ stance: HALF, toeOut: TOE }).pose;
  const FOOT_L = [0, L.ANKLE_H, -HALF];
  const REST_PITCH = Math.atan2(5, 16) / R.DEG;
  let HAND = null, ARM0 = null;
  function body(g) {
    const p = clone(st);
    p.root.pos = [r1(1.2 * g), 90, SHIFT_Z]; p.root.rot = { pitch: r1(PITCH * g) };
    Object.assign(p.ch, { spine_l5: { rot: 0, flex: 0, latFlex: 0 }, spine_t12: { rot: 0, flex: 0, latFlex: 0 }, spine_t6: { rot: 0, flex: 0, latFlex: 0 } });
    const lean = -PITCH * g; p.ch.neck_c7 = { rot: 0, flex: r1(-lean * 0.4) }; p.ch.head_c1 = { rot: 0, flex: r1(-lean * 0.45) };
    p.ch.hip_r = { flex: r1(4 + (HIP_EXT - 4) * g), abd: 1, rot: 0 }; p.ch.knee_r = { flex: r1(12 + (3 - 12) * g) }; p.ch.ankle_r = { dorsi: r1(-6 - 14 * g) };
    p.ik = { leg_l: { target: FOOT_L.slice(), weight: 1 } };
    let a = 70, b = 100;
    for (let i = 0; i < 50; i++) { const y = (a + b) / 2; p.root.pos[1] = y; if (H.kneeOf(L.fk(p, contacts), 'l') > 5) a = y; else b = y; }
    p.root.pos[1] = r1((a + b) / 2);
    const toesDown = 4 + 16 * g;
    const pitchOf = (W) => Math.atan2(-(W.toe_r.p[1] - W.ankle_r.p[1]), Math.hypot(W.toe_r.p[0] - W.ankle_r.p[0], W.toe_r.p[2] - W.ankle_r.p[2])) / R.DEG - REST_PITCH;
    const setAnkle = () => { let d0 = -60, d1 = 30; for (let i = 0; i < 40; i++) { const d = (d0 + d1) / 2; p.ch.ankle_r.dorsi = d; if (pitchOf(L.fk(p, contacts)) > toesDown) d0 = d; else d1 = d; } p.ch.ankle_r.dorsi = r1((d0 + d1) / 2); };
    setAnkle();
    if (H.bottomOf(L.fk(p, contacts), 'foot_r') < 1.5) { let k0 = p.ch.knee_r.flex, k1 = 45; for (let i = 0; i < 40; i++) { p.ch.knee_r.flex = (k0 + k1) / 2; setAnkle(); if (H.bottomOf(L.fk(p, contacts), 'foot_r') < 1.5) k0 = p.ch.knee_r.flex; else k1 = p.ch.knee_r.flex; } p.ch.knee_r.flex = r1(k1 + 0.1); setAnkle(); }
    p.ch.sc_r = { protract: 6, elevate: 2 }; p.ch.sc_l = { protract: 6, elevate: 2 };
    return H.fitLeg(p, 'l', contacts[0], FOOT_L, { rot: -TOE });
  }
  { const W = L.fk(body(0), legOnly); HAND = H.wallHandTargets(W.shoulder_r.p, { flex: 40 }); }
  function poseAt(g, ga) {
    let q = body(g);
    for (const s of ['r', 'l']) { q = H.fitArm(q, s, contacts.find((c) => c.id === `arm_${s}`), HAND[s], H.WALL_ARM_GUESS(s)); delete q.__cost; q.ik[`arm_${s}`] = { target: HAND[s].slice(), weight: 1 }; }
    if (!ARM0) ARM0 = { sh: clone(q.ch.shoulder_l), el: q.ch.elbow_l.flex, wr: clone(q.ch.wrist_l), sc: clone(q.ch.sc_l) };
    if (ga > 0) {
      // left arm: from the wall-hand channels to overhead (shoulder elevation about 165 in the forward plane, elbow
      // straightening late so the hand stays off the wall), thumb up
      const e = ga, el = (u) => Math.max(0, Math.min(1, (u - 0.45) / 0.55));
      q.ch.shoulder_l = { plane: r1(ARM0.sh.plane + (82 - ARM0.sh.plane) * e), elev: r1(ARM0.sh.elev + (165 - ARM0.sh.elev) * e), axial: r1(ARM0.sh.axial * (1 - e)) };
      q.ch.elbow_l = { flex: r1(ARM0.el + (6 - ARM0.el) * el(e) + 14 * Math.sin(Math.PI * Math.min(1, e / 0.8))) };
      const w = el(e); q.ch.wrist_l = { pron: r1(ARM0.wr.pron * (1 - w)), flex: r1(ARM0.wr.flex * (1 - w)), dev: r1(ARM0.wr.dev * (1 - w)) };
      q.ch.sc_l = { protract: r1(6 - 4 * e), elevate: r1(2 + 18 * e) };
      q.ik.arm_l.weight = 0;
    }
    return q;
  }
  const poses = { stand: poseAt(0, 0) };
  poses.rel = poseAt(0, 0); poses.rel.ik.arm_l.weight = 0;
  for (const [k, f] of [['25', 0.25], ['50', 0.5], ['75', 0.75], ['top', 1], ['hold', 1.02]]) poses[`u${k}`] = poseAt(f, f);
  poses.near = poseAt(0.04, 0.04);
  const keyframes = kf(meta, [['stand', 'setup', 0], ['stand', 'setup', 0.85], ['rel', 'setup', 1], ['u25', 'raise', 0.3], ['u50', 'raise', 0.55], ['u75', 'raise', 0.78], ['utop', 'raise', 1], ['uhold', 'hold', 0.5], ['utop', 'hold', 1],
    ['u75', 'lower', 0.25], ['u50', 'lower', 0.5], ['u25', 'lower', 0.75], ['near', 'lower', 0.92], ['rel', 'lower', 1], ['stand', 'rest', 0.3], ['stand', 'end']]);
  X.wrapPoses(poses);
  const ex = H.module_(meta, contacts, poses, keyframes);
  const WALL_X = H.wallFaceX(poses.stand, contacts);
  ex.props = [{ id: 'wall', kind: 'wall', center: [r1(WALL_X + 5), 0, 0], size: [10, 220, 120] }];
  let toeMin = 1e9, trunkMax = 0, handFront = -1e9;
  const trunkLean = (W) => V.angle(V.sub(W.neck_c7.p, W.pelvis.p), [0, 1, 0]);
  const rep = H.loopReport(ex, { planted: ['leg_l', 'arm_r'], probe: (W, pz) => { toeMin = Math.min(toeMin, H.bottomOf(W, 'foot_r')); trunkMax = Math.max(trunkMax, trunkLean(W)); if (pz.ik.arm_l.weight < 0.999) handFront = Math.max(handFront, H.frontOf(W, 'hand_l'), H.frontOf(W, 'forearm_l')); } });
  const Ws = L.fk(poses.stand, contacts), Wt = L.fk(poses.utop, contacts);
  const thigh = (W) => V.angle(V.sub(W.knee_r.p, W.hip_r.p), [0, -1, 0]);
  const armUp = (W) => V.angle(V.sub(W.wrist_l.p, W.shoulder_l.p), [0, 1, 0]);
  const set = H.setKin(ex);
  set('Hip extension', 'setup', `Hip ${dg(poses.stand.ch.hip_r.flex)} flexion`); set('Hip extension', 'peak', `${dg(-poses.utop.ch.hip_r.flex)} (thigh ${dg(thigh(Wt))} behind vertical with a ${-PITCH}° pelvic tip)`);
  set('Shoulder flexion', 'setup', `Left hand on the wall (arm ${dg(armUp(Ws))} from vertical)`); set('Shoulder flexion', 'peak', `Arm ${dg(armUp(Wt))} from vertical, reaching up the wall`);
  set('Trunk', 'setup', 'Tall'); set('Trunk', 'peak', `Within ${dg(trunkMax)} of vertical; spine channels at 0`);
  set('Support', 'setup', 'Left foot and both hands'); set('Support', 'peak', 'Left foot and right hand stay planted');
  set('Tempo', 'setup', 'Stand 0.8 s'); set('Tempo', 'peak', '1.2 s up, 0.8 s hold, 1.2 s down');
  ex.checks.measure = { name: 'trunkFlexion', min: 0, max: Math.ceil(trunkMax + 2) };
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify(rep)} toeMin ${r1(toeMin)} trunk ${r1(trunkMax)} wall ${WALL_X} handFront ${r1(handFront)}`);
  finish(ex, id, rep, [[toeMin > 0.5, 'moving foot scrapes'], [handFront < WALL_X + 1, `left arm into the wall ${r1(handFront)}`]]);
  return ex;
}

/* ===================================================================================================================
   Long sitting on the floor, hands planted behind the hips: seated single (straight) leg raise
   =================================================================================================================== */
function seatedLegRaise(meta) {
  const id = meta.exercise.id, LEAN = 24;
  const z0 = () => ({ rot: 0, flex: 0, latFlex: 0 });
  let p = { root: { pos: [0, 12, 0], rot: { pitch: LEAN } }, ch: { spine_l5: { ...z0(), flex: 4 }, spine_t12: { ...z0(), flex: 4 }, spine_t6: { ...z0(), flex: 2 }, neck_c7: { rot: 0, flex: 10 }, head_c1: { rot: 0, flex: 8 },
    sc_r: { protract: 0, elevate: 4 }, sc_l: { protract: 0, elevate: 4 }, hip_r: { flex: 62, abd: 3, rot: 0 }, hip_l: { flex: 62, abd: 3, rot: 0 }, knee_r: { flex: 3 }, knee_l: { flex: 3 }, ankle_r: { dorsi: 0 }, ankle_l: { dorsi: 0 },
    shoulder_r: { plane: -20, elev: 25, axial: 0 }, shoulder_l: { plane: -20, elev: 25, axial: 0 }, elbow_r: { flex: 5 }, elbow_l: { flex: 5 }, wrist_r: { pron: 0, flex: 0, dev: 0 }, wrist_l: { pron: 0, flex: 0, dev: 0 } } };
  const lowLeg = (W, s) => Math.min(...[`calf_${s}`, `foot_${s}`, `thigh_${s}`].map((x) => H.bottomOf(W, x)));
  p = L.solvePose(p, ['root.pos.1', 'ch.hip_r.flex', 'ch.neck_c7.flex'], [(W) => [(Math.min(H.bottomOf(W, 'buttock_r'), H.bottomOf(W, 'pelvis')) - 0.2) * 4, (lowLeg(W, 'r') - 0.3) * 3], (W) => { const g = V.sub(Q.rot(W.head_c1.q, [1, 0, 0]), [1, 0, 0]); return [g[1] * 2]; }]).pose;
  p.ch.hip_l = clone(p.ch.hip_r);
  const W0 = L.fk(p);
  const HAND = { r: [r1(W0.shoulder_r.p[0] - 9), 2.7, r1(W0.shoulder_r.p[2] + 3)], l: [r1(W0.shoulder_l.p[0] - 9), 2.7, r1(W0.shoulder_l.p[2] - 3)] };
  const contacts = [H.handC('r', [-1, 0.2, 0.6]), H.handC('l', [-1, 0.2, -0.6])];
  const guess = (s) => [{ [`shoulder_${s}`]: { plane: -30, elev: 30, axial: 0 }, [`elbow_${s}`]: { flex: 5 }, [`wrist_${s}`]: { pron: 0, flex: -70, dev: 0 } }, { [`shoulder_${s}`]: { plane: -60, elev: 40, axial: 60 }, [`elbow_${s}`]: { flex: 10 }, [`wrist_${s}`]: { pron: 90, flex: -70, dev: 0 } }];
  for (const s of ['r', 'l']) { p = H.fitArm(p, s, contacts.find((c) => c.id === `arm_${s}`), HAND[s], guess(s)); delete p.__cost; }
  p.ik = { arm_r: { target: HAND.r.slice(), weight: 1 }, arm_l: { target: HAND.l.slice(), weight: 1 } };
  const H0 = p.ch.hip_r.flex, LIFT = 26;
  const at = (f) => { const q = clone(p); q.ch.hip_r = { flex: r1(H0 + LIFT * f), abd: 3, rot: 0 }; q.ch.knee_r = { flex: r1(3 - 1 * f) }; q.ch.ankle_r = { dorsi: r1(0 + 8 * f) }; return q; };
  const poses = { rest: at(0), u25: at(0.25), u50: at(0.5), u75: at(0.75), top: at(1), hold: at(1.03), near: at(0.03) };
  const keyframes = kf(meta, [['rest', 'setup', 0], ['rest', 'setup', 1], ['u25', 'raise', 0.3], ['u50', 'raise', 0.55], ['u75', 'raise', 0.78], ['top', 'raise', 1], ['hold', 'hold', 0.5], ['top', 'hold', 1],
    ['u75', 'lower', 0.25], ['u50', 'lower', 0.5], ['u25', 'lower', 0.75], ['near', 'lower', 0.95], ['rest', 'rest', 0.3], ['rest', 'end']]);
  X.wrapPoses(poses);
  const ex = H.module_(meta, contacts, poses, keyframes); ex.props = [MAT(10, 180)];
  const rep = H.loopReport(ex, { planted: ['arm_r', 'arm_l'] });
  const Wr = L.fk(poses.rest, contacts), Wt = L.fk(poses.top, contacts);
  const armErr = Math.max(...['r', 'l'].map((s) => V.len(V.sub(Wr[`wrist_${s}`].p, HAND[s]))));
  const lift = (W) => H.bottomOf(W, 'foot_r');
  const trunkBack = (W) => V.angle(V.sub(W.neck_c7.p, W.pelvis.p), [0, 1, 0]);
  const set = H.setKin(ex);
  set('Hip flexion', 'setup', `${dg(H0)} (sitting, trunk reclined ${dg(trunkBack(Wr))})`); set('Hip flexion', 'peak', `${dg(H0 + LIFT)} (+${LIFT}°)`);
  set('Leg lift', 'setup', 'Heel resting on the mat'); set('Leg lift', 'peak', `Heel ${r1(lift(Wt))} cm off the mat`);
  set('Trunk', 'setup', `Reclined ${dg(trunkBack(Wr))} from vertical, hands ${Math.round(Wr.hip_r.p[0] - HAND.r[0])} cm behind the hips`); set('Trunk', 'peak', 'Unchanged (pelvis fixed)');
  set('Knee', 'setup', dg(H.kneeOf(Wr, 'r'))); set('Knee', 'peak', `${dg(H.kneeOf(Wt, 'r'))} (locked)`);
  set('Tempo', 'setup', 'Sit 0.8 s'); set('Tempo', 'peak', '1.2 s up, 0.8 s hold, 1.4 s down');
  const m = X.fitMeasure(ex, 'hipFlexion', 3);
  const low = { butt: r1(H.bottomOf(Wr, 'buttock_r')), calf: r1(lowLeg(Wr, 'r')), calfL: r1(lowLeg(Wr, 'l')) };
  console.log(`${meta.exercise.name}: H0 ${H0} hand ${HAND.r} wrote ${L.write(ex)}\n  ${JSON.stringify(rep)} armErr ${r1(armErr)} low ${JSON.stringify(low)} m ${r1(m)}`);
  finish(ex, id, rep, [[armErr < 1, `hands off target ${r1(armErr)}`]]);
  return ex;
}

/* ===================================================================================================================
   Side lying (base of author-hip-abduction.js): hip adduction of the bottom leg. Built lying on the left side with the
   left (bottom) leg working and the top knee resting on the mat in front, then mirrored (core-b mirror) so the module is
   authored on the right side like every one-sided move.
   =================================================================================================================== */
function sideLyingAdduction(meta) {
  const id = meta.exercise.id, CB = require('./core-b');
  const zero = () => ({ rot: 0, flex: 0, latFlex: 0 });
  const body = { root: { pos: [0, 20, 0], rot: { yaw: -90, pitch: 0, roll: -90 } }, ch: {
    spine_l5: zero(), spine_t12: zero(), spine_t6: zero(), neck_c7: { rot: 0, flex: 4, latFlex: -12 }, head_c1: { rot: 0, flex: 4, latFlex: -10 },
    sc_r: { protract: 8, elevate: 0 }, sc_l: { protract: 0, elevate: 12 },
    shoulder_l: { plane: 90, elev: 110, axial: -75 }, elbow_l: { flex: 148 }, wrist_l: { pron: 0, flex: 0, dev: 0 },
    shoulder_r: { plane: 60, elev: 40, axial: 0 }, elbow_r: { flex: 40 }, wrist_r: { pron: 0, flex: 0, dev: 0 },
    hip_l: { flex: 2, abd: 0, rot: 0 }, knee_l: { flex: 4 }, ankle_l: { dorsi: -10 },
    hip_r: { flex: 75, abd: -10, rot: 0 }, knee_r: { flex: 95 }, ankle_r: { dorsi: -20 } } };
  const NOTLEGR = ['ribcage', 'chest', 'abdomen', 'buttock_l', 'upperarm_l', 'hand_l', 'forearm_l'];
  const TRUNK = ['ribcage', 'chest', 'abdomen', 'buttock_l', 'upperarm_l', 'hand_l', 'forearm_l'];
  let base = L.solvePose(body, ['root.pos.1', 'ch.spine_l5.latFlex', 'ch.spine_t12.latFlex', 'ch.spine_t6.latFlex', 'ch.hip_l.abd', 'ch.hip_l.flex'], [
    (W) => [(H.bottomOf(W, 'pelvis') - 0.6) * 3, H.bottomOf(W, 'deltoid_l') * 3, (H.bottomOf(W, 'thigh_l') - 0.4) * 2, Math.min(0, H.bottomOf(W, 'thigh_l') - 0.1) * 8, (H.bottomOf(W, 'shank_l') - 0.6) * 2, Math.min(0, H.bottomOf(W, 'foot_l')) * 4,
      ...TRUNK.map((x) => Math.min(0, H.bottomOf(W, x)) * 4)],
    L.obj.reg('ch.spine_l5.latFlex', 0, 0.05), L.obj.reg('ch.spine_t12.latFlex', 0, 0.05), L.obj.reg('ch.spine_t6.latFlex', 0, 0.05), L.obj.reg('ch.hip_l.flex', 2, 0.1)], { iters: 400 }).pose;
  // top leg: knee and shin resting on the mat in front (hip adduction within the limit, inward rotation, a little forward roll of the body)
  base = L.solvePose(base, ['ch.hip_r.abd', 'root.rot.pitch', 'root.pos.1'], [
    (W) => [(Math.min(H.bottomOf(W, 'shank_r'), H.bottomOf(W, 'calf_r')) - 0.4) * 3, Math.min(0, H.bottomOf(W, 'foot_r') - 0.3) * 6, Math.min(0, H.bottomOf(W, 'thigh_r') - 0.2) * 6,
      (H.bottomOf(W, 'pelvis') - 0.6) * 2, Math.min(0, H.bottomOf(W, 'deltoid_l')) * 6, ...TRUNK.map((x) => Math.min(0, H.bottomOf(W, x)) * 6), Math.min(0, H.bottomOf(W, 'thigh_l')) * 6],
    (W, q) => [(q.root.rot.pitch || 0) * 0.15, Math.max(0, Math.abs(q.root.rot.pitch || 0) - 22) * 5, Math.max(0, q.ch.hip_r.abd) * 5, Math.max(0, -24 - q.ch.hip_r.abd) * 5, Math.min(0, H.bottomOf(L.fk(q), 'foot_l')) * 6, Math.max(0, Math.abs(q.ch.hip_r.rot) - 38) * 5, (q.ch.hip_r.flex - 75) * 0.02, Math.max(0, q.ch.hip_r.flex - 115) * 5]], { iters: 500 }).pose;
  const Wb = L.fk(base);
  const HAND_R = [r1(Wb.spine_t12.p[0] + 6), 2.7, r1(Wb.shoulder_r.p[2] + 2)];
  const cR = H.handC('r', [-0.3, 1, 0.6]);
  base.ik = { arm_r: { target: HAND_R.slice(), weight: 1 } };
  base = H.fitArm(base, 'r', cR, HAND_R, [{ shoulder_r: { plane: 60, elev: 40, axial: 0 }, elbow_r: { flex: 40 }, wrist_r: { pron: 0, flex: -60, dev: 0 } }]); delete base.__cost;
  base.ik = { arm_r: { target: HAND_R.slice(), weight: 1 } };
  const A0 = base.ch.hip_l.abd, LIFT = 20;
  const at = (f) => { const q = clone(base); q.ch.hip_l = { flex: r1(base.ch.hip_l.flex - 3 * f), abd: r1(A0 - LIFT * f), rot: 0 }; q.ch.ankle_l = { dorsi: r1(-28 + 22 * f) }; return q; };
  const raw = { rest: at(0), u25: at(0.25), u50: at(0.5), u75: at(0.75), top: at(1), hold: at(1.03), near: at(0.03) };
  const poses = {}; for (const [k, v] of Object.entries(raw)) poses[k] = CB.mirror(v);
  const contacts = [H.handC('l', [-0.3, 1, -0.6])];
  const keyframes = kf(meta, [['rest', 'setup', 0], ['rest', 'setup', 1], ['u25', 'raise', 0.3], ['u50', 'raise', 0.55], ['u75', 'raise', 0.78], ['top', 'raise', 1], ['hold', 'hold', 0.5], ['top', 'hold', 1],
    ['u75', 'lower', 0.25], ['u50', 'lower', 0.5], ['u25', 'lower', 0.75], ['near', 'lower', 0.95], ['rest', 'rest', 0.3], ['rest', 'end']]);
  X.wrapPoses(poses);
  const ex = H.module_(meta, contacts, poses, keyframes); ex.props = [MAT(10, 200)];
  const dSeg = (W, a1, a2, b1, b2) => { let m = 1e9; for (let i = 0; i <= 10; i++) for (let k = 0; k <= 10; k++) { const pa = V.add(W[a1].p, V.scale(V.sub(W[a2].p, W[a1].p), i / 10)), pb = V.add(W[b1].p, V.scale(V.sub(W[b2].p, W[b1].p), k / 10)); m = Math.min(m, V.len(V.sub(pa, pb))); } return m; };
  let legGap = 1e9;
  const rep = H.loopReport(ex, { planted: ['arm_l'], probe: (W) => { legGap = Math.min(legGap, dSeg(W, 'knee_r', 'ankle_r', 'hip_l', 'knee_l'), dSeg(W, 'knee_r', 'ankle_r', 'knee_l', 'ankle_l'), dSeg(W, 'hip_r', 'knee_r', 'knee_l', 'ankle_l')); } });
  const Wr = L.fk(poses.rest, contacts), Wt = L.fk(poses.top, contacts);
  const set = H.setKin(ex);
  set('Hip adduction', 'setup', `Bottom leg on the mat (abduction channel ${dg(poses.rest.ch.hip_r.abd)})`); set('Hip adduction', 'peak', `${dg(poses.top.ch.hip_r.abd)}: ankle ${r1(Wt.ankle_r.p[1] - Wr.ankle_r.p[1])} cm up`);
  set('Hip flexion', 'setup', `Bottom hip ${dg(poses.rest.ch.hip_r.flex)}, top hip ${dg(poses.rest.ch.hip_l.flex)}`); set('Hip flexion', 'peak', `Bottom hip ${dg(poses.top.ch.hip_r.flex)}`);
  set('Top leg', 'setup', `Knee ${dg(H.kneeOf(Wr, 'l'))}, resting on the mat in front`); set('Top leg', 'peak', 'Unchanged');
  set('Pelvis', 'setup', 'Stacked'); set('Pelvis', 'peak', 'Unchanged (pelvis fixed)');
  set('Tempo', 'setup', 'Rest 0.8 s'); set('Tempo', 'peak', '1.2 s up, 0.5 s hold, 1.7 s down');
  const m = X.fitMeasure(ex, 'hipFlexion', 3);
  const low = {}; for (const x of ['pelvis', 'deltoid_r', 'thigh_r', 'shank_r', 'calf_l', 'shank_l', 'foot_l', 'hand_l', 'head']) low[x] = r1(H.bottomOf(Wr, x));
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify(rep)} legGap ${r1(legGap)} low ${JSON.stringify(low)} m ${r1(m)}`);
  finish(ex, id, rep, [[legGap > 9, `legs collide ${r1(legGap)}`]]);
  return ex;
}

/* ===================================================================================================================
   45-degree back extension (gear-pack hyperextension_bench), arms crossed on the chest: g3-benches.hyper45 (same body
   and pad fit) extended with a one-leg option (left leg held lifted just behind the working leg, FK) and a twist option
   (thoracic and lumbar rotation toward one side as the trunk reaches the line, alternating).
   =================================================================================================================== */
function hyper45x(meta, opt = {}) {
  const GB = require('./gear-benches'), G3 = require('./g3-benches');
  const { inFrame, dirIn, copyArm, armsAt } = G3;
  const id = meta.exercise.id, ANGLE = 45, STANCE = opt.oneLeg ? 9 : 11, KNEE = 4, HIPGAP = 16, ONE = !!opt.oneLeg;
  const hb0 = GB.hyperBench({ x: 0, params: { angle: ANGLE } });
  const feet = GB.hyperFeet(hb0, { stance: STANCE });
  const contacts = ONE ? feet.contacts.filter((c) => c.id === 'leg_r') : feet.contacts, d = hb0.points.legDir, n = hb0.points.legNormal, e = hb0.points.elevation;
  const z0 = () => ({ rot: 0, flex: 0, latFlex: 0 });
  const P0 = e - 90;
  let base = { root: { pos: [0, 100, 0], rot: { pitch: P0 } }, ch: { spine_l5: z0(), spine_t12: z0(), spine_t6: { rot: 0, flex: 2, latFlex: 0 }, neck_c7: { rot: 0, flex: 6 }, head_c1: { rot: 0, flex: 4 },
    sc_r: { protract: 6, elevate: 2 }, sc_l: { protract: 6, elevate: 2 }, hip_r: { flex: 0, abd: 2, rot: 0 }, hip_l: { flex: 0, abd: 2, rot: 0 }, knee_r: { flex: KNEE }, knee_l: { flex: KNEE }, ankle_r: { dorsi: 0 }, ankle_l: { dorsi: 0 },
    shoulder_r: { plane: 0, elev: 10, axial: 0 }, shoulder_l: { plane: 0, elev: 10, axial: 0 }, elbow_r: { flex: 10 }, elbow_l: { flex: 10 }, wrist_r: { pron: 0, flex: 0, dev: 0 }, wrist_l: { pron: 0, flex: 0, dev: 0 } } };
  base = L.solvePose(base, ['root.pos.0', 'root.pos.1', 'ch.hip_r.abd', 'ch.hip_l.abd'], [L.obj.at('ankle_r', feet.targets.r, 3), L.obj.at('ankle_l', feet.targets.l, 3)]).pose;
  const Wb0 = L.fk(base), T6 = (off) => inFrame(Wb0, 'spine_t6', off), Tx = (v) => dirIn(Wb0, 'spine_t6', v);
  const chestF = -Math.min(...['pecs_r', 'pecs_l', 'chest', 'ribcage'].map((sh) => GB.shapePlane(Wb0, sh, { o: Wb0.spine_t6.p, n: Tx([-1, 0, 0]) })));
  const gR = T6([chestF + 4.5, 4, -13]), gL = T6([chestF + 2.5, -2, 13]);
  const arms = armsAt(base, { g: gR, palm: Tx([-1, 0, 0]), elbow: T6([chestF + 14, -8, 20]), wElbow: 0.4 }, { g: gL, palm: Tx([-1, 0, 0]), elbow: T6([chestF + 10, -12, -20]), wElbow: 0.4 });
  base = arms; const armErr = arms.__err; delete base.__err; delete base.__cost;
  base.ik = ONE ? { leg_r: { target: feet.targets.r, weight: 1 } } : { leg_r: { target: feet.targets.r, weight: 1 }, leg_l: { target: feet.targets.l, weight: 1 } };
  const Wb = L.fk(base, contacts), HIP = Wb.hip_r.p.slice();
  const F = hb0.points.F, alongHip = V.dot(V.sub(HIP, F), d);
  const FRONT = -Math.min(...['quad_r', 'quad_l', 'thigh_r', 'thigh_l'].map((sh) => GB.shapePlane(Wb, sh, { o: F, n })));
  const hb = GB.hyperBench({ x: 0, params: { angle: ANGLE, padDist: r1(alongHip - HIPGAP), padDrop: r1(FRONT - 0.2) } });
  const FREE = opt.freeLift ?? 15;   // free leg: hip extended this much past the working leg, knee soft, toes pointed
  function key(h, spine, rot = 0) {
    const q = clone(base);
    Object.assign(q.ch, { spine_l5: { rot: r1(rot * 0.15), flex: spine[0], latFlex: 0 }, spine_t12: { rot: r1(rot * 0.45), flex: spine[1], latFlex: 0 }, spine_t6: { rot: r1(rot * 0.4), flex: 2, latFlex: 0 } });
    q.ch.neck_c7 = { rot: r1(rot * 0.3), flex: 6 };
    q.root.rot.pitch = r1(P0 - h);
    q.ch.hip_r.flex = r1(base.ch.hip_r.flex + h); q.ch.hip_l.flex = r1(base.ch.hip_l.flex + h);
    let sl = L.solvePose(q, ['root.pos.0', 'root.pos.1'], [L.obj.at('hip_r', HIP, 3)]).pose;
    for (const sd of ONE ? ['r'] : ['r', 'l']) sl = H.fitLeg(sl, sd, contacts.find((c) => c.id === `leg_${sd}`), feet.targets[sd], { abd: base.ch[`hip_${sd}`].abd, rot: 0, handRot: feet.footRot });
    if (ONE) { sl.ch.hip_l = { flex: r1(sl.ch.hip_r.flex - FREE), abd: 0, rot: 0 }; sl.ch.knee_l = { flex: 8 }; sl.ch.ankle_l = { dorsi: -25 }; }
    for (const sd of ['r', 'l']) copyArm(sl, base, sd);
    return sl;
  }
  const HMAX = opt.hmax ?? 72, SP = [10, 10], TW = opt.twist || 0;
  const KEYS = { top: [0, [0, 0]], d1: [HMAX * 0.3, [SP[0] * 0.2, SP[1] * 0.2]], d2: [HMAX * 0.6, [SP[0] * 0.55, SP[1] * 0.55]], d3: [HMAX * 0.85, [SP[0] * 0.85, SP[1] * 0.85]], bottom: [HMAX, SP], bottomHold: [HMAX - 1, SP] };
  const poses = {}; for (const [k, [h, sp]] of Object.entries(KEYS)) poses[k] = key(h, sp);
  let list;
  if (TW) {
    for (const [sg, nm] of [[1, 'R'], [-1, 'L']]) { poses[`a${nm}`] = key(HMAX * 0.3, [SP[0] * 0.2, SP[1] * 0.2], sg * TW * 0.45); poses[`t${nm}`] = key(0, [0, 0], sg * TW); poses[`h${nm}`] = key(0, [0, 0], sg * TW * 1.03); poses[`b${nm}`] = key(HMAX * 0.3, [SP[0] * 0.2, SP[1] * 0.2], sg * TW * 0.5); }
    list = [['top', 'setup', 0], ['top', 'setup', 1], ['d1', 'lower', 0.3], ['d2', 'lower', 0.58], ['d3', 'lower', 0.8], ['bottom', 'lower', 1], ['bottomHold', 'bottom', 1], ['d3', 'raiseR', 0.2], ['d2', 'raiseR', 0.42], ['aR', 'raiseR', 0.7], ['tR', 'raiseR', 1],
      ['hR', 'lower2', 0.12], ['bR', 'lower2', 0.4], ['d2', 'lower2', 0.65], ['d3', 'lower2', 0.82], ['bottom', 'lower2', 1], ['bottomHold', 'bottom2', 1], ['d3', 'raiseL', 0.2], ['d2', 'raiseL', 0.42], ['aL', 'raiseL', 0.7], ['tL', 'raiseL', 1], ['hL', 'top', 0.25], ['top', 'top', 0.85], ['top', 'end']];
  } else list = [['top', 'setup', 0], ['top', 'lower', 0], ['d1', 'lower', 0.3], ['d2', 'lower', 0.58], ['d3', 'lower', 0.8], ['bottom', 'lower', 1], ['bottomHold', 'bottom', 1], ['d3', 'raise', 0.2], ['d2', 'raise', 0.45], ['d1', 'raise', 0.72], ['top', 'raise', 1], ['top', 'end']];
  const keyframes = kf(meta, list).filter((k, i, a) => i === 0 || k.t > a[i - 1].t);
  X.wrapPoses(poses);
  const ex = H.module_(meta, contacts, poses, keyframes);
  ex.props = [hb.prop];
  const pr = { body: { d: 1e9 }, thigh: [1e9, -1e9], hipDrift: 0, low: 1e9, free: 1e9 };
  const pad = hb.surfaces.pad;
  const rep = H.loopReport(ex, { planted: ONE ? ['leg_r'] : ['leg_r', 'leg_l'], probe: (W, pz, tt) => {
    const b = GB.bodyClear(W, hb, { skip: /^(foot_|toe|calf_|shank_|quad_|thigh_|hand_|thumb_)/ }); if (b.d < pr.body.d) pr.body = Object.assign(b, { t: +tt.toFixed(2) });
    const th = Math.min(...(ONE ? ['quad_r'] : ['quad_r', 'quad_l']).map((sh) => GB.shapePlane(W, sh, pad))); pr.thigh = [Math.min(pr.thigh[0], th), Math.max(pr.thigh[1], th)];
    if (ONE) { pr.free = Math.min(pr.free, GB.shapePlane(W, 'quad_l', pad)); const fb = GB.bodyClear(W, hb, { skip: /^(?!(foot_l|calf_l|shank_l))/ }); if (fb.d < (pr.freeGear ?? 1e9)) { pr.freeGear = fb.d; pr.freePart = fb.part + '/' + fb.shape; } }
    pr.hipDrift = Math.max(pr.hipDrift, V.len(V.sub(W.hip_r.p, HIP)));
    pr.low = Math.min(pr.low, L.shapeMinY(W).y);
  } });
  const Wt = L.fk(poses.top, contacts), Wbot = L.fk(poses.bottom, contacts);
  const trunkFromLeg = (W) => V.angle(V.sub(W.neck_c7.p, W.pelvis.p), d);
  const set = H.setKin(ex);
  set('Hip flexion', 'setup', `${dg(poses.top.ch.hip_r.flex)} (body in one line along the ${ANGLE}° bench)`); set('Hip flexion', 'peak', `${dg(poses.bottom.ch.hip_r.flex)} at the bottom`);
  set('Trunk to the leg line', 'setup', dg(trunkFromLeg(Wt))); set('Trunk to the leg line', 'peak', `${dg(trunkFromLeg(Wbot))} at the bottom`);
  set('Hip pad', 'setup', `Pad top edge ${HIPGAP} cm below the hip joints along the leg line`); set('Hip pad', 'peak', `Hip joints move ≤${r1(pr.hipDrift)} cm; thigh-to-pad gap ${r1(pr.thigh[0])} to ${r1(pr.thigh[1])} cm`);
  set('Arms', 'setup', 'Crossed on the chest'); set('Arms', 'peak', 'Fixed to the chest through the rep');
  if (ONE) { set('Free leg', 'setup', `Left hip ${FREE}° behind the working leg, knee soft`); set('Free leg', 'peak', `Held through the rep (thigh ${r1(pr.free)} cm or more off the pad)`); }
  if (TW) { set('Trunk rotation', 'setup', '0° (square to the bench)'); set('Trunk rotation', 'peak', `About ${TW}° each way at the top (lumbar ${r1(TW * 0.15)}°, lower thoracic ${r1(TW * 0.45)}°, upper thoracic ${r1(TW * 0.4)}°)`); }
  ex.checks.measure = { name: 'hipFlexion', min: Math.floor(HMAX - 3), max: Math.ceil(HMAX + 3) };
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify({ params: hb.prop.params, armErr, hipDrift: r1(pr.hipDrift), thigh: pr.thigh.map(r1), body: pr.body, low: r1(pr.low), slide: rep.slide, free: r1(pr.free), freeGear: pr.freeGear && r1(pr.freeGear), fp: pr.freePart })}`);
  finish(ex, id, rep, [[pr.low >= 1, `body near the floor (${r1(pr.low)})`], [pr.body.d >= -1.5, `body into the bench ${JSON.stringify(pr.body)}`],
    [pr.thigh[0] >= -1.2 && pr.thigh[1] <= 1.5, `thighs off the pad ${pr.thigh.map(r1)}`], [pr.hipDrift <= 1, 'hips move'], [armErr < 1, `hands off target ${armErr}`], [!ONE || pr.free > -1.2, `free thigh into the pad ${r1(pr.free)}`], [!ONE || pr.freeGear > 1, `free foot on the bench ${r1(pr.freeGear)}`]]);
  return ex;
}
const hyperOneLeg = (meta) => hyper45x(meta, { oneLeg: true });
const hyperTwist = (meta) => hyper45x(meta, { twist: 30 });

/* ===================================================================================================================
   Incline reverse hyperextension: prone on the back pad of an adjustable bench set to an incline, head down toward the
   seat, hips just past the raised top end of the pad so the legs hang freely; hands hold the pad edges beside the
   head. Legs rise from hanging to in line with the trunk (hip extension), knees straightening. Bench as dumbbell.js bench().
   =================================================================================================================== */
function inclineReverseHyper(meta) {
  const id = meta.exercise.id, GB = require('./gear-benches'), DBH = require('./dumbbell'), CB = require('./core-b');
  const A = 25, BACK = 80, BENCH = DBH.bench({ x: 0, seat: 30, height: 45, width: 30, angle: A, back: BACK });
  const a = A * R.DEG, HG = BENCH.hinge, u = [-Math.cos(a), Math.sin(a), 0], nrm = [Math.sin(a), Math.cos(a), 0];
  const plane = { o: HG, n: nrm };
  const along = (p) => V.dot(V.sub(p, HG), u);
  const zero = () => ({ rot: 0, flex: 0, latFlex: 0 });
  let p = { root: { pos: [-40, 90, 0], rot: { pitch: -90 - A } }, ch: { spine_l5: { ...zero(), flex: -2 }, spine_t12: zero(), spine_t6: zero(), neck_c7: { rot: 0, flex: -14 }, head_c1: { rot: 0, flex: -14 },
    sc_r: { protract: 6, elevate: 0 }, sc_l: { protract: 6, elevate: 0 }, hip_r: { flex: 0, abd: 0, rot: 0 }, hip_l: { flex: 0, abd: 0, rot: 0 }, knee_r: { flex: 2 }, knee_l: { flex: 2 }, ankle_r: { dorsi: -30 }, ankle_l: { dorsi: -30 },
    shoulder_r: { plane: 60, elev: 60, axial: 0 }, shoulder_l: { plane: 60, elev: 60, axial: 0 }, elbow_r: { flex: 60 }, elbow_l: { flex: 60 }, wrist_r: { pron: 0, flex: 0, dev: 0 }, wrist_l: { pron: 0, flex: 0, dev: 0 } } };
  const front = (W) => Math.min(...['chest', 'pecs_r', 'pecs_l'].map((sh) => GB.shapePlane(W, sh, plane)));
  p = L.solvePose(p, ['root.pos.0', 'root.pos.1', 'root.rot.pitch'], [(W) => [(front(W) - 0.3) * 3, (GB.shapePlane(W, 'pelvis', plane) - 0.3) * 3, Math.min(0, GB.shapePlane(W, 'abdomen', plane) - 0.3) * 4, (along(W.hip_r.p) - (BACK + 11)) * 2]]).pose;
  let W = L.fk(p);
  // hands hold the pad edges beside the head (wrists just under the top surface, outside the pad)
  const S = W.shoulder_r.p, HT = V.add(V.add([S[0], S[1], 0], V.scale(u, -(along(S) - along(S) + 22))), [0, 0, 17.5]);
  const onPad = V.sub(HT, V.scale(nrm, V.dot(V.sub(HT, HG), nrm) + 3));
  const HAND = [r1(onPad[0]), r1(onPad[1]), 17.5];
  p = L.armToTarget(p, HAND, { wrist: { pron: -60, flex: 20, dev: 0 }, guess: [60, 70, 0] });
  p = CB.mirrorArm(p);
  const base = p; W = L.fk(base);
  const legsAt = (hip, knee, dorsi = -30) => { const q = clone(base); for (const sd of ['r', 'l']) { q.ch[`hip_${sd}`] = { flex: r1(hip), abd: 0, rot: 0 }; q.ch[`knee_${sd}`] = { flex: r1(knee) }; q.ch[`ankle_${sd}`] = { dorsi }; } return q; };
  // hanging: thighs about vertical (hip flexion = 90 + incline, the trunk pitches head-down), knees a little bent, toes clear of the floor
  let HB = 90 + A - 14, KB = 22;
  { let q = legsAt(HB, KB, -20); while (Math.min(H.bottomOf(L.fk(q), 'foot_r'), H.bottomOf(L.fk(q), 'shank_r')) < 3 && KB < 90) { KB += 2; q = legsAt(HB, KB, -20); } }
  const TOP = -8;
  const poses = { bottom: legsAt(HB, KB, -20), r1: legsAt(HB * 0.65, KB * 0.7, -24), r2: legsAt(HB * 0.3, KB * 0.35, -28), top: legsAt(TOP, 2, -32), topHold: legsAt(TOP - 1, 2, -32), d1: legsAt(HB * 0.3, KB * 0.35, -28), d2: legsAt(HB * 0.65, KB * 0.7, -24) };
  const keyframes = kf(meta, [['bottom', 'setup', 0], ['bottom', 'setup', 1], ['r1', 'raise', 0.35], ['r2', 'raise', 0.7], ['top', 'raise', 1], ['topHold', 'hold', 1], ['d1', 'lower', 0.35], ['d2', 'lower', 0.7], ['bottom', 'lower', 1], ['bottom', 'end']]);
  X.wrapPoses(poses);
  const ex = H.module_(meta, [], poses, keyframes); ex.props = [BENCH.prop];
  // leg clearance from the pad end: thigh / shank axis points past the tip must stay above the pad plane or off the end corner
  const TIP = BENCH.tip, BOT = V.sub(TIP, V.scale(nrm, 6));
  const legPad = (Wx) => { let best = 1e9; for (const id2 of ['thigh_r', 'thigh_l', 'shank_r', 'shank_l']) { const g = R.shapeWorld(Wx, rig.shapes.find((x) => x.id === id2)); for (let k = 1; k <= 10; k++) { const t = k / 10, pt = V.add(g.a, V.scale(V.sub(g.b, g.a), t)), rr = g.r[0] + (g.r[1] - g.r[0]) * t, al = along(pt), h = V.dot(V.sub(pt, HG), nrm);
    if (al <= BACK) best = Math.min(best, h - rr > -6 - rr && h < 0 ? h - rr : Math.max(h - rr, -6 - h - rr)); else best = Math.min(best, Math.hypot(al - BACK, Math.max(0, h, -6 - h)) - rr); } } return best; };
  let lp = 1e9, toe = 1e9, bodyPad = 1e9;
  const rep = H.loopReport(ex, { probe: (Wx) => { lp = Math.min(lp, legPad(Wx)); toe = Math.min(toe, H.bottomOf(Wx, 'foot_r')); } });
  const Wb = L.fk(poses.bottom), Wt = L.fk(poses.topHold);
  for (const sh of ['chest', 'pecs_r', 'abdomen', 'pelvis', 'ribcage']) bodyPad = Math.min(bodyPad, GB.shapePlane(Wb, sh, plane));
  const handErr = V.len(V.sub(Wb.wrist_r.p, HAND));
  const legDeg = (Wx) => { const dd = V.sub(Wx.ankle_r.p, Wx.hip_r.p); return Math.atan2(dd[1], -dd[0]) / R.DEG; };
  const set = H.setKin(ex);
  set('Hip extension', 'setup', `Hip flexed ${dg(HB)} (legs hanging off the top of the pad)`); set('Hip extension', 'peak', `Hip ${dg(poses.topHold.ch.hip_r.flex)}; legs ${dg(legDeg(Wt))} above horizontal, in line with the ${A}° trunk`);
  set('Knee', 'setup', `Bent ${dg(KB)}`); set('Knee', 'peak', 'Straight (2°)');
  set('Trunk', 'setup', `Chest and belly on the ${A}° pad, head down toward the seat, hands on the pad edges`); set('Trunk', 'peak', 'Unchanged');
  set('Bench', 'setup', `Back pad at ${A}°, top end ${r1(TIP[1])} cm high; hip joints ${r1(along(Wb.hip_r.p) - BACK)} cm past it`); set('Bench', 'peak', 'Unchanged');
  set('Tempo', 'setup', 'Legs hanging 0.6 s'); set('Tempo', 'peak', '1.2 s up, 0.6 s pause, 1.6 s down');
  const m = X.fitMeasure(ex, 'hipFlexion', 3);
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify(rep)} HB ${HB} KB ${KB} legPad ${r1(lp)} toe ${r1(toe)} bodyPad ${r1(bodyPad)} handErr ${r1(handErr)} pitch ${base.root.rot.pitch} m ${r1(m)}`);
  finish(ex, id, rep, [[lp > -0.8, `legs into the pad ${r1(lp)}`], [toe > 1, `toes on the floor ${r1(toe)}`], [bodyPad > -1.5, `body into the pad ${r1(bodyPad)}`], [handErr < 1.5, `hands off the pad ${r1(handErr)}`]]);
  return ex;
}

module.exports = { inclineReverseHyper, hyperOneLeg, hyperTwist, sideLyingAdduction, seatedLegRaise, wallOppositeRaise, sideLegSwings, spiderPlank, straightKickback, swimmerKicks, proneAltHipExt, supineSLR, kf, finish, MAT, dg, heelBridge, straightLegBridgeHold, elevatedSingleThrust };
