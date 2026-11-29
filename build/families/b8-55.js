// Batch 8, package b8-55: shared helpers for the package's authors (reuses b7-29 bearBase and the other families by import).
//  - bear(): the b7-29 bear hover plus refit(p, free) that re-plants the hands and feet after the root moves (free: the
//    limb contact ids left unplanted, weight 0), and rootAt(dx, dy) that moves the pelvis and re-pitches the trunk so the
//    straight arms still reach the planted hands.
const F = require('./b7-29');
const { L, V, Q, R, r1, clone, H } = F;

function bear(opt = {}) {
  const B = F.bearBase(opt);
  const GUESS = (sd) => [{ [`shoulder_${sd}`]: { plane: 90, elev: 75, axial: 0 }, [`elbow_${sd}`]: { flex: 6 }, [`wrist_${sd}`]: { pron: 0, flex: -70, dev: 0 } }, { [`shoulder_${sd}`]: { plane: 90, elev: 95, axial: 0 }, [`elbow_${sd}`]: { flex: 10 }, [`wrist_${sd}`]: { pron: 0, flex: -80, dev: 0 } }];
  const C = (id) => B.contacts.find((c) => c.id === id);
  function refit(p0, free = []) {
    let p = clone(p0);
    p.ik = { leg_r: { target: B.FOOT.r.slice(), weight: 1 }, leg_l: { target: B.FOOT.l.slice(), weight: 1 }, arm_r: { target: B.HAND.r.slice(), weight: 1 }, arm_l: { target: B.HAND.l.slice(), weight: 1 } };
    for (const sd of ['r', 'l']) {
      if (!free.includes(`leg_${sd}`)) { const c = C(`leg_${sd}`); const q = H.fitLeg(p, sd, c, B.FOOT[sd], { handRot: c.handRot, abd: p.ch[`hip_${sd}`].abd }); for (const j of [`hip_${sd}`, `knee_${sd}`, `ankle_${sd}`]) p.ch[j] = q.ch[j]; }
      if (!free.includes(`arm_${sd}`)) { p = H.fitArm(p, sd, C(`arm_${sd}`), B.HAND[sd], [{ [`shoulder_${sd}`]: p.ch[`shoulder_${sd}`], [`elbow_${sd}`]: p.ch[`elbow_${sd}`], [`wrist_${sd}`]: p.ch[`wrist_${sd}`] }, ...GUESS(sd)]); delete p.__cost; }
    }
    for (const id of free) p.ik[id].weight = 0;
    return p;
  }
  // pelvis moved by (dx, dy); trunk pitch searched so the shoulders sit `reach` from the hands (near-straight arms)
  function rootAt(dx, dy, { elbow = 6, base = B.pose } = {}) {
    const at = (pitch) => { const p = clone(base); p.root.pos = [r1(base.root.pos[0] + dx), r1(base.root.pos[1] + dy), base.root.pos[2]]; p.root.rot = Object.assign({}, base.root.rot, { pitch: r1(pitch) }); p.ch.hip_r = Object.assign({}, p.ch.hip_r, { flex: r1(base.ch.hip_r.flex + (base.root.rot.pitch - pitch)) }); p.ch.hip_l = Object.assign({}, p.ch.hip_l, { flex: r1(base.ch.hip_l.flex + (base.root.rot.pitch - pitch)) }); return p; };
    const R = L.reach(elbow);
    let lo = base.root.rot.pitch - 40, hi = base.root.rot.pitch + 40;
    // near the bear the shoulder-to-hand distance grows with the pitch (trunk tipping up about the hips)
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2, W = L.fk(at(m)); if (V.len(V.sub(W.shoulder_r.p, B.HAND.r)) > R) hi = m; else lo = m; }
    return refit(at((lo + hi) / 2));
  }
  return Object.assign(B, { refit, rootAt, C });
}


/* ---------------- straight bar dip ----------------
   Support on top of a single horizontal bar (along Z, in front of the hips), overhand grip, hands GAP cm apart. Each key
   solves the root (x, height, lean) for a shoulder height, shoulders DX1 * u ahead of the hands, trunk lean LEAN0..LEAN1;
   the arms are fitted to the planted hands (as g3-benches.dips). The body stays behind the bar (segment clearance). */
function sbDips(meta, opt = {}) {
  const T3 = require('./b3-triceps'), EQ = require('./equip'), D = require('./dumbbell'), GA = require('./gear-attach');
  const BAR_H = opt.barH ?? 130, HALF = (opt.gap ?? 52) / 2, TILT = opt.tilt ?? 30, BAR_R = 1.6;
  const bar = EQ.pullupBar({ x: 0, height: BAR_H, width: 130, id: 'dip_bar' });
  const HAND = {}, contacts = [];
  for (const sd of ['r', 'l']) {
    let q = Q.mul(Q.axis([0, 0, 1], -TILT), Q.fromBasis([0, -1, 0], [-1, 0, 0], [0, 0, -1])); // palm down, fingers forward over the bar
    if (sd === 'l') q = Q.mirrorZ(q);
    const c = [0, BAR_H, sd === 'r' ? HALF : -HALF];
    HAND[sd] = V.sub(c, Q.rot(q, D.GRIP.bar.off)).map(r1);
    contacts.push(Object.assign(L.handContact(sd), { label: `${sd === 'r' ? 'Right' : 'Left'} hand (bar)`, pole: [-1, 0, sd === 'r' ? 0.5 : -0.5], handRot: q.map((v) => +v.toFixed(6)) }));
  }
  const LEAN0 = opt.lean0 ?? 8, LEAN1 = opt.lean1 ?? 30, DX1 = opt.dx1 ?? 22, TOP_FLEX = 6, SC = { protract: opt.protract ?? -2, elevate: -6 };
  const base = (() => {
    const p = L.POSES.standing().pose; delete p.ik;
    Object.assign(p.ch, { spine_l5: { rot: 0, flex: 2, latFlex: 0 }, spine_t12: { rot: 0, flex: 2, latFlex: 0 }, spine_t6: { rot: 0, flex: 2, latFlex: 0 }, neck_c7: { rot: 0, flex: 2 }, head_c1: { rot: 0, flex: 2 },
      sc_r: clone(SC), sc_l: clone(SC), hip_r: { flex: opt.hip ?? 10, abd: opt.abd ?? 3, rot: 0 }, hip_l: { flex: opt.hip ?? 10, abd: opt.abd ?? 3, rot: 0 }, knee_r: { flex: opt.knee ?? 70 }, knee_l: { flex: opt.knee ?? 70 },
      ankle_r: { dorsi: opt.ankle ?? -25 }, ankle_l: { dorsi: opt.ankle ?? -25 } });
    return p;
  })();
  const trunkLean = (W) => V.angle(V.sub(W.neck_c7.p, W.pelvis.p), [0, 1, 0]) * Math.sign(W.neck_c7.p[0] - W.pelvis.p[0]);
  const BAR_A = [0, BAR_H, -65], BAR_B = [0, BAR_H, 65];
  const barGap = (W) => EQ.segmentClear(W, BAR_A, BAR_B, BAR_R, { skip: /^(hand|thumb|forearm)_/, n: 26 });
  function rootFor(shY, u) {
    const b = clone(base);
    for (const sd of ['r', 'l']) b.ch[`hip_${sd}`].flex = r1(base.ch[`hip_${sd}`].flex + (opt.legsWorld ? (LEAN1 - LEAN0) * u : 0));
    return L.solvePose(b, ['root.pos.0', 'root.pos.1', 'root.rot.pitch'], [
      (W) => [(W.shoulder_r.p[0] - (HAND.r[0] + DX1 * u)) * 3], (W) => [(trunkLean(W) - (LEAN0 + (LEAN1 - LEAN0) * u)) * 0.5], (W) => [(W.shoulder_r.p[1] - shY) * 3],
      (W) => [Math.min(0, barGap(W).d - 0.6) * 4],
    ], { iters: 300 }).pose;
  }
  const GUESS = (s) => [{ [`shoulder_${s}`]: { plane: 60, elev: 15, axial: 0 }, [`elbow_${s}`]: { flex: 6 }, [`wrist_${s}`]: { pron: 0, flex: -40, dev: 0 } }, { [`shoulder_${s}`]: { plane: -40, elev: 50, axial: 30 }, [`elbow_${s}`]: { flex: 90 }, [`wrist_${s}`]: { pron: 0, flex: -60, dev: 0 } }, { [`shoulder_${s}`]: { plane: 20, elev: 30, axial: 60 }, [`elbow_${s}`]: { flex: 40 }, [`wrist_${s}`]: { pron: 0, flex: -60, dev: 0 } }];
  function poseFor(shY, u) {
    let p = rootFor(shY, u);
    p.ik = { arm_r: { target: HAND.r.slice(), weight: 1 }, arm_l: { target: HAND.l.slice(), weight: 1 } };
    for (const s of ['r', 'l']) { p = H.fitArm(p, s, contacts.find((c) => c.id === `arm_${s}`), HAND[s], GUESS(s)); p[`__cost_${s}`] = p.__cost; delete p.__cost; }
    return p;
  }
  const armDist = (shY) => { const W = L.fk(rootFor(shY, 0)); return V.len(V.sub(W.shoulder_r.p, HAND.r)); };
  let lo = HAND.r[1] + 20, hi = HAND.r[1] + 70, shTop = 0;
  for (let i = 0; i < 40; i++) { shTop = (lo + hi) / 2; if (armDist(shTop) > L.reach(TOP_FLEX)) hi = shTop; else lo = shTop; }
  const elbowUp = (shY, u) => { const W = L.fk(Object.assign(rootFor(shY, u), { ik: { arm_r: { target: HAND.r, weight: 1 } } }), contacts); return W.elbow_r.p[1] - W.shoulder_r.p[1]; };
  lo = shTop - 50; hi = shTop - 5; let shBot = shTop - 25;
  for (let i = 0; i < 30; i++) { shBot = (lo + hi) / 2; if (elbowUp(shBot, 1) > (opt.par ?? 0)) lo = shBot; else hi = shBot; }
  shTop = r1(shTop); shBot = r1(shBot);
  const at = (u) => poseFor(shTop + (shBot - shTop) * u, u);
  const ease = T3.ease;
  const poses = { top: at(0), d1: at(ease(0.25)), d2: at(ease(0.5)), d3: at(ease(0.75)), bottom: at(1), bottomHold: at(0.985) };
  const costs = Object.values(poses).map((p) => Math.max(p.__cost_r, p.__cost_l)); Object.values(poses).forEach((p) => { delete p.__cost_r; delete p.__cost_l; });
  const ph = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, p]));
  const t = (pid, f) => +(ph[pid].start + (ph[pid].end - ph[pid].start) * f).toFixed(3);
  const keyframes = [{ t: 0, pose: 'top' }, { t: t('lower', 0), pose: 'top' }, { t: t('lower', 0.25), pose: 'd1' }, { t: t('lower', 0.5), pose: 'd2' }, { t: t('lower', 0.75), pose: 'd3' }, { t: t('lower', 1), pose: 'bottom' }, { t: t('bottom', 0.5), pose: 'bottomHold' }, { t: t('bottom', 1), pose: 'bottom' },
    { t: t('press', 0.25), pose: 'd3' }, { t: t('press', 0.5), pose: 'd2' }, { t: t('press', 0.75), pose: 'd1' }, { t: t('press', 1), pose: 'top' }, { t: meta.timeline.duration, pose: 'top' }];
  const ex = H.module_(meta, contacts, poses, keyframes);
  const Wt = L.fk(poses.top, contacts), Wb = L.fk(poses.bottom, contacts);
  ex.props = [bar.prop];
  let db = null;
  if (opt.weight) { db = GA.feetDumbbell(Wt, { side: 'r', size: [32, 14, 14], drop: opt.drop ?? 4, forward: opt.forward ?? 4 }); ex.props.push(db); }
  const pr = { bar: { d: 1e9 }, feet: 1e9, db: { d: 1e9 } };
  const rep = H.loopReport(ex, { planted: ['arm_r', 'arm_l'], probe: (W, pz, tt) => {
    const b = barGap(W); if (b.d < pr.bar.d) pr.bar = Object.assign(b, { t: +tt.toFixed(2) });
    pr.feet = Math.min(pr.feet, L.shapeMinY(W).y);
    if (db) { const c = GA.bodyDumbbellClear(W, db, { skip: /^(hand|thumb|foot|toe)_/ }); if (c.d < pr.db.d) pr.db = c; const g = GA.bodyDumbbellAt(W, db); pr.feet = Math.min(pr.feet, Math.min(g.ends[0][1], g.ends[1][1]) - g.r); }
  } });
  const uaTilt = (W) => Math.asin(V.norm(V.sub(W.elbow_r.p, W.shoulder_r.p))[1]) / R.DEG;
  const set = H.setKin(ex), dg = (v) => `≈${Math.round(v)}°`;
  set('Elbow flexion', 'setup', `${dg(T3.elbowOf(Wt, 'r'))} (straight, not locked)`); set('Elbow flexion', 'peak', `${dg(T3.elbowOf(Wb, 'r'))} at the bottom`);
  set('Trunk lean', 'setup', `${dg(trunkLean(Wt))} forward of vertical`); set('Trunk lean', 'peak', `${dg(trunkLean(Wb))} at the bottom (chest over the bar)`);
  set('Upper arm angle to the floor', 'setup', `${dg(-uaTilt(Wt))} (arms straight down to the bar)`); set('Upper arm angle to the floor', 'peak', `${dg(Math.abs(uaTilt(Wb)))} at the bottom`);
  const travel = V.len(V.sub(Wt.pelvis.p, Wb.pelvis.p));
  set('Body travel', 'setup', `Shoulders ${Math.round(Wt.shoulder_r.p[1] - HAND.r[1])} cm above the wrists, bar ${BAR_H} cm high, hands ${2 * HALF} cm apart`); set('Body travel', 'peak', `${Math.round(travel)} cm down; ${db ? 'dumbbell and ' : ''}feet stay ${r1(pr.feet)} cm or more off the floor`);
  ex.checks.measure = { name: 'rootTravel', min: Math.floor(travel - 2), max: Math.ceil(travel + 2) };
  const GB3 = require('./g3-benches');
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify({ shTop, shBot, travel: r1(travel), elbow: [r1(T3.elbowOf(Wt, 'r')), r1(T3.elbowOf(Wb, 'r'))], lean: [r1(trunkLean(Wt)), r1(trunkLean(Wb))], uaTilt: r1(uaTilt(Wb)), armFit: +Math.max(...costs).toExponential(1), feet: r1(pr.feet), bar: pr.bar, db: pr.db, slide: rep.slide })}`);
  const lim = require('./b6-17').limitViolations(poses);
  GB3.fail(meta.exercise.id, [[rep.slide <= 0.05, 'planted hands slide'], [pr.feet >= 2, `feet near the floor (${r1(pr.feet)} cm)`], [pr.bar.d >= -0.5, `body into the bar ${JSON.stringify(pr.bar)}`], [Math.max(...costs) <= 2, 'arm fit'], [!db || pr.db.d > -0.8, `dumbbell into the body ${JSON.stringify(pr.db)}`], [!lim.length, `limits ${lim}`]]);
  return ex;
}


/* ---------------- sandbag held by its two carry handles (src/gear/b7-32-sandbag.js, fixed in the right wrist frame) ----------------
   Bag 60 cm long, 28 cm across, handles 0.28 of the length either side of the middle on its top. Each fist closes round a
   handle (the handle runs through the fist along the thumb axis, the bag lies beyond the fingers: hand local -y), so the bag
   sits at a constant place in the right wrist frame (BAG_REL); the left hand is then solved onto the left handle as drawn. */
const BAG = { len: 60, d: 28, H: 0.28 * 60, hg: 14 + 2.5 };
const GRIP_H = [2.2, -7.2, 0];
const BAG_REL = { offset: [GRIP_H[0], GRIP_H[1] - BAG.hg, BAG.H], axis: [0, 0, -1], up: [0, 1, 0] };
const bagProp = (id = 'sandbag') => ({ id, kind: 'plate', center: [0, 0, 0], size: [BAG.len, BAG.d, BAG.d], params: { shape: 'b732_sandbag', joint: 'wrist_r', offset: BAG_REL.offset.slice(), axis: BAG_REL.axis.slice(), up: BAG_REL.up.slice(), drape: 0 } });
// side-generic copy of gear-bars armTo (grip point, palm direction, grip axis up to sign, optional elbow point)
function armToS(p, s, g, { palm, yDir, zDir, axis, elbow, wElbow = 0.4, wDir = 1.5, guesses, keep = 0 } = {}) {
  const EQ = require('./equip');
  const unit = (v) => V.norm(v);
  const ARM = [`ch.shoulder_${s}.plane`, `ch.shoulder_${s}.elev`, `ch.shoulder_${s}.axial`, `ch.elbow_${s}.flex`, `ch.wrist_${s}.pron`, `ch.wrist_${s}.flex`, `ch.wrist_${s}.dev`];
  const objs = [
    (W) => V.sub(EQ.gripPoint(W, s, 'handle').p, g).map((v) => v * 6),
    (W) => (axis ? [(1 - Math.abs(V.dot(EQ.gripPoint(W, s, 'handle').ax, unit(axis)))) * 30] : []),
    (W) => (palm ? V.sub(Q.rot(W[`wrist_${s}`].q, [1, 0, 0]), unit(palm)).map((v) => v * wDir) : []),
    (W) => (yDir ? V.sub(Q.rot(W[`wrist_${s}`].q, [0, 1, 0]), unit(yDir)).map((v) => v * wDir) : []),
    (W) => (zDir ? V.sub(Q.rot(W[`wrist_${s}`].q, [0, 0, 1]), unit(zDir)).map((v) => v * 3) : []),
    (W) => (elbow ? V.sub(W[`elbow_${s}`].p, elbow).map((v) => v * wElbow) : []),
    (W, q) => { const sh = q.ch[`shoulder_${s}`], el = q.ch[`elbow_${s}`].flex, w = q.ch[`wrist_${s}`]; return [w.flex * 0.04, w.dev * 0.04, Math.min(0, sh.elev - 4) * 3, Math.max(0, sh.elev - 200) * 3, Math.min(0, sh.plane + 58) * 3, Math.max(0, sh.plane - 138) * 3, Math.min(0, el - 2) * 3, Math.max(0, el - 148) * 3, Math.min(0, w.flex + 70) * 3, Math.max(0, w.flex - 70) * 3, Math.min(0, w.dev + 18) * 3, Math.max(0, w.dev - 33) * 3]; },
  ];
  const G0 = guesses || [[0, 10, 0, 20, 0], [-50, 15, 90, 4, 150], [20, 15, 10, 40, 10], [30, 80, -60, 100, 90], [10, 20, 20, 60, 160], [0, 5, 0, 5, 90], [60, 30, 0, 5, 90], [90, 90, 0, 90, 0], [60, 120, 0, 30, 0], [80, 70, -40, 110, 60]];
  let best = null;
  const sh0 = p.ch[`shoulder_${s}`], el0 = p.ch[`elbow_${s}`], wr0 = p.ch[`wrist_${s}`] || {};
  const cur = sh0 && el0 ? [[sh0.plane, sh0.elev, sh0.axial, el0.flex, wr0.pron ?? 0, wr0.flex ?? 0, wr0.dev ?? 0]] : [];
  for (const g0 of cur.concat(G0)) {
    const q0 = clone(p);
    q0.ch[`shoulder_${s}`] = { plane: g0[0], elev: g0[1], axial: g0[2] }; q0.ch[`elbow_${s}`] = { flex: g0[3] }; q0.ch[`wrist_${s}`] = { pron: g0[4], flex: g0[5] ?? 0, dev: g0[6] ?? 0 };
    const r = L.solvePose(q0, ARM, objs, { iters: 300 });
    if (!best || r.cost < best.cost - 1e-6) best = r;
    if (keep > 0 && g0 === cur[0] && r.cost < keep) break; // stay on the current branch when it already fits
  }
  const q = best.pose;
  for (const pth of ARM) { const [, j, c] = pth.split('.'); q.ch[j][c] = r1(c === 'pron' || c === 'axial' || c === 'plane' ? L.wrap(q.ch[j][c]) : q.ch[j][c]); }
  q.__err = +V.len(V.sub(EQ.gripPoint(L.fk(q), s, 'handle').p, g)).toFixed(2); q.__cost = best.cost;
  return q;
}
// world bag (centre, axis left->right, up toward the hands) from the right wrist frame of W
function bagFrom(W) { const J = W.wrist_r; return { c: V.add(J.p, Q.rot(J.q, BAG_REL.offset)), axis: Q.rot(J.q, BAG_REL.axis), up: Q.rot(J.q, BAG_REL.up) }; }
// hands on the bag: M = wanted midpoint between the grips (world); up = from the grips toward the shoulders unless given
function bagArms(p, M, { up: upIn = null, axisHint = null, elbowR = null, elbowL = null, wUp = 1.5, keep = 0 } = {}) {
  const W = L.fk(p), Sm = V.scale(V.add(W.shoulder_r.p, W.shoulder_l.p), 0.5);
  const ax0 = V.norm(axisHint || V.sub(W.shoulder_r.p, W.shoulder_l.p));
  let up = V.norm(upIn || V.sub(Sm, M)); up = V.norm(V.sub(up, V.scale(ax0, V.dot(up, ax0))));
  const axis = V.norm(V.sub(ax0, V.scale(up, V.dot(ax0, up))));
  const gR = V.add(M, V.scale(axis, BAG.H));
  let q = armToS(p, 'r', gR, { yDir: wUp > 0 ? up : null, wDir: wUp, zDir: V.scale(axis, -1), elbow: elbowR, keep });
  const eR = q.__err; delete q.__err; delete q.__cost;
  const b = bagFrom(L.fk(q)), gL = V.add(V.sub(b.c, V.scale(b.axis, BAG.H)), V.scale(V.norm(b.up), BAG.hg));
  q = armToS(q, 'l', gL, { yDir: b.up, zDir: V.scale(b.axis, -1), elbow: elbowL, keep });
  const eL = q.__err; delete q.__err; delete q.__cost;
  q.__bag = { eR, eL, up: V.angle(b.up, up) };
  return q;
}
// bag clearance from the body (straight cylinder), skipping the hands and forearms
function bagClear(W, skip = /^(hand|thumb|forearm)/) {
  const F32 = require('./b7-32');
  return F32.bagClear(W, bagProp(), skip);
}
// clearance of a bag at world centre c / axis (straight cylinder) to the body shapes (as b7-32 bagClear), skipping the arms
function bagClearAt(W, c, axis, skip = /^(hand|thumb|forearm|upperarm|biceps|deltoid)/) {
  const x = V.norm(axis), len = BAG.len, r = BAG.d / 2;
  let best = { d: 1e9, id: null };
  for (const s of L.rig.shapes) {
    if (skip.test(s.id)) continue;
    const g = R.shapeWorld(W, s);
    const pts = g.kind === 'capsule' ? [0, 0.25, 0.5, 0.75, 1].map((k) => [V.lerp(g.a, g.b, k), g.r[0] + (g.r[1] - g.r[0]) * k]) : [[g.c, Math.min(...g.axes.map((a) => V.len(a)))]];
    for (const [pt, rr] of pts) { const rel = V.sub(pt, c), t = Math.max(-len / 2 + r * 0.6, Math.min(len / 2 - r * 0.6, V.dot(rel, x))); const d = V.len(V.sub(rel, V.scale(x, t))) - r - rr; if (d < best.d) best = { d: +d.toFixed(2), id: s.id }; }
  }
  return best;
}
// grip midpoint M pushed along dir (default +X) until a bag hanging from it (centre M - up * hg) clears the body by clr
function bagClearM(W, M, up, axis, { dir = [1, 0, 0], clr = 0.5, max = 40 } = {}) {
  let m = M;
  for (let i = 0; i < max * 2; i++) { const c = V.sub(m, V.scale(V.norm(up), BAG.hg)); if (bagClearAt(W, c, axis).d >= clr) return m; m = V.add(m, V.scale(dir, 0.5)); }
  return m;
}
const bagMinY = (W) => { const b = bagFrom(W), x = V.norm(b.axis), r = BAG.d / 2; return Math.min(b.c[1] + x[1] * BAG.len / 2, b.c[1] - x[1] * BAG.len / 2) - r; };

// b7-29 finish without wrapping the arm angles (arm keys are kept on one continuous branch, so a +-180 crossing does not
// spin the limb between keys: the timeline interpolates the numbers linearly); leg angles are still wrapped
function finishArms(ex, rep, opt = {}) {
  for (const p of Object.values(ex.poses)) { for (const j in p.ch) if (/^(hip|knee|ankle)_/.test(j)) for (const c in p.ch[j]) if (typeof p.ch[j][c] === 'number') p.ch[j][c] = r1(L.wrap(p.ch[j][c])); delete p.__cost; delete p.__err; delete p.__x; }
  const X = require('./b6-14'), save = X.wrapPoses; X.wrapPoses = () => {};
  try { return F.finish(ex, rep, opt); } finally { X.wrapPoses = save; }
}

/* ---------------- safety squat bar: back (b7-11 plug-in) and turned around for the front squat (src/gear/b8-55-ssbflip.js) ---------------- */
// The flipped bar is the b7-11 bar rotated 180 degrees about the T6 frame's Y axis: geometry from the b7-11 helpers with
// the T6 rotation composed with that turn and the offset turned back.
const RY180 = [0, 0, 1, 0]; // quaternion [w, x, y, z] for 180 degrees about Y
function ssbFlipW(W) { return Object.assign({}, W, { spine_t6: { p: W.spine_t6.p, q: Q.mul(W.spine_t6.q, RY180) } }); }
const flipOff = (off) => [-off[0], off[1], -off[2]];
function ssbFlipGeometry(W, offset) { const S7 = require('./gear-b7-11'); return S7.ssbGeometry(ssbFlipW(W), flipOff(offset)); }
function ssbFlipClear(W, offset, { tags = ['camber', 'sleeve', 'handle'], plates = true, skip = /^(hand|thumb|forearm)_/ } = {}) {
  const X5 = require('./b5-bbhinge'), g = ssbFlipGeometry(W, offset); g.caps = g.caps.filter((c) => tags.includes(c[3])); if (!plates) g.discs = [];
  return X5.barGeomClear(W, g, skip);
}
function ssbFlipMinY(W, offset) { const S7 = require('./gear-b7-11'); return S7.ssbMinY(ssbFlipW(W), flipOff(offset)); }
const ssbFlipProp = (offset, { plateD = 45, plates = 1, id = 'safety_bar' } = {}) => ({ id, kind: 'barbell', size: [220, plateD, plateD], plates, attach: { joint: 'spine_t6', offset: offset.map(r1) }, params: { shape: 'ssbflip_b855', plateD, plates } });

// Safety bar on the upper back for a standing pose p0 (sc and T6 as the squat keys will have them): yoke behind the neck,
// lowered until the pad rests on the upper traps (0.3 cm clear), arms solved once onto the handles (mirrored) and carried by
// the trunk (as author-safety-bar-good-morning.js). Returns { OFF, arms(pose), armErr }.
function ssbBack(p0in, { back = 4, contacts = null } = {}) {
  const S7 = require('./gear-b7-11'), X5 = require('./b5-bbhinge'), G = require('./gear-bars');
  const p0 = clone(p0in), stA = L.POSES.standing().pose; for (const j of ['shoulder_r', 'shoulder_l', 'elbow_r', 'elbow_l', 'wrist_r', 'wrist_l']) if (stA.ch[j]) p0.ch[j] = clone(stA.ch[j]); // arms down for the pad fit
  p0.ch.neck_c7 = { rot: 0, flex: 0 }; p0.ch.head_c1 = { rot: 0, flex: 0 }; // and the head level
  const W0 = L.fk(p0, contacts), T6 = W0.spine_t6, toLocal = (pt) => Q.rot(Q.conj(T6.q), V.sub(pt, T6.p));
  const c7 = toLocal(W0.neck_c7.p), PX = r1(c7[0] - back);
  const padClear = (off) => { const g = S7.ssbGeometry(W0, off); return X5.barGeomClear(W0, { caps: g.caps.filter((c) => c[3] === 'pad'), discs: [] }, /^(hand|thumb|forearm)_/); };
  let ya = c7[1] + 20, yb = c7[1] - 20;
  for (let i = 0; i < 30; i++) { const m = (ya + yb) / 2; if (padClear([PX, m, 0]).d >= 0.3) ya = m; else yb = m; }
  const OFF = [PX, r1(ya), 0];
  const gR = S7.ssbGrip(W0, OFF, 1), Sh = W0.shoulder_r.p;
  const armQ = G.armTo(p0, gR.p, { grip: 'handle', thumb: gR.ax, palm: V.norm([-0.2, -0.5, -0.85]), wDir: 0.6, elbow: V.add(Sh, [6, -22, 3]), wElbow: 0.3, mirror: true, contacts,
    guesses: [[40, 60, 60, 120, 90], [60, 50, 30, 130, 0], [30, 70, 80, 110, 150], [80, 60, 0, 120, 60], [20, 40, 40, 140, 90]] });
  const armErr = armQ.__err; delete armQ.__err; delete armQ.__cost;
  const ARMS = ['shoulder_r', 'shoulder_l', 'elbow_r', 'elbow_l', 'wrist_r', 'wrist_l'];
  return { OFF, armErr, armQ, arms: (p) => { const q = clone(p); for (const j of ARMS) q.ch[j] = clone(armQ.ch[j]); return q; } };
}
// Safety bar turned around on the front delts: arms in the b5-extra front rack (fingers under the yoke), the yoke centre
// raised from the rack bar line by the pad radius difference and pushed forward until the pad clears the body by 0.3 cm
function ssbFront(p0, { gw = 52, contacts = null, bar = [20, 15, 0], elbow = [32, 2, 21], dy = 0 } = {}) {
  const X = require('./b5-extra'), S7 = require('./gear-b7-11'), X5 = require('./b5-bbhinge');
  const RACK = X.frontRack(p0, { gw, contacts, bar, elbow });
  const p1 = RACK.apply(p0), W1 = L.fk(p1, contacts);
  const padClear = (off) => { const g = ssbFlipGeometry(W1, off); return X5.barGeomClear(W1, { caps: g.caps.filter((c) => c[3] === 'pad'), discs: [] }, /^(hand|thumb|forearm)_/); };
  const y = r1(RACK.barT6[1] + (S7.SSB.padR - 1.4) * 0.6 + dy);
  let x = RACK.barT6[0] - 6; for (let i = 0; i < 80 && padClear([x, y, 0]).d < 0.3; i++) x = r1(x + 0.25);
  const OFF = [x, y, 0];
  return { OFF, RACK, arms: (p) => RACK.apply(p) };
}

module.exports = { ssbBack, ssbFront, ssbFlipW, flipOff, ssbFlipGeometry, ssbFlipClear, ssbFlipMinY, ssbFlipProp, finishArms, bear, sbDips, BAG, BAG_REL, bagProp, armToS, bagFrom, bagArms, bagClear, bagMinY, bagClearAt, bagClearM };
