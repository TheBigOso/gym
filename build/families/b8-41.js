// Batch 8 package b8-41: helpers shared by the b8-41 authors. Built on barbell.js, b3-back.js, b5-bbhinge.js and the b7-11
// deadlift pattern without changing them.
//  - hangWide(p, contacts, { gw, zr, clear, state }): both hands on a bar hanging from straight arms, the bar placed so its
//    shaft clears the legs and the front of the hips over z in [-zr, zr] (a wide stance puts the shins inside that span; the
//    b5-bbhinge hangBar placement only checks the span between the hands).
const L = require('../lib');
const { V, r1, rig } = L;
const B = require('./b3-back');
const BB = require('./barbell');
const EQ = require('./equip');
const X = require('./b5-bbhinge');

const FRONT = rig.shapes.filter((sh) => /^(thigh|quad|shank|calf|foot)_|^(pelvis|abdomen)$/.test(sh.id));
function frontClear(W, x, y, zr) { let best = 1e9; for (let k = -12; k <= 12; k++) { const pt = [x, y, (k / 12) * zr]; for (const sh of FRONT) best = Math.min(best, B.shapeDist(W, sh, pt) - EQ.BAR.shaftR); } return best; }
function placeWide(p, contacts, gw, zr, clear) {
  const W0 = L.fk(p, contacts), S = W0.shoulder_r.p, Rg = BB.reachG(p) - 0.4, z = gw / 2;
  const at = (y) => { let a = Math.min(BB.legX(W0, y), W0.ankle_r.p[0]) - 10, b = a + 80; for (let i = 0; i < 36; i++) { const m = (a + b) / 2; if (frontClear(W0, m, y, zr) > clear) b = m; else a = m; } return b; };
  let ya = -10, yb = S[1];
  for (let i = 0; i < 36; i++) { const y = (ya + yb) / 2; if (V.len(V.sub([at(y), y, z], S)) > Rg) ya = y; else yb = y; }
  return [at(yb), yb, 0];
}
function hangWide(p, contacts, { gw, zr, clear = 1.0, state = {}, palm = [-1, 0, 0], thumb = [0, 0, -1] }) {
  const c = placeWide(p, contacts, gw, zr, clear);
  const q = X.barArms(p, c, gw, { palm, thumb, dirW: 1.5, guesses: [[60, 20, 30, 5, 150], [80, 40, 0, 5, 100], [40, 10, 20, 5, 160], [0, 10, 0, 5, 90]], extra: [(W, qq) => [(qq.ch.elbow_r.flex - 4) * 0.3]] }, state);
  q.__bar = c;
  return q;
}


/* ---------------- deadlift variants (b7-11.js deadlift with a platform and a pause) ---------------- */
// As b7-11.js deadlift(cfg), plus cfg.platform { h, x0, x1, w } (the lifter stands on a solid platform h cm high that fits
// between the plates, which start on the floor: a deficit pull; the body is checked against the platform) and
// cfg.pauseIdx (index into cfg.fs: the pull stops at that key for the meta's 'pause' phase, then finishes in 'finish').
const { makeFamily } = require('./lunge');
const H = require('./hips');
const H4 = require('./b4-hinges');
const M6 = require('./b6-14');
const P5 = require('./b5-bbpress');
const { fail, ARM_SHAPES, LEG_SHAPES } = require('./b7-11');
const { clone } = L;
const d = (v) => `≈${Math.round(v)}°`;
const M = M6;
function deadlift8(meta, cfg) {
  const id = meta.exercise.id, GW = cfg.gw, KG = cfg.kg ?? 40, MIDFOOT = 5, plateD = cfg.plateD ?? 45, blockH = cfg.blockH ?? 0;
  const F = makeFamily({ toe: cfg.toe ?? 8, half: cfg.half ?? 13 });
  // knees out over the toes (wide or turned-out stances): the leg contacts' knee pole follows the foot direction
  if (cfg.kneeOut) { const t = (cfg.kneeOut === true ? (cfg.toe ?? 8) : cfg.kneeOut) * Math.PI / 180; for (const c of F.contacts) { const s = c.id.endsWith('_r') ? 1 : -1; c.pole = [+Math.cos(t).toFixed(4), 0, +(s * Math.sin(t)).toFixed(4)]; } }
  const PL = cfg.platform || null, lift = PL ? PL.h : 0;
  const feet = { r: { c: 'flat', x: 0, lift }, l: { c: 'flat', x: 0, lift } };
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
  let keyframes;
  if (cfg.pauseIdx != null) {
    // pull to FS[pauseIdx] (bar just below the knees), hold, finish the pull; FS is split at the pause key
    const k = cfg.pauseIdx, A = FS.slice(0, k + 1), Bf = FS.slice(k);
    const ea = (fs, t0, t1, off) => X.eased('p', fs, t0, t1).map((x) => ({ t: x.t, pose: `p${+x.pose.slice(1) + off}` }));
    keyframes = [{ t: 0, pose: 'p0' }, ...ea(A.map((f) => f / A[k]), ph.pull[0], ph.pull[1], 0), { t: ph.pause[1], pose: `p${k}` }, ...ea(Bf.map((f) => (f - Bf[0]) / (1 - Bf[0])), ph.finish[0], ph.finish[1], k), { t: ph.lockout[1], pose: `p${N}` }, ...X.eased('p', FS, ph.lower[0], ph.lower[1], true), { t: D, pose: 'p0' }];
    const seen = new Set(); keyframes = keyframes.filter((x) => { const key = x.t.toFixed(3); if (seen.has(key)) return false; seen.add(key); return true; });
  } else keyframes = [{ t: 0, pose: 'p0' }, ...X.eased('p', FS, ph.pull[0], ph.pull[1]), { t: ph.lockout[1], pose: `p${N}` }, ...X.eased('p', FS, ph.lower[0], ph.lower[1], true), { t: D, pose: 'p0' }];
  const ex = H.module_(meta, F.contacts, poses, keyframes);
  ex.props = [];
  const bp = BB.barbellProp({ plateD });
  if (blockH > 0) for (const s of [1, -1]) ex.props.push({ id: `block_${s > 0 ? 'r' : 'l'}`, kind: 'box', center: [0, 0, 0], size: [36, blockH, 24] });
  if (PL) ex.props.push({ id: 'platform', kind: 'box', center: [r1((PL.x0 + PL.x1) / 2), 0, 0], size: [PL.x1 - PL.x0, PL.h, PL.w] });
  ex.props.push(bp);
  const boxes = PL ? [H4.boxOB(ex.props.find((p) => p.id === 'platform'), 'platform')] : [];
  const Wb = F.fk(poses.p0), Wt = F.fk(poses[`p${N}`]), bb = EQ.barAt(Wb, BB.GRIP), bt = EQ.barAt(Wt, BB.GRIP);
  if (blockH > 0) { ex.props[0].center = [r1(bb.c[0]), 0, r1(EQ.BAR.plateX)]; ex.props[1].center = [r1(bb.c[0]), 0, r1(-EQ.BAR.plateX)]; }
  let armLeg = { d: 1e9 };
  const sw = BB.sweep(ex, { fixed: ['ankle_r', 'ankle_l', 'toe_r', 'toe_l'], probe: (W, pz, t, o) => {
    const b = EQ.barAt(W, BB.GRIP).c; o.barX = [Math.min(o.barX ? o.barX[0] : 1e9, b[0]), Math.max(o.barX ? o.barX[1] : -1e9, b[0])];
    if (cfg.armsInside) { const c = P5.shapesClear(W, ARM_SHAPES, LEG_SHAPES); if (c.d < armLeg.d) armLeg = { d: r1(c.d), a: c.a, b: c.b, t: +t.toFixed(2) }; }
    if (boxes.length) { const bc = B.bodyBoxClear(W, boxes, ['foot_r', 'foot_l']); o.bodyBox = Math.min(o.bodyBox ?? 1e9, r1(bc.d)); }
  } });
  // plates vs blocks: the plates sit on the blocks at the start (lowest plate point = block top)
  const plateLow = EQ.barMinY(Wb, bopt);
  const pB = poses.p0, set = H.setKin(ex);
  set('Knee flexion', 'setup', `${d(B.kneeOf(Wb, 'r'))} with the plates ${blockH ? 'on the blocks' : 'on the floor'}`); set('Knee flexion', 'peak', `${d(B.kneeOf(Wt, 'r'))} at lockout`);
  set('Hip flexion', 'setup', `${d(pB.ch.hip_r.flex)} (joint channel); hips ${r1(Wb.hip_r.p[1])} cm high, knees ${r1(Wb.knee_r.p[1])} cm, shoulders ${r1(Wb.shoulder_r.p[1])} cm`); set('Hip flexion', 'peak', `${d(poses[`p${N}`].ch.hip_r.flex)} at lockout`);
  set('Trunk inclination', 'setup', `${d(B.trunkLean(Wb))} from vertical, back flat`); set('Trunk inclination', 'peak', `${d(B.trunkLean(Wt))} at lockout`);
  set('Bar path', 'setup', `Bar ${r1(bb.c[0] - MIDFOOT)} cm from mid-foot, shoulders ${r1(Wb.shoulder_r.p[0] - bb.c[0])} cm in front of the bar; grip ${GW} cm (handle centres)`);
  set('Bar path', 'peak', `Bar stays within ${r1(sw.barX[1] - sw.barX[0])} cm fore-aft, at least ${clear} cm off the legs; lockout height ${r1(bt.c[1])} cm`);
  set('Tempo', 'setup', `Set up ${ph.setup[1]} s`); set('Tempo', 'peak', `${ph.pause ? `${r1(ph.pull[1] - ph.pull[0])} s to below the knees, ${r1(ph.pause[1] - ph.pause[0])} s pause, ${r1(ph.finish[1] - ph.finish[0])} s` : r1(ph.pull[1] - ph.pull[0])} s up, ${r1(ph.lockout[1] - ph.lockout[0])} s lockout, ${r1(ph.lower[1] - ph.lower[0])} s down, ${r1(D - ph.lower[1])} s reset`);
  const info = { Wb, Wt, bb, bt, sw, GW, pB, F, armLeg, poses };
  if (cfg.rows) cfg.rows(set, info);
  const pk = M.fitMeasure(ex, 'kneeFlexion');
  sw.barX = sw.barX.map(r1);
  const err = Math.max(stO.err || 0, stU.err || 0);
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  bottom pitch ${PITCH_B}, knee ${KNEE_B}, hip ${pB.ch.hip_r.flex}, plates low ${r1(plateLow)} (target ${blockH}), bar ${bb.c.map(r1)} -> ${bt.c.map(r1)} knee peak ${r1(pk)}\n  sweep ${JSON.stringify(sw)} gripErr ${err.toFixed(2)}${cfg.armsInside ? ` armLeg ${JSON.stringify(armLeg)}` : ''}`);
  fail(id, [[sw.widthRange <= 1.0 && err <= 0.5, `hands off the bar (width range ${sw.widthRange}, err ${err.toFixed(2)})`], [sw.barFloor >= -0.15, `plates through the floor ${sw.barFloor}`], [sw.barBody >= 0, `bar through the body ${JSON.stringify(sw.barBodyAt)}`],
    [sw.slide <= 0.05 && sw.drift <= 0.05, 'planted feet move'], [pB.ch.hip_r.flex <= 139, 'hip flexion at the rig limit'], [Math.abs(plateLow - blockH) < 0.6, `plates not resting at the start (${r1(plateLow)})`],
    [!cfg.armsInside || armLeg.d > -1.0, `arms through the legs ${JSON.stringify(armLeg)}`], [!PL || sw.bodyBox > -0.5, `body through the platform ${sw.bodyBox}`]]);
  return { ex, info };
}



/* ---------------- barbell curl with a key list (b6-02.js buildCurlW with FS as an option) ---------------- */
const W6 = require('./b6-02');
const A5 = require('./b5-bbarms');
const C3 = require('./b3-curls');
const K4 = require('./b4-curls2');
const ph8 = (meta, id) => meta.timeline.phases.find((p) => p.id === id);
function buildCurlW8(meta, { FS: FSo = null, base, contacts, E, a1, gw, plateD = A5.PLATE_D, under = true, drift = [0, 0, 0], down, fwd, props = [], name, tempo, rows, checks = () => [], fixed = [], skip = A5.SKIP, a0 = null, clear = 0.8 }) {
  const FS = FSo || [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 1];
  const c = W6.curlPosesW(base, contacts, { E, a1, FS, gw, plateD, under, drift, down, fwd, skip, a0, clear });
  const poses = {}, names = [];
  c.poses.forEach((p, i) => { poses[`c${i}`] = p; names.push(`c${i}`); });
  const top = names[names.length - 1];
  poses.squeeze = clone(poses[top]); for (const s of ['r', 'l']) poses.squeeze.ch[`wrist_${s}`].flex = r1(poses.squeeze.ch[`wrist_${s}`].flex + (under ? 3 : 0));
  const keyframes = K4.keys(names, FS, { t0: ph8(meta, 'lift').start, t1: ph8(meta, 'lift').end, t2: ph8(meta, 'top').end, t3: ph8(meta, 'lower').end, D: meta.timeline.duration, squeeze: 'squeeze' });
  const ex = H.module_(meta, contacts, poses, keyframes);
  ex.props = [...props, BB.barbellProp({ plateD })];
  const sw = BB.sweep(ex, { skip, fixed });
  const Wb = L.fk(poses.c0, contacts), Wt = L.fk(poses.squeeze, contacts), bb = EQ.barAt(Wb, BB.GRIP);
  C3.fillCurlKin(ex, Wb, Wt, poses.c0, poses.squeeze, 'r', tempo);
  if (rows) rows(H.setKin(ex), { Wb, Wt, sw, c, poses });
  const info = { a0: c.a0, gripErr: +c.gripErr.toFixed(2), elbow: [r1(C3.elbowFlex(Wb, 'r')), r1(C3.elbowFlex(Wt, 'r'))], bar0: bb.c.map(r1), barTop: EQ.barAt(Wt, BB.GRIP).c.map(r1), elbowPos: [Wb.elbow_r.p.map(r1), Wt.elbow_r.p.map(r1)] };
  A5.report(name, L.write(ex), sw, info, A5.failures(sw, [[c.gripErr < 0.5, `hands off the bar (${c.gripErr.toFixed(2)} cm)`], ...checks(sw, { Wb, Wt, poses })]));
  return { ex, sw, c, poses };
}


/* ---------------- Bradford press (bar over the head, front rack <-> behind the neck) ---------------- */
// bradford(meta, { seated, GW, name }): seated on the end of a flat bench (b4-shoulders2.js benchEnd) or standing
// (b3-curls.js standing). The bar centre travels in the sagittal plane from the front of the shoulders (clear of the face
// and neck) up over the head and down behind the neck onto the upper traps, then back, never locking the elbows. The path
// is a half-ellipse whose height is the lowest that keeps the bar shaft HEADCLR cm off the head shapes; both hands are
// solved onto the bar (b5-bbpress.js armKey, overhand, palms forward) with continuity and keys refined where the grip width
// could drift. Phases: setup (front), back (front -> back), pauseB, front (back -> front), pauseF.
function bradford(meta, cfg) {
  const id = meta.exercise.id, GW = cfg.GW ?? 64, HEADCLR = cfg.headClr ?? 5, LOWCLR = cfg.lowClr ?? 2.5;
  let base, contacts, props = [];
  if (cfg.seated) { const S2 = require('./b4-shoulders2'); const seat = S2.benchEnd({ footAhead: -4 }); base = clone(seat.pose); contacts = seat.contacts; props = [seat.bench.prop]; }
  else { const st = C3.standing({}, { stance: 12, toeOut: 8 }); base = clone(st.base); contacts = st.contacts; base.root.pos[1] = r1(base.root.pos[1] - 1.0); }
  base.ch.sc_r = { protract: 4, elevate: 12 }; base.ch.sc_l = clone(base.ch.sc_r);
  const W0 = L.fk(base, contacts), S = W0.shoulder_r.p;
  const ARMS = /^(hand|thumb|forearm|upperarm|biceps|triceps|deltoid|elbow)_/;
  const HEADS = P5.HEAD;
  const zr = GW / 2 - 6;
  const clrAll = (c) => EQ.segmentClear(W0, [c[0], c[1], -zr], [c[0], c[1], zr], EQ.BAR.shaftR, { skip: ARMS }).d;
  const clrHead = (c) => { let m = 1e9; for (let k = -10; k <= 10; k++) { const p = [c[0], c[1], (k / 10) * zr]; for (const h of HEADS) m = Math.min(m, EQ.pointShape(W0, p, h) - EQ.BAR.shaftR); } return m; };
  const yLow = S[1] + (cfg.lowDY ?? 4);
  // body / head profile in front and behind: the nearest bar x (from the shoulder joint outward) that clears the trunk
  // and neck by LOWCLR and the head by HEADCLR at height y; the path hugs these profiles up the front, crosses over the
  // head on an arc, and hugs the back profile down to the traps
  const prof = (dir, y) => { let x = S[0]; const ok = (xx) => clrAll([xx, y, 0]) >= LOWCLR && clrHead([xx, y, 0]) >= (cfg.faceClr ?? 3); for (let i = 0; i < 120 && !ok(x); i++) x += dir * 0.5; return x; };
  const ys = []; for (let y = yLow; y <= yLow + 70; y += 2) ys.push(y);
  const PF = ys.map((y) => prof(1, y)), PB = ys.map((y) => prof(-1, y));
  // smooth each profile (running max outward over 3 samples) so the path has no kinks
  const sm = (P, dir) => P.map((_, i) => { const w = P.slice(Math.max(0, i - 1), i + 2); return dir > 0 ? Math.max(...w) : Math.min(...w); });
  const PFs = sm(PF, 1), PBs = sm(PB, -1);
  const pAt = (P, y) => { const u = Math.max(0, Math.min(ys.length - 1, (y - yLow) / 2)), i0 = Math.floor(u), i1 = Math.min(ys.length - 1, i0 + 1); return P[i0] + (P[i1] - P[i0]) * (u - i0); };
  // over the head: a half-ellipse from the front profile at the junction height YJ to the back profile at YJ (vertical
  // tangents at both ends, so it joins the near-vertical profiles smoothly); its top is the lowest that clears the head
  const YJ = yLow + (cfg.junction ?? 16), xFj = pAt(PFs, YJ), xBj = pAt(PBs, YJ), xcj = (xFj + xBj) / 2, axj = (xFj - xBj) / 2;
  const ell = (u, yTop) => [xcj + axj * Math.cos(Math.PI * u), YJ + (yTop - YJ) * Math.sin(Math.PI * u), 0];
  const arcOK = (yTop) => { for (let i = 1; i < 30; i++) if (clrHead(ell(i / 30, yTop)) < Math.min(HEADCLR, cfg.faceClr ?? 3) - 0.05) return false; return true; };
  let ya = YJ + 5, yb = YJ + 70; for (let i = 0; i < 30; i++) { const m = (ya + yb) / 2; if (arcOK(m)) yb = m; else ya = m; }
  const yTop = r1(yb), lenP = YJ - yLow, lenA = Math.PI * Math.sqrt((axj * axj + (yTop - YJ) ** 2) / 2), F1 = 0.5 * lenP / (lenP + lenA / 2), F2 = 1 - F1;
  const at = (f) => {
    if (f <= F1) { const y = yLow + lenP * (f / F1); return [r1(pAt(PFs, y)), r1(y), 0]; }
    if (f >= F2) { const y = yLow + lenP * ((1 - f) / (1 - F2)); return [r1(pAt(PBs, y)), r1(y), 0]; }
    return ell((f - F1) / (F2 - F1), yTop).map(r1);
  };
  const xF = r1(PFs[0]), xB = r1(PBs[0]);
  const PALM = V.norm([1, cfg.palmUp ?? 0.4, 0]), THUMB = [0, 0, -1];
  const SEEDS = []; for (const pr of [60, 90, 120, 150]) for (const [pl, el, ax, fl] of [[20, 55, -40, 125], [40, 65, -60, 120], [10, 70, -20, 130], [30, 50, -80, 120], [60, 60, -30, 115]]) SEEDS.push([pl, el, ax, fl, pr]);
  let worst = 0;
  // elbow target: below and a little outside the hand, at upper-arm length from the shoulder
  const UAL = V.len(L.rig.byId.elbow_r.offset);
  const elbowT = (g) => V.add(S, V.scale(V.norm(V.sub([g[0] - 2, g[1] - (cfg.elbowDrop ?? 22), g[2] + 4], S)), UAL));
  const wrapElev = (q) => { for (const sd of ['r', 'l']) { const sh = q.ch[`shoulder_${sd}`]; if (sh) sh.elev = r1(sh.elev - 360 * Math.round((sh.elev - 100) / 360)); } return q; };
  const solve = (f, prev) => { const c = at(f), g = EQ.barGrips(c, BB.AX, GW).r; const q = P5.armKey(base, contacts, g, { palm: PALM, thumb: THUMB, dirW: 0.6, E: elbowT(g), elbowW: cfg.elbowW ?? 0.7, wrist: -15, seeds: prev ? [P5.seedOf(prev)] : SEEDS }); worst = Math.max(worst, q.__err); return wrapElev(P5.strip(q)); };
  const path = P5.refine(solve, cfg.n ?? 24, GW, contacts, { from: 0, tol: 0.25 });
  // path f = 0 front ... 1 back; keyframes: front hold, to the back, hold, back to the front, hold
  const poses = {}, ph = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, [p.start, p.end]])), D = meta.timeline.duration;
  path.forEach((k, i) => { poses[`b${i}`] = k.pose; });
  const n = path.length - 1, ease = (u) => u * u * (3 - 2 * u), inv = (y) => { let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (ease(m) < y) a = m; else b = m; } return (a + b) / 2; };
  const keyframes = [{ t: 0, pose: 'b0' }, { t: ph.setup[1], pose: 'b0' }];
  for (let i = 1; i <= n; i++) keyframes.push({ t: +(ph.back[0] + (ph.back[1] - ph.back[0]) * inv(path[i].f)).toFixed(3), pose: `b${i}` });
  keyframes.push({ t: ph.pauseB[1], pose: `b${n}` });
  for (let i = n - 1; i >= 0; i--) keyframes.push({ t: +(ph.front[0] + (ph.front[1] - ph.front[0]) * inv(1 - path[i].f)).toFixed(3), pose: `b${i}` });
  keyframes.push({ t: D, pose: 'b0' });
  const ex = H.module_(meta, contacts, poses, keyframes);
  ex.props = [...props, BB.barbellProp({ plateD: cfg.plateD ?? 45 })];
  let head = { d: 1e9 };
  const sw = BB.sweep(ex, { planted: ['leg_r', 'leg_l'], skip: /^(hand|thumb|forearm)_|^deltoid_|^traps_/, fixed: cfg.seated ? ['pelvis'] : [], probe: (W, pz, t) => { const h = P5.clearHead(W); if (h.d < head.d) head = { d: +h.d.toFixed(2), id: h.id, t: +t.toFixed(2) }; } });
  const Wf = L.fk(poses.b0, contacts), Wt = L.fk(path.reduce((a, k) => (Math.abs(k.f - 0.5) < Math.abs(a.f - 0.5) ? k : a)).pose, contacts), Wb = L.fk(poses[`b${n}`], contacts);
  const set = H.setKin(ex);
  set('Grip', 'setup', `Overhand, ${GW} cm between the handle centres (shoulder joints ${r1(2 * S[2])} cm apart)`); set('Grip', 'peak', `Constant (${sw.width[0]}-${sw.width[1]} cm over the loop)`);
  set('Elbow flexion', 'setup', `${d(BB.elbowOf(Wf, 'r'))} with the bar at the front of the shoulders`); set('Elbow flexion', 'peak', `${d(BB.elbowOf(Wt, 'r'))} over the head (never locked); ${d(BB.elbowOf(Wb, 'r'))} behind the neck`);
  set('Bar path', 'setup', `Front: ${r1(xF - S[0])} cm in front of the shoulder joints, ${r1(yLow - S[1])} cm above them`); set('Bar path', 'peak', `Over the head ${r1(yTop - S[1])} cm above the shoulder joints (${head.d} cm from the ${head.id} at the closest), down behind the neck to ${r1(S[0] - xB)} cm behind the shoulder joints`);
  set('Tempo', 'setup', `Front ${ph.setup[1]} s`); set('Tempo', 'peak', `${r1(ph.back[1] - ph.back[0])} s over to the back, ${r1(ph.pauseB[1] - ph.pauseB[0])} s pause, ${r1(ph.front[1] - ph.front[0])} s over to the front, ${r1(D - ph.front[1])} s pause`);
  if (cfg.rows) cfg.rows(set, { W0, S });
  const tf = V.angle(V.sub(W0.neck_c7.p, W0.pelvis.p), [0, 1, 0]);
  ex.checks.measure = { name: 'trunkFlexion', min: Math.max(0, Math.floor(tf - 3)), max: Math.ceil(tf + 3) };
  const lim = M6.limitViol(ex);
  console.log(`${cfg.name}: wrote ${L.write(ex)}\n  path xF ${xF} xB ${xB} yLow ${r1(yLow)} yTop ${yTop} keys ${path.length} gripErr ${worst.toFixed(2)} head ${JSON.stringify(head)} limits ${JSON.stringify(lim)}\n  sweep ${JSON.stringify(sw)}`);
  fail(id, [[sw.widthRange <= 1.4 && worst <= 0.5, `hands off the bar ${sw.widthRange}/${worst.toFixed(2)}`], [head.d > 1.5, `bar too close to the head ${JSON.stringify(head)}`], [sw.barBody >= -0.3, `bar through the body ${JSON.stringify(sw.barBodyAt)}`], [sw.slide <= 0.05 && sw.drift <= 0.05, 'planted parts move'], [lim.length === 0, `joint limits ${lim}`]]);
  return ex;
}

module.exports = { frontClear, placeWide, hangWide, deadlift8, buildCurlW8, bradford };

