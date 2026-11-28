// Batch 7, package b7-22: dipsX(), a copy of g3-benches.dips() (generalized from author-triceps-dip.js) with one extra
// option, dx0: the shoulders already this far forward of the hands at the top (planche dip). Copied, not edited, so the
// shared family stays untouched.
const L = require('../lib');
const { R, V, Q, r1, clone } = L;
const H = require('./hips');
const GB = require('./gear-benches');
const GBR = require('./gear-bars');
const EQ = require('./equip');
const D = require('./dumbbell');
const GA = require('./gear-attach');
const B = require('./b3-back');

const ENV = (k, d) => +(process.env[k] ?? d);
const dg = (v) => `≈${Math.round(v)}°`;
function fail(id, list) {
  const f = list.filter(([ok]) => !ok).map(([, m]) => m);
  if (f.length) { console.error(`FAIL ${id}: ${f.join('; ')}`); process.exitCode = 1; }
}
// world point from an offset in a joint's frame
const inFrame = (W, j, off) => V.add(W[j].p, Q.rot(W[j].q, off));
const T3 = require('./b3-triceps');
function dipsX(meta, opt = {}) {
  const id = meta.exercise.id, assist = opt.assist || null;
  const params = Object.assign({ barH: opt.barH ?? 125, gap: opt.gap ?? 52 }, opt.params || {});
  const ds0 = GB.dipStation({ x: 0, params });
  const hands = GB.dipHands(ds0, { x: 0, tilt: opt.tilt ?? 35, pole: opt.pole ?? 0.5 });
  const HAND = { r: hands.r.wrist, l: hands.l.wrist };
  const contacts = [hands.r.contact, hands.l.contact];
  const DX0 = opt.dx0 ?? 0, LEAN0 = opt.lean0 ?? 4, LEAN1 = opt.lean1 ?? 12, DX1 = opt.dx1 ?? 20, TOP_FLEX = 6;
  const SC = { protract: opt.protract ?? -6, elevate: -6 };
  const base = (() => {
    const p = L.POSES.standing().pose; delete p.ik;
    Object.assign(p.ch, { spine_l5: { rot: 0, flex: 2, latFlex: 0 }, spine_t12: { rot: 0, flex: opt.t12 ?? 2, latFlex: 0 }, spine_t6: { rot: 0, flex: opt.t6 ?? 0, latFlex: 0 }, neck_c7: { rot: 0, flex: 2 }, head_c1: { rot: 0, flex: 2 },
      sc_r: clone(SC), sc_l: clone(SC), hip_r: { flex: opt.hip ?? 12, abd: 3, rot: 0 }, hip_l: { flex: opt.hip ?? 12, abd: 3, rot: 0 }, knee_r: { flex: opt.knee ?? 80 }, knee_l: { flex: opt.knee ?? 80 },
      ankle_r: { dorsi: opt.ankle ?? -20 }, ankle_l: { dorsi: opt.ankle ?? -20 } });
    return p;
  })();
  const trunkLean = (W) => V.angle(V.sub(W.neck_c7.p, W.pelvis.p), [0, 1, 0]) * Math.sign(W.neck_c7.p[0] - W.pelvis.p[0]);
  function rootFor(shY, u) {
    const b = clone(base);
    if (opt.legsWorld) for (const sd of ['r', 'l']) b.ch[`hip_${sd}`].flex = r1(base.ch[`hip_${sd}`].flex + (LEAN1 - LEAN0) * u); // thighs keep their angle to the floor as the trunk leans
    return L.solvePose(b, ['root.pos.0', 'root.pos.1', 'root.rot.pitch'], [
      (W) => [(W.shoulder_r.p[0] - (HAND.r[0] + DX0 + (DX1 - DX0) * u)) * 3], (W) => [(trunkLean(W) - (LEAN0 + (LEAN1 - LEAN0) * u)) * 0.5], (W) => [(W.shoulder_r.p[1] - shY) * 3],
    ], { iters: 300 }).pose;
  }
  const GUESS = (s) => [{ [`shoulder_${s}`]: { plane: 0, elev: 5, axial: 0 }, [`elbow_${s}`]: { flex: 6 }, [`wrist_${s}`]: { pron: 90, flex: -30, dev: 0 } }, { [`shoulder_${s}`]: { plane: -40, elev: 50, axial: 30 }, [`elbow_${s}`]: { flex: 90 }, [`wrist_${s}`]: { pron: 90, flex: -40, dev: 0 } }];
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
  // assist props
  const Wt = L.fk(poses.top, contacts), Wb = L.fk(poses.bottom, contacts);
  const SHIN = [5.6, -6, 0]; // front of the shin just below the knee, knee frame
  let ds = ds0, extra = [], aInfo = {};
  if (assist === 'band') {
    const kx = r1((Wt.knee_r.p[0] + Wb.knee_r.p[0]) / 2), bars = ds0.points.bars;
    extra = ['r', 'l'].map((s) => ({ id: `band_${s}`, kind: 'band', color: '#3f7fd9', anchor: [kx, r1(bars[s].a[1] - bars[s].r), bars[s].a[2]], attach: { joint: `knee_${s}`, offset: SHIN } }));
    extra.push({ id: 'band_x', kind: 'band', color: '#3f7fd9', attach: { joint: 'knee_r', with: 'knee_l' } });
    aInfo = { bandX: kx };
  }
  if (assist === 'kneel') {
    // knee pad top under the shins: offset from the knees' midpoint (world cm) measured at the top pose
    const sh = (W, s) => inFrame(W, `knee_${s}`, [5.6, -14, 0]);
    const mid = (W) => V.scale(V.add(W.knee_r.p, W.knee_l.p), 0.5);
    const padY = (W) => Math.min(...['r', 'l'].map((s) => Math.min(...[-4, -10, -18].map((y) => inFrame(W, `knee_${s}`, [0, y, 0])[1] - 5.2))));
    const off = [-12, r1(padY(Wt) - mid(Wt)[1]), 0];
    params.assist = { padOff: off, padSize: [36, 4, 40], columnX: opt.columnX ?? -55 };
    ds = GB.dipStation({ x: 0, params });
    aInfo = { padOff: off, padTravel: r1(mid(Wt)[1] - mid(Wb)[1]) };
    // the shins must stay on the pad: lowest shin underside vs the pad top through the loop
    const tl = R.buildTimeline(ex); let g = [1e9, -1e9];
    for (let i = 0; i <= 100; i++) { const W = R.evalPose(L.rig, tl.pose((i / 100) * ex.timeline.duration), contacts), v = padY(W) - (mid(W)[1] + off[1]); g = [Math.min(g[0], v), Math.max(g[1], v)]; }
    aInfo.shinPadGap = g.map(r1);
  }
  ex.props = [ds.prop, ...extra];
  const pr = { body: { d: 1e9 }, feet: 1e9 };
  const rep = H.loopReport(ex, { planted: ['arm_r', 'arm_l'], probe: (W, pz, tt) => {
    const b = GB.bodyClear(W, ds0, { skip: /^(hand_|thumb_|forearm_)/ }); if (b.d < pr.body.d) pr.body = Object.assign(b, { t: +tt.toFixed(2) });
    pr.feet = Math.min(pr.feet, L.shapeMinY(W).y);
  } });
  const uaTilt = (W) => Math.asin(V.norm(V.sub(W.elbow_r.p, W.shoulder_r.p))[1]) / R.DEG;
  const set = H.setKin(ex);
  set('Elbow flexion', 'setup', `${dg(T3.elbowOf(Wt, 'r'))} (straight, not locked)`); set('Elbow flexion', 'peak', `${dg(T3.elbowOf(Wb, 'r'))} at the bottom`);
  set('Trunk lean', 'setup', `${dg(trunkLean(Wt))} forward of vertical`); set('Trunk lean', 'peak', `${dg(trunkLean(Wb))} at the bottom${opt.leanNote ? ' (' + opt.leanNote + ')' : ''}`);
  set('Upper arm angle to the floor', 'setup', `${dg(-uaTilt(Wt))} (arms straight down to the bars)`); set('Upper arm angle to the floor', 'peak', `${dg(Math.abs(uaTilt(Wb)))} at the bottom`);
  const travel = V.len(V.sub(Wt.pelvis.p, Wb.pelvis.p));
  set('Body travel', 'setup', `Shoulders ${Math.round(Wt.shoulder_r.p[1] - HAND.r[1])} cm above the wrists`); set('Body travel', 'peak', `${Math.round(travel)} cm down; feet stay ${r1(pr.feet)} cm or more off the floor`);
  if (opt.assistRow) { set(opt.assistRow[0], 'setup', opt.assistRow[1]); set(opt.assistRow[0], 'peak', opt.assistRow[2]); }
  ex.checks.measure = { name: 'rootTravel', min: Math.floor(travel - 2), max: Math.ceil(travel + 2) };
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify({ shTop, shBot, travel: r1(travel), elbow: [r1(T3.elbowOf(Wt, 'r')), r1(T3.elbowOf(Wb, 'r'))], lean: [r1(trunkLean(Wt)), r1(trunkLean(Wb))], uaTilt: r1(uaTilt(Wb)), armFit: +Math.max(...costs).toExponential(1), feet: r1(pr.feet), body: pr.body, slide: rep.slide, ...aInfo })}`);
  fail(id, [[rep.slide <= 0.05, 'planted hands slide'], [pr.feet >= 2, `feet near the floor (${r1(pr.feet)} cm)`], [pr.body.d >= -0.5, `body into the station ${JSON.stringify(pr.body)}`], [Math.max(...costs) <= 2, 'arm fit'], [!aInfo.shinPadGap || (aInfo.shinPadGap[0] > -1.2 && aInfo.shinPadGap[1] < 1.5), `shins off the knee pad ${aInfo.shinPadGap}`]]);
  return ex;
}

module.exports = { dipsX };
