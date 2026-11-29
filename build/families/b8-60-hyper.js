// Batch 8, package b8-60: hyperX(), a copy of g3-benches.hyper45() (45-degree back extension, arms fixed to the chest)
// with one extra option, opt.bench: extra hyperextension_bench params (e.g. { variant: 'ghd' } with angle 90 for a
// horizontal hip extension on a glute-ham developer). Copied, not edited, so the shared family stays untouched.
const L = require('../lib');
const { R, V, Q, r1, clone } = L;
const H = require('./hips');
const GB = require('./gear-benches');
const GBR = require('./gear-bars');
const EQ = require('./equip');
const D = require('./dumbbell');
const GA = require('./gear-attach');
const { dg, fail, inFrame, dirIn, armsAt, copyArm, mz } = require('./g3-benches');
function hyperX(meta, opt = {}) {
  const id = meta.exercise.id, ANGLE = opt.angle ?? 45, STANCE = 11, KNEE = 4, HIPGAP = opt.hipGap ?? 16;
  const hb0 = GB.hyperBench({ x: 0, params: Object.assign({ angle: ANGLE }, opt.bench || {}) });
  const feet = GB.hyperFeet(hb0, { stance: STANCE });
  const contacts = feet.contacts, d = hb0.points.legDir, n = hb0.points.legNormal, e = hb0.points.elevation;
  const z0 = () => ({ rot: 0, flex: 0, latFlex: 0 });
  const P0 = e - 90;
  let base = { root: { pos: [0, 100, 0], rot: { pitch: P0 } }, ch: { spine_l5: z0(), spine_t12: z0(), spine_t6: { rot: 0, flex: 2, latFlex: 0 }, neck_c7: { rot: 0, flex: 6 }, head_c1: { rot: 0, flex: 4 },
    sc_r: { protract: 6, elevate: 2 }, sc_l: { protract: 6, elevate: 2 }, hip_r: { flex: 0, abd: 2, rot: 0 }, hip_l: { flex: 0, abd: 2, rot: 0 }, knee_r: { flex: KNEE }, knee_l: { flex: KNEE }, ankle_r: { dorsi: 0 }, ankle_l: { dorsi: 0 },
    shoulder_r: { plane: 0, elev: 10, axial: 0 }, shoulder_l: { plane: 0, elev: 10, axial: 0 }, elbow_r: { flex: 10 }, elbow_l: { flex: 10 }, wrist_r: { pron: 0, flex: 0, dev: 0 }, wrist_l: { pron: 0, flex: 0, dev: 0 } } };
  base = L.solvePose(base, ['root.pos.0', 'root.pos.1', 'ch.hip_r.abd', 'ch.hip_l.abd'], [L.obj.at('ankle_r', feet.targets.r, 3), L.obj.at('ankle_l', feet.targets.l, 3)]).pose;
  // arms in the chest frame (t6: x forward out of the chest, y up the spine, z to the right)
  const Wb0 = L.fk(base), T6 = (off) => inFrame(Wb0, 'spine_t6', off), Tx = (v) => dirIn(Wb0, 'spine_t6', v);
  const front = Math.max(...['pecs_r', 'chest', 'ribcage'].map((s) => GB.shapePlane(Wb0, s, { o: Wb0.spine_t6.p, n: V.scale(Tx([1, 0, 0]), -1) }) * -1)); // depth of the chest front from t6 (cm)
  const chestF = -Math.min(...['pecs_r', 'pecs_l', 'chest', 'ribcage'].map((s) => GB.shapePlane(Wb0, s, { o: Wb0.spine_t6.p, n: Tx([-1, 0, 0]) })));
  let arms, item = null, itemInfo = {};
  const mode = opt.arms || 'cross';
  if (mode === 'plate') {
    const Dp = opt.plateD ?? 34, gw = GBR.plateGripWidth(Dp), y = opt.plateY ?? -3, c = T6([chestF + 2.6 + (opt.plateOff ?? 0), y, 0]);
    const ax = Tx([0, 1, 0]);
    arms = armsAt(base, { g: V.add(c, V.scale(Tx([0, 0, 1]), gw / 2)), palm: Tx([0, 0, -1]), axis: ax, elbow: T6([chestF - 4, -16, 34]), wElbow: 0.3 },
      { g: V.add(c, V.scale(Tx([0, 0, -1]), gw / 2)), palm: Tx([0, 0, 1]), axis: ax, elbow: T6([chestF - 4, -16, -34]), wElbow: 0.3 });
    item = GBR.plateProp({ two: true, D: Dp, thick: 4 });
    itemInfo = { plateD: Dp, gripW: gw };
  } else {
    // crossed: right hand over the left upper chest, left hand under it over the right upper chest; palms on the chest
    const dy = opt.crossY ?? 0;
    const gR = T6([chestF + (mode === 'dumbbell' ? 20.5 : 4.5), 4 + dy, -13]), gL = T6([chestF + (mode === 'dumbbell' ? 15.5 : 2.5), -2 + dy, 13]);
    arms = armsAt(base, { g: gR, palm: Tx([-1, 0, 0]), elbow: T6([chestF + 14, -8, 20]), wElbow: 0.4 }, { g: gL, palm: Tx([-1, 0, 0]), elbow: T6([chestF + 10, -12, -20]), wElbow: 0.4 });
  }
  base = arms; const armErr = arms.__err; delete base.__err; delete base.__cost;
  if (mode === 'dumbbell') {
    // dumbbell held upright on the sternum under the crossed forearms: grid-search its offset and tilt in the chest frame
    // for the largest clearance (heads radius 5.5, handle radius 1.8) from the body
    const Wa = L.fk(base);
    const dbClear = (off, ax) => { const c = inFrame(Wa, 'spine_t6', off), A = dirIn(Wa, 'spine_t6', ax); const seg = (a, b, r) => EQ.segmentClear(Wa, V.add(c, V.scale(A, a)), V.add(c, V.scale(A, b)), r, { skip: /^(hand|thumb)_/, n: 6 }); return [seg(-15, -8, 5.5), seg(8, 15, 5.5), seg(-8, 8, 1.8)].reduce((m, v) => (v.d < m.d ? v : m)); };
    let best = null;
    for (let x = 4; x <= 10; x += 1) for (let y = -10; y <= 6; y += 2) for (const tl of [-0.2, 0, 0.2, 0.4]) { const ax = V.norm([tl, 1, 0]), off = [r1(chestF + x), y, 0], c = dbClear(off, ax).d - Math.abs(x - 6) * 0.05; if (!best || c > best.c) best = { c, off, ax: ax.map((v) => +v.toFixed(3)) }; }
    item = { id: 'db', kind: 'dumbbell', size: [30, 11, 11], attach: { joint: 'spine_t6', offset: best.off }, params: { axis: best.ax } };
    itemInfo = { dbOffset: best.off, dbAxis: best.ax };
  }
  const ARM = { r: H.qArr ? null : null };
  base.ik = { leg_r: { target: feet.targets.r, weight: 1 }, leg_l: { target: feet.targets.l, weight: 1 } };
  const Wb = L.fk(base, contacts), HIP = Wb.hip_r.p.slice();
  const F = hb0.points.F, alongHip = V.dot(V.sub(HIP, F), d);
  const FRONT = -Math.min(...['quad_r', 'quad_l', 'thigh_r', 'thigh_l'].map((s) => GB.shapePlane(Wb, s, { o: F, n })));
  const GHD = !!(opt.bench && opt.bench.variant === 'ghd');
  let hb = GB.hyperBench({ x: 0, params: { ...(opt.bench || {}), angle: ANGLE, padDist: r1(alongHip - HIPGAP), padDrop: r1(FRONT - 0.2) } });
  const PADSK = /^(foot_|toe|calf_|shank_|hand_|thumb_|forearm_|upperarm_)/;
  if (GHD) { // round pad: drop it until the upper thighs just rest on it in the start pose (searched as in g3-benches.gluteHam)
    const at = (drop) => GB.hyperBench({ x: 0, params: { ...opt.bench, padDist: r1(alongHip - HIPGAP), padDrop: r1(drop) } });
    let lo = -10, hi = 40; for (let i = 0; i < 24; i++) { const mm = (lo + hi) / 2; if (GB.bodyClear(Wb, at(mm), { skip: PADSK, parts: /^pad2$/ }).d < 0.2) lo = mm; else hi = mm; }
    hb = at(hi);
  }
  function key(h, spine) {
    const q = clone(base);
    Object.assign(q.ch, { spine_l5: { rot: 0, flex: spine[0], latFlex: 0 }, spine_t12: { rot: 0, flex: spine[1], latFlex: 0 } });
    q.root.rot.pitch = r1(P0 - h);
    q.ch.hip_r.flex = r1(base.ch.hip_r.flex + h); q.ch.hip_l.flex = r1(base.ch.hip_l.flex + h);
    let s = L.solvePose(q, ['root.pos.0', 'root.pos.1'], [L.obj.at('hip_r', HIP, 3)]).pose;
    for (const sd of ['r', 'l']) s = H.fitLeg(s, sd, contacts.find((c) => c.id === `leg_${sd}`), feet.targets[sd], { abd: base.ch[`hip_${sd}`].abd, rot: 0, handRot: feet.footRot });
    for (const sd of ['r', 'l']) copyArm(s, base, sd);
    return s;
  }
  const HMAX = opt.hmax ?? (mode === 'plate' ? 80 : 74), SP = opt.spine || [10, 10];
  const KEYS = { top: [0, [0, 0]], d1: [HMAX * 0.3, [SP[0] * 0.2, SP[1] * 0.2]], d2: [HMAX * 0.6, [SP[0] * 0.55, SP[1] * 0.55]], d3: [HMAX * 0.85, [SP[0] * 0.85, SP[1] * 0.85]], bottom: [HMAX, SP], bottomHold: [HMAX - 1, SP] };
  if (opt.ext) KEYS.ext = [-opt.ext, [-3, -3]]; // a little past the line (only where the exercise asks for it)
  const poses = {}; for (const [k, [h, sp]] of Object.entries(KEYS)) poses[k] = key(h, sp);
  const ph = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, p]));
  const t = (pid, f) => +(ph[pid].start + (ph[pid].end - ph[pid].start) * f).toFixed(3);
  const top = opt.ext ? 'ext' : 'top';
  const keyframes = [{ t: 0, pose: 'top' }, { t: t('lower', 0), pose: 'top' }, { t: t('lower', 0.3), pose: 'd1' }, { t: t('lower', 0.58), pose: 'd2' }, { t: t('lower', 0.8), pose: 'd3' }, { t: t('lower', 1), pose: 'bottom' },
    { t: t('bottom', 1), pose: 'bottomHold' }, { t: t('raise', 0.2), pose: 'd3' }, { t: t('raise', 0.45), pose: 'd2' }, { t: t('raise', 0.72), pose: 'd1' }, { t: t('raise', 1), pose: top },
    ...(opt.ext ? [{ t: t('top', 0.5), pose: 'ext' }] : []), { t: meta.timeline.duration, pose: 'top' }];
  const ex = H.module_(meta, contacts, poses, keyframes);
  ex.props = [hb.prop].concat(item ? [item] : []);
  const pr = { body: { d: 1e9 }, thigh: [1e9, -1e9], hipDrift: 0, low: 1e9, item: 1e9, w: [1e9, -1e9] };
  const pad = hb.surfaces.pad;
  const rep = H.loopReport(ex, { planted: ['leg_r', 'leg_l'], probe: (W, pz, tt) => {
    const b = GB.bodyClear(W, hb, { skip: /^(foot_|toe|calf_|shank_|quad_|thigh_|hand_|thumb_)/, parts: GHD ? /^(?!pad2$)/ : undefined }); if (b.d < pr.body.d) pr.body = Object.assign(b, { t: +tt.toFixed(2) });
    const th = GHD ? GB.bodyClear(W, hb, { skip: PADSK, parts: /^pad2$/ }).d : Math.min(...['quad_r', 'quad_l'].map((s) => GB.shapePlane(W, s, pad))); pr.thigh = [Math.min(pr.thigh[0], th), Math.max(pr.thigh[1], th)];
    pr.hipDrift = Math.max(pr.hipDrift, V.len(V.sub(W.hip_r.p, HIP)));
    pr.low = Math.min(pr.low, L.shapeMinY(W).y);
    if (mode === 'plate') { const pa = GBR.plateAt(W, { D: itemInfo.plateD }); pr.w = [Math.min(pr.w[0], pa.width), Math.max(pr.w[1], pa.width)]; pr.item = Math.min(pr.item, GBR.geomMinY ? pa.c[1] - pa.r : 1e9); }
  } });
  // item vs the body at the top (the plate sits on the chest, the dumbbell under the forearms)
  const Wt = L.fk(poses.top, contacts), Wbot = L.fk(poses.bottom, contacts);
  if (mode === 'plate') itemInfo.chestGap = GBR.plateClear(Wt, { D: itemInfo.plateD }, /^(hand|thumb|forearm)_/);
  if (mode === 'dumbbell') { const c = inFrame(Wt, 'spine_t6', item.attach.offset), ax = dirIn(Wt, 'spine_t6', item.params.axis); const seg = (a, b, r) => EQ.segmentClear(Wt, V.add(c, V.scale(ax, a)), V.add(c, V.scale(ax, b)), r, { skip: /^(hand|thumb)_/, n: 6 });
    const parts = [seg(-15, -8, 5.5), seg(8, 15, 5.5), seg(-8, 8, 1.8)]; const worst = parts.reduce((m, v) => (v.d < m.d ? v : m)); itemInfo.dbClear = { d: r1(worst.d), id: worst.id }; itemInfo.dbLow = r1(Math.min(...[-1, 1].map((s) => V.add(c, V.scale(ax, 11 * s))[1])) - 5.5); }
  const forearms = EQ.segmentClear ? null : null;
  const trunkFromLeg = (W) => V.angle(V.sub(W.neck_c7.p, W.pelvis.p), d);
  const set = H.setKin(ex);
  set('Hip flexion', 'setup', `${dg(poses.top.ch.hip_r.flex)} (body in one line along the ${ANGLE}° bench)`); set('Hip flexion', 'peak', `${dg(poses.bottom.ch.hip_r.flex)} at the bottom`);
  set('Lumbar flexion', 'setup', opt.ext ? `0°, then about ${opt.ext}° of hip extension past the line at the top` : '0° (neutral, no arching past the line)'); set('Lumbar flexion', 'peak', `${dg(SP[0] + SP[1])} (L5 and T12 segments) at the bottom`);
  set('Trunk to the leg line', 'setup', dg(trunkFromLeg(Wt))); set('Trunk to the leg line', 'peak', `${dg(trunkFromLeg(Wbot))} (trunk ${dg(V.angle(V.sub(Wbot.neck_c7.p, Wbot.pelvis.p), [0, -1, 0]))} from straight down)`);
  set('Hip pad', 'setup', `Pad top edge ${HIPGAP} cm below the hip joints along the leg line; thighs on the pad`); set('Hip pad', 'peak', `Hip joints move ≤${r1(pr.hipDrift)} cm; thigh-to-pad gap ${r1(pr.thigh[0])} to ${r1(pr.thigh[1])} cm`);
  set('Arms', 'setup', opt.armsText || 'Crossed on the chest'); set('Arms', 'peak', 'Fixed to the chest through the rep');
  ex.checks.measure = { name: 'hipFlexion', min: Math.floor(HMAX - 3), max: Math.ceil(HMAX + 3) };
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify({ params: hb.prop.params, armErr, hipDrift: r1(pr.hipDrift), thigh: pr.thigh.map(r1), body: pr.body, low: r1(pr.low), slide: rep.slide, w: pr.w.map(r1), ...itemInfo })}`);
  fail(id, [[rep.slide <= 0.05, 'planted feet slide'], [pr.low >= 1, `body near the floor (${r1(pr.low)})`], [pr.body.d >= -1.5, `body into the bench ${JSON.stringify(pr.body)}`],
    [pr.thigh[0] >= -1.2 && pr.thigh[1] <= 1.5, `thighs off the pad ${pr.thigh.map(r1)}`], [pr.hipDrift <= 1, 'hips move'], [armErr < 1, `hands off target ${armErr}`],
    [mode !== 'plate' || pr.w[1] - pr.w[0] < 1, 'plate grip width drifts'], [mode !== 'plate' || itemInfo.chestGap.d > -1.5, `plate into the chest ${JSON.stringify(itemInfo.chestGap)}`],
    [mode !== 'dumbbell' || itemInfo.dbClear.d > -1.5, `dumbbell into the body ${JSON.stringify(itemInfo.dbClear)}`]]);
  return ex;
}



module.exports = { hyperX };
