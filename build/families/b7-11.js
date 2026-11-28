// Batch 7 family b7-11: helpers shared by the b7-11 authors (barbell deadlift variants, lying barbell presses, a bar-gripping
// push-up, and the self-check gate). Builds on barbell.js (armsOnBar, sweep, placement), b5-bbhinge.js (barArms: both arms on
// a bar with branch continuity), b3-back.js (balanced standing hinge), lunge.js (stance family), hips.js (module plumbing),
// b4-hinges.js (box props as oriented boxes) and b6-14.js (check measure as verify computes it) without changing them.
//  - deadlift(meta, cfg): a floor (or block) pull with any stance (toe-out, half-width), grip width and hand set-up
//    (overhand, or mixed: right hand over, left hand under). The bar hangs from straight arms just clear of the legs over
//    the bar's whole inner length (so a wide sumo / frog stance keeps the shins behind the bar), the root is balanced over
//    mid-foot, and the start is the pelvis pitch that sets the plates on the floor or on blocks. Arms inside the knees are
//    checked against the legs.
//  - fail(id, list): one gate for the author self-checks.
const L = require('../lib');
const { V, r1, clone, rig } = L;
const { makeFamily } = require('./lunge');
const B = require('./b3-back');
const BB = require('./barbell');
const EQ = require('./equip');
const H = require('./hips');
const X = require('./b5-bbhinge');
const H4 = require('./b4-hinges');
const M = require('./b6-14');
const P5 = require('./b5-bbpress');

function fail(id, list) {
  const bad = list.filter(([ok]) => !ok).map(([, msg]) => msg);
  for (const m of bad) console.error(`FAIL ${id}: ${m}`);
  if (bad.length) process.exitCode = 1;
  return bad;
}
const d = (v) => `≈${Math.round(v)}°`;

// bar shaft clearance at (x, y) between z = -zr and zr from the legs and the front of the hips (a wide grip puts the bar at
// the hip crease at lockout)
const FRONT = rig.shapes.filter((sh) => /^(thigh|quad|shank|calf|foot)_|^(pelvis|abdomen)$/.test(sh.id));
function frontClear(W, x, y, zr) { let best = 1e9; for (let k = -10; k <= 10; k++) { const pt = [x, y, (k / 10) * zr]; for (const sh of FRONT) best = Math.min(best, B.shapeDist(W, sh, pt) - EQ.BAR.shaftR); } return best; }
const ARM_SHAPES = ['upperarm', 'biceps', 'forearm'].flatMap((s) => [`${s}_r`, `${s}_l`]);
const LEG_SHAPES = ['thigh', 'quad', 'shank', 'calf'].flatMap((s) => [`${s}_r`, `${s}_l`]);

/* ---------------- deadlift variants ---------------- */
// cfg: { half (ankle centre |z|), toe (deg out), gw (cm between the handle centres), kneeB (start knee angle), kneeTop,
//   grip: 'over' | 'mixed', plateD, blockH (plates start on blocks this high; 0 = floor), clear (bar off the legs, cm),
//   zr (half length of bar checked against the legs), kneeOut (true: knee pole along the toes, or an angle in deg), spine { l5, t12, t6 } and sc { protract, elevate } at the start,
//   name, rows(set, info) extra kinematics rows }
function deadlift(meta, cfg) {
  const id = meta.exercise.id, GW = cfg.gw, KG = cfg.kg ?? 40, MIDFOOT = 5, plateD = cfg.plateD ?? 45, blockH = cfg.blockH ?? 0;
  const F = makeFamily({ toe: cfg.toe ?? 8, half: cfg.half ?? 13 });
  // knees out over the toes (wide or turned-out stances): the leg contacts' knee pole follows the foot direction
  if (cfg.kneeOut) { const t = (cfg.kneeOut === true ? (cfg.toe ?? 8) : cfg.kneeOut) * Math.PI / 180; for (const c of F.contacts) { const s = c.id.endsWith('_r') ? 1 : -1; c.pole = [+Math.cos(t).toFixed(4), 0, +(s * Math.sin(t)).toFixed(4)]; } }
  const feet = { r: { c: 'flat', x: 0 }, l: { c: 'flat', x: 0 } };
  const PO = { palm: [-1, 0, 0], thumb: [0, 0, -1] }, PU = { palm: [1, 0, 0], thumb: [0, 0, 1] };
  const GUESS_O = [[60, 20, 30, 5, 150], [80, 40, 0, 5, 100], [40, 10, 20, 5, 160], [0, 10, 0, 5, 90]];
  const GUESS_U = [[0, 10, 0, 5, -90], [30, 15, -30, 5, -60], [0, 10, 0, 5, 90], [60, 20, 30, 5, -150], [20, 10, 60, 5, 0]];
  const zr = cfg.zr ?? GW / 2 - 4, clear = cfg.clear ?? 0.8;
  const stO = {}, stU = {};
  // bar centre: straight arms reach it, the shaft clears the legs between -zr and zr
  const place = (p) => {
    const W0 = L.fk(p, F.contacts), S = W0.shoulder_r.p, Rg = BB.reachG(p) - 0.4, z = GW / 2;
    const at = (y) => { let a = Math.min(BB.legX(W0, y), W0.ankle_r.p[0]) - 10, b = a + 70; for (let i = 0; i < 36; i++) { const m = (a + b) / 2; if (frontClear(W0, m, y, zr) > clear) b = m; else a = m; } return b; };
    let ya = -10, yb = S[1];
    for (let i = 0; i < 36; i++) { const y = (ya + yb) / 2; if (V.len(V.sub([at(y), y, z], S)) > Rg) ya = y; else yb = y; }
    return [at(yb), yb, 0];
  };
  const straight = [(W, qq) => [(qq.ch.elbow_r.flex - 4) * 0.3]];
  const arms = (p) => {
    const c = place(p);
    const q = X.barArms(p, c, GW, { ...PO, dirW: 1.5, guesses: GUESS_O, extra: straight }, stO);
    if (cfg.grip === 'mixed') {
      const u = X.barArms(p, c, GW, { ...PU, dirW: 1.5, guesses: GUESS_U, extra: straight }, stU);
      for (const j of ['shoulder_l', 'elbow_l', 'wrist_l']) q.ch[j] = clone(u.ch[j]);
    }
    return q;
  };
  const sp = Object.assign({ l5: -3, t12: 1, t6: 4 }, cfg.spine || {}), sc = Object.assign({ protract: 10, elevate: -8 }, cfg.sc || {});
  const hinge = (pitch, knee, g) => B.hinge(F, { pitch: r1(pitch), knee: r1(knee), feet, spine: { l5: r1(sp.l5 * g), t12: r1(sp.t12 * g), t6: r1(sp.t6 * g) }, sc: { protract: r1(sc.protract * g), elevate: r1(-2 + sc.elevate * g) }, kg: KG, midfoot: MIDFOOT, arms });
  const KNEE_TOP = cfg.kneeTop ?? 4, KNEE_B = cfg.kneeB, FLOOR = blockH + 0.05, bopt = { grip: BB.GRIP, plateD };
  let pa = -5, pb = -80;
  for (let i = 0; i < 22; i++) { const pm = (pa + pb) / 2, r = hinge(pm, KNEE_B, 1); if (EQ.barMinY(r.W, bopt) > FLOOR) pa = pm; else pb = pm; }
  const PITCH_B = r1((pa + pb) / 2);
  const at = (f) => { const gk = 1 - Math.pow(1 - f, cfg.kneeExp ?? 1.7), gp = Math.pow(f, cfg.hipExp ?? 1.5); return hinge(PITCH_B * (1 - gp), KNEE_B + (KNEE_TOP - KNEE_B) * gk, 1 - f).pose; };
  const FS = cfg.fs || [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.62, 0.75, 0.88, 1], N = FS.length - 1;
  const poses = {};
  FS.forEach((f, i) => { poses[`p${i}`] = at(f); });
  const ph = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, [p.start, p.end]])), D = meta.timeline.duration;
  const keyframes = [{ t: 0, pose: 'p0' }, ...X.eased('p', FS, ph.pull[0], ph.pull[1]), { t: ph.lockout[1], pose: `p${N}` }, ...X.eased('p', FS, ph.lower[0], ph.lower[1], true), { t: D, pose: 'p0' }];
  const ex = H.module_(meta, F.contacts, poses, keyframes);
  ex.props = [];
  const bp = BB.barbellProp({ plateD });
  if (blockH > 0) for (const s of [1, -1]) ex.props.push({ id: `block_${s > 0 ? 'r' : 'l'}`, kind: 'box', center: [0, 0, 0], size: [36, blockH, 24] });
  ex.props.push(bp);
  const Wb = F.fk(poses.p0), Wt = F.fk(poses[`p${N}`]), bb = EQ.barAt(Wb, BB.GRIP), bt = EQ.barAt(Wt, BB.GRIP);
  if (blockH > 0) { ex.props[0].center = [r1(bb.c[0]), 0, r1(EQ.BAR.plateX)]; ex.props[1].center = [r1(bb.c[0]), 0, r1(-EQ.BAR.plateX)]; }
  let armLeg = { d: 1e9 };
  const sw = BB.sweep(ex, { fixed: ['ankle_r', 'ankle_l', 'toe_r', 'toe_l'], probe: (W, pz, t, o) => {
    const b = EQ.barAt(W, BB.GRIP).c; o.barX = [Math.min(o.barX ? o.barX[0] : 1e9, b[0]), Math.max(o.barX ? o.barX[1] : -1e9, b[0])];
    if (cfg.armsInside) { const c = P5.shapesClear(W, ARM_SHAPES, LEG_SHAPES); if (c.d < armLeg.d) armLeg = { d: r1(c.d), a: c.a, b: c.b, t: +t.toFixed(2) }; }
  } });
  // plates vs blocks: the plates sit on the blocks at the start (lowest plate point = block top)
  const plateLow = EQ.barMinY(Wb, bopt);
  const pB = poses.p0, set = H.setKin(ex);
  set('Knee flexion', 'setup', `${d(B.kneeOf(Wb, 'r'))} with the plates ${blockH ? 'on the blocks' : 'on the floor'}`); set('Knee flexion', 'peak', `${d(B.kneeOf(Wt, 'r'))} at lockout`);
  set('Hip flexion', 'setup', `${d(pB.ch.hip_r.flex)} (joint channel); hips ${r1(Wb.hip_r.p[1])} cm high, knees ${r1(Wb.knee_r.p[1])} cm, shoulders ${r1(Wb.shoulder_r.p[1])} cm`); set('Hip flexion', 'peak', `${d(poses[`p${N}`].ch.hip_r.flex)} at lockout`);
  set('Trunk inclination', 'setup', `${d(B.trunkLean(Wb))} from vertical, back flat`); set('Trunk inclination', 'peak', `${d(B.trunkLean(Wt))} at lockout`);
  set('Bar path', 'setup', `Bar ${r1(bb.c[0] - MIDFOOT)} cm from mid-foot, shoulders ${r1(Wb.shoulder_r.p[0] - bb.c[0])} cm in front of the bar; grip ${GW} cm (handle centres)`);
  set('Bar path', 'peak', `Bar stays within ${r1(sw.barX[1] - sw.barX[0])} cm fore-aft, at least ${clear} cm off the legs; lockout height ${r1(bt.c[1])} cm`);
  set('Tempo', 'setup', `Set up ${ph.setup[1]} s`); set('Tempo', 'peak', `${r1(ph.pull[1] - ph.pull[0])} s up, ${r1(ph.lockout[1] - ph.lockout[0])} s lockout, ${r1(ph.lower[1] - ph.lower[0])} s down, ${r1(D - ph.lower[1])} s reset`);
  const info = { Wb, Wt, bb, bt, sw, GW, pB, F, armLeg };
  if (cfg.rows) cfg.rows(set, info);
  const pk = M.fitMeasure(ex, 'kneeFlexion');
  sw.barX = sw.barX.map(r1);
  const err = Math.max(stO.err || 0, stU.err || 0);
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  bottom pitch ${PITCH_B}, knee ${KNEE_B}, hip ${pB.ch.hip_r.flex}, plates low ${r1(plateLow)} (target ${blockH}), bar ${bb.c.map(r1)} -> ${bt.c.map(r1)} knee peak ${r1(pk)}\n  sweep ${JSON.stringify(sw)} gripErr ${err.toFixed(2)}${cfg.armsInside ? ` armLeg ${JSON.stringify(armLeg)}` : ''}`);
  fail(id, [[sw.widthRange <= 1.0 && err <= 0.5, `hands off the bar (width range ${sw.widthRange}, err ${err.toFixed(2)})`], [sw.barFloor >= -0.15, `plates through the floor ${sw.barFloor}`], [sw.barBody >= 0, `bar through the body ${JSON.stringify(sw.barBodyAt)}`],
    [sw.slide <= 0.05 && sw.drift <= 0.05, 'planted feet move'], [pB.ch.hip_r.flex <= 139, 'hip flexion at the rig limit'], [Math.abs(plateLow - blockH) < 0.6, `plates not resting at the start (${r1(plateLow)})`],
    [!cfg.armsInside || armLeg.d > -1.0, `arms through the legs ${JSON.stringify(armLeg)}`]]);
  return { ex, info };
}


/* ---------------- lying barbell presses (b5-bbpress lyingPress) ---------------- */
// P: a lyingPress result. opt: { GW, label, props(P) -> extra props (default: bench-press stands), planted, rows(set, info) }
const C3 = require('./b3-chest');
function benchFinish(meta, P, opt) {
  const id = meta.exercise.id, { poses, keyframes, contacts, B: Bn, W0, S, cb, ct, T } = P, GW = opt.GW;
  const ex = H.module_(meta, contacts, poses, keyframes);
  ex.props = [Bn.prop, BB.barbellProp(), ...(opt.props ? opt.props(P) : [P5.stands(W0, ct).prop])];
  const sw = BB.sweep(ex, { planted: opt.planted ?? contacts.map((c) => c.id), probe: (W, pz, t, o) => { o.flareMax = Math.max(o.flareMax || 0, +C3.elbowFlare(W).toFixed(1)); } });
  const Wt = L.fk(poses.top, contacts), Wb = L.fk(poses.bottom, contacts), set = H.setKin(ex);
  set('Grip width', 'setup', `${GW} cm between the handle centres (shoulder joints ${r1(2 * S[2])} cm apart)`); set('Grip width', 'peak', `Constant (${sw.width[0]}-${sw.width[1]} cm over the loop)`);
  set('Elbow flexion', 'setup', `${d(BB.elbowOf(Wt, 'r'))} at the top (arms straight, not locked)`); set('Elbow flexion', 'peak', `${d(BB.elbowOf(Wb, 'r'))} at the bottom; elbows ${d(C3.elbowFlare(Wb))} from the trunk`);
  set('Bar path', 'setup', `Top: over the shoulder joints, ${r1(ct[1] - Bn.top)} cm above the bench`); set('Bar path', 'peak', `Bottom: ${r1(cb[0] - S[0])} cm toward the feet from the shoulder joints, ${r1(sw.barBody)} cm off the chest at the closest; ${r1(ct[1] - cb[1])} cm of travel`);
  set('Tempo', 'setup', `Top ${T.h} s`); set('Tempo', 'peak', `${r1(T.b - T.h)} s down, ${r1(T.p - T.b)} s at the bottom, ${r1(T.r - T.p)} s up, ${r1(T.D - T.r)} s at the top`);
  const info = { Wt, Wb, sw, ex, P };
  if (opt.rows) opt.rows(set, info);
  const pk = M.fitMeasure(ex, 'trunkFlexion');
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  bar bottom ${cb} top ${ct} elbow ${BB.elbowOf(Wt, 'r').toFixed(0)}/${BB.elbowOf(Wb, 'r').toFixed(0)} flare ${C3.elbowFlare(Wb).toFixed(0)} trunk ${pk.toFixed(1)}\n  sweep ${JSON.stringify(sw)} gripErr ${P.gripWorst().toFixed(2)}`);
  fail(id, [[sw.widthRange <= 1.0 && P.gripWorst() <= 0.5, `hands off the bar ${sw.widthRange}/${P.gripWorst().toFixed(2)}`], [sw.barFloor >= 0 && sw.barBody >= (opt.minBody ?? 0), `bar through the body or floor ${JSON.stringify(sw.barBodyAt)} ${sw.barBody}`], [sw.slide <= 0.05, 'planted feet slide'], [sw.floor > -0.5, `body below the floor ${sw.floor}`]]);
  return info;
}

module.exports = { fail, d, deadlift, ARM_SHAPES, LEG_SHAPES, benchFinish };
