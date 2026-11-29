// Batch 8 package b8-03 helpers (own file; reuses other families by import, never by editing them).
//  - standCurl(meta, opt): standing cable curl at a low pulley with the upper arms held still (b5-cablearms curlKeys
//    logic with a free grip axis and palm), straight bar or V-bar, underhand / overhand / angled grip. Bilateral.
const L = require('../lib');
const { V, r1, clone } = L;
const H = require('./hips');
const F = require('./b3-shoulders');
const EQ = require('./equip');
const C = require('./eq-cable');
const B = require('./b5-cablearms');

const DEG = Math.PI / 180;
// palm direction: grip 'under' (palm forward when the forearm hangs, up as it rises), 'over' (the opposite), or a number:
// degrees the palm turns from 'under' toward the midline about the forearm (V-bar ~ 45-60).
function palmFor(grip, uaFwd, flex) {
  const p = B.palmUp(uaFwd, flex);
  if (grip === 'under') return p;
  if (grip === 'over') return V.scale(p, -1);
  const a = grip * DEG; return V.norm(V.add(V.scale(p, Math.cos(a)), [0, 0, -Math.sin(a)]));
}
function curlKeys(base, contacts, { uaFwd, gz, flexes, grip, mid = 70, guess = null }) {
  const W0 = L.fk(base, contacts), E = B.elbowAt(W0, uaFwd);
  const g0 = guess || { plane: 20, elev: 8, axial: -15, pron: grip === 'over' ? 160 : typeof grip === 'number' ? 60 : 2, flex: mid };
  const ax = typeof grip === 'number' ? null : [0, 0, 1];
  const spec = (flex, extra) => Object.assign({ gripZ: gz, palm: palmFor(grip, uaFwd, flex), wPalm: 4, wDev: 0.03 }, ax ? { axis: ax } : {}, extra);
  const m = C.armR(base, contacts, spec(mid, { flex: mid, elbow: E, guess: g0, axialRef: g0.axial, wAxial: 0.3 }));
  const poses = {}, err = { mid: m.__err };
  const names = Object.keys(flexes).sort((a, b) => flexes[a] - flexes[b]);
  const up = names.filter((n) => flexes[n] >= mid), down = names.filter((n) => flexes[n] < mid).reverse();
  for (const list of [up, down]) {
    let g = C.guessOf(m);
    for (const name of list) {
      const flex = flexes[name];
      const p = C.armR(base, contacts, spec(flex, { flex, lockUA: true, guess: { ...g, flex }, axialRef: g.axial, wAxial: 0.05 }));
      err[name] = p.__err; g = C.guessOf(p); poses[name] = p;
    }
  }
  return { poses, err, elbow: E };
}
// opt: { id, uaFwd (upper arm forward of vertical, deg), gz (grip half width at the hand), grip, barHalf (attachment
//   half length for clearance), attachment: 'bar' | 'vbar', top (top elbow flex), margin, anchorDX, label }
function standCurl(meta, opt) {
  const { id, uaFwd = 4, gz = 19, grip = 'under', barHalf = 25, top = 132, margin = 1.0, anchorDX = 55 } = opt;
  const st = F.standing({ stance: 12, knee: 5 });
  const base = clone(st.pose);
  base.ch.sc_r = { protract: 0, elevate: -2 }; base.ch.sc_l = clone(base.ch.sc_r);
  base.ch.neck_c7 = { rot: 0, flex: 0 }; base.ch.head_c1 = { rot: 0, flex: 4 };
  const solve = (flexes) => { const r = curlKeys(base, st.contacts, { uaFwd, gz, flexes, grip }); for (const k in r.poses) C.mirrorArm(r.poses[k]); return r; };
  let lo = 0, hi = 50;
  for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2, r = solve({ b: m }); if (B.barClear(L.fk(r.poses.b, st.contacts), { half: barHalf }).d > margin) hi = m; else lo = m; }
  const BOTTOM = Math.max(opt.minBottom || 0, Math.ceil(hi)), ft = [0.12, 0.3, 0.5, 0.7, 0.87];
  const FLEX = { bottom: BOTTOM, top };
  ft.forEach((f, i) => { FLEX[`c${i + 1}`] = BOTTOM + (top - BOTTOM) * f; });
  const { poses, err, elbow } = solve(FLEX);
  for (const k in poses) delete poses[k].__err;
  poses.squeeze = clone(poses.top); for (const s of ['r', 'l']) poses.squeeze.ch[`wrist_${s}`].flex = r1(poses.squeeze.ch[`wrist_${s}`].flex + (grip === 'over' ? -3 : 4));
  const ph = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, p])), D = meta.timeline.duration;
  const up = ['c1', 'c2', 'c3', 'c4', 'c5'];
  const tu = (f) => r1(100 * (ph.curl.start + (ph.curl.end - ph.curl.start) * f)) / 100, td = (f) => r1(100 * (ph.lower.start + (ph.lower.end - ph.lower.start) * f)) / 100;
  const keyframes = [{ t: 0, pose: 'bottom' }, { t: ph.curl.start, pose: 'bottom' }, ...up.map((n, i) => ({ t: tu(ft[i]), pose: n })), { t: ph.top.start, pose: 'top' }, { t: ph.top.end, pose: 'squeeze' },
    ...up.slice().reverse().map((n, i) => ({ t: td(ft[i]), pose: n })), { t: ph.reset.start, pose: 'bottom' }, { t: D, pose: 'bottom' }];
  const ex = H.module_(meta, st.contacts, poses, keyframes);
  const Wb = L.fk(poses.bottom, st.contacts), Wt = L.fk(poses.top, st.contacts), bb = EQ.barAt(Wb);
  const ANCHOR = [r1(bb.c[0] + anchorDX), 14, 0];
  ex.props = [EQ.cableTower(ANCHOR), { id: 'bar', kind: 'cable', attachment: 'bar', size: [2 * barHalf, 3, 3], anchor: ANCHOR, attach: { joint: 'wrist_r', with: 'wrist_l' } }];
  const rep = C.scan(ex, { line: (W) => [ANCHOR, EQ.attachPoint(W, { two: true })] });
  let barClr = { d: 1e9 }, drift = 0;
  H.loopReport(ex, { probe: (W, pz, t) => {
    const c = B.barClear(W, { half: barHalf }); if (c.d < barClr.d) barClr = { d: +c.d.toFixed(2), id: c.id, t: +t.toFixed(2) };
    drift = Math.max(drift, V.len(V.sub(W.elbow_r.p, Wb.elbow_r.p)), V.len(V.sub(W.elbow_l.p, Wb.elbow_l.p)));
  } });
  C.gate(id, rep, { minLine: 1 });
  C.limits(poses);
  if (barClr.d < 0) { console.error(`FAIL ${id}: bar into the body ${JSON.stringify(barClr)}`); process.exitCode = 1; }
  if (drift > 0.04) { console.error(`FAIL ${id}: elbows move ${drift.toFixed(3)} cm`); process.exitCode = 1; }
  const set = H.setKin(ex), d = (v) => `≈${Math.round(v)}°`;
  const uaAng = V.angle(V.sub(Wt.elbow_r.p, Wt.shoulder_r.p), [0, -1, 0]);
  set('Elbow flexion', 'setup', `${d(C.elbowAng(Wb))} (${opt.attachment === 'vbar' ? 'handle' : 'bar'} just in front of the thighs)`); set('Elbow flexion', 'peak', `${d(C.elbowAng(Wt))} at the top (range ${d(C.elbowAng(Wt) - C.elbowAng(Wb))})`);
  set('Upper arm', 'setup', `${d(uaAng)} from vertical, elbows at the sides`); set('Upper arm', 'peak', `Unchanged (elbows move ${drift.toFixed(2)} cm over the loop)`);
  set('Grip', 'setup', `${opt.label || 'Grip'}, ${Math.round(bb.width)} cm between the hands`); set('Grip', 'peak', `Unchanged (${rep.gripWidth.join('-')} cm)`);
  set('Cable', 'setup', `Low pulley ${Math.round(ANCHOR[0] - bb.c[0])} cm in front of the ${opt.attachment === 'vbar' ? 'handle' : 'bar'}, ${ANCHOR[1]} cm high`); set('Cable', 'peak', `Clear of the body by at least ${rep.line.d} cm; attachment clear by ${barClr.d} cm`);
  const p = meta.timeline.phases;
  set('Tempo', 'setup', `Arms down ${p[0].end} s`); set('Tempo', 'peak', `${r1(p[1].end - p[1].start)} s up, ${r1(p[2].end - p[2].start)} s squeeze, ${r1(p[3].end - p[3].start)} s down`);
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  bottom ${BOTTOM} err ${JSON.stringify(err)}\n  ${JSON.stringify(rep)} barClear ${JSON.stringify(barClr)} drift ${drift.toFixed(3)}`);
  return { ex, rep, poses };
}

module.exports = { standCurl, palmFor, curlKeys };

/* ---------------- standing two-handle cable press (pulleys behind, one per hand) ---------------- */
// opt: { id, anchor (right pulley [x, y, z]), lean, G0f (W0, S) -> right grip at the chest, G1f (W0, S) -> right grip
//   extended, palm [x,y,z] | (k) => vec, axis, elbow0 (W0, S) -> elbow hint at the chest, guess, N, minGap, rows (W0..) }
function standPress(meta, opt) {
  const K = require('./b7-06'), Bp = require('./b5-cablepull');
  const st = F.standing({ stance: 14, knee: 10, lean: opt.lean ?? 10 });
  const base = clone(st.pose);
  base.ch.sc_r = { protract: 0, elevate: -2 }; base.ch.sc_l = clone(base.ch.sc_r);
  base.ch.neck_c7 = { rot: 0, flex: 0 }; base.ch.head_c1 = { rot: 0, flex: -4 };
  const trunkAt = (f, k) => { const p = clone(base); p.ch.sc_r = { protract: r1(-2 + 10 * k), elevate: -2 }; p.ch.sc_l = clone(p.ch.sc_r); return p; };
  const W0 = L.fk(base, st.contacts), S = W0.shoulder_r.p;
  const G0 = opt.G0f(W0, S), G1 = opt.G1f(W0, S), E0 = opt.elbow0(W0, S);
  const palm = typeof opt.palm === 'function' ? opt.palm : () => opt.palm;
  const rv = !!opt.reverse, kk = (k) => (rv ? 1 - k : k);
  const d0 = V.norm(V.sub(E0, S)), d1 = V.norm(V.sub(opt.elbow1 ? opt.elbow1(W0, S, G1) : G1, S));
  const sol = K.solveKeys({
    base, contacts: st.contacts, trunkAt: (f, k) => trunkAt(f, kk(k)), N: opt.N || 8, guess: (rv ? opt.guessEnd : opt.guess) || { plane: -20, elev: 50, axial: 10, pron: 90, flex: 130 },
    gripAt: (f, k) => Bp.lerpV(G0, G1, kk(k)), palmAt: (f, k) => palm(kk(k)), axis: opt.axis, wPalm: opt.wPalm ?? 2,
    elbowAt: (f, k, W) => V.add(W.shoulder_r.p, V.scale(V.norm(Bp.lerpV(d0, d1, kk(k))), L.UA)), wElbowAt: () => opt.wElbow ?? 0.5,
  });
  const keys = rv ? sol.keys.slice().reverse() : sol.keys, err = sol.err;
  const A = opt.anchor, AL = [A[0], A[1], -A[2]];
  const props = [K.tower(A, [-10, 12], 'tower_r'), K.tower(AL, [-10, -12], 'tower_l'), K.handle(A, 'r'), K.handle(AL, 'l')];
  const ex = K.assemble(meta, st.contacts, keys, props, { linear: true });
  const rep = K.check(opt.id, ex, { minLine: opt.minLine ?? 1, items: [K.handleClear('r', 3, /^(hand|thumb|forearm)_[rl]$/), K.handleClear('l', 3, /^(hand|thumb|forearm)_[rl]$/)], ...(opt.check || {}) });
  let gap = 1e9; for (const k of keys) { const W = L.fk(k, st.contacts); gap = Math.min(gap, V.len(V.sub(EQ.gripPoint(W, 'r').p, EQ.gripPoint(W, 'l').p))); }
  if (gap < (opt.minGap ?? 10)) { console.error(`FAIL ${opt.id}: grip points ${gap.toFixed(1)} cm apart`); process.exitCode = 1; }
  const Wb = L.fk(keys[0], st.contacts), Wt = L.fk(keys[keys.length - 1], st.contacts);
  if (opt.rows) K.fill(ex, opt.rows({ Wb, Wt, rep, K, A, S, gap, meta }));
  console.log(K.summary(meta.exercise.name, ex, rep), `gap ${gap.toFixed(1)}\n  err`, JSON.stringify(err));
  return { ex, rep, keys, st };
}
module.exports.standPress = standPress;

/* ---------------- standing plate-loaded T-bar row (hip hinge, lever pivot on the floor ahead) ---------------- */
// Hinged stance (b3-shoulders hinge: flat back, knees bent, feet planted) and the plate-loaded row lever (gear-g3m arcPress,
// type seated_row re-fitted: pivot low ahead, handles at the lever end). The handles ride the lever arc from the arms
// hanging (G1) to the row's turnaround (G0, trunk frame u/v/w from the shoulder). opt: { trunk, knee, grip: 'neutral' |
// 'under' | 'over', GZ, G0 [u, v, w], drop, ahead, radius, side, g0, g1, elbow0 [u, v, w], NK, sc (scapula keys) }
function standTbar(meta, opt = {}) {
  const G3 = require('./gear-g3m');
  const hb = F.hinge({ stance: opt.stance ?? 16, knee: opt.knee ?? 25, trunk: opt.trunk ?? 40 });
  const body = clone(hb.pose);
  body.ch.neck_c7 = { rot: 0, flex: opt.neck ?? -14 }; body.ch.head_c1 = { rot: 0, flex: opt.head ?? -12 };
  body.ch.sc_r = { protract: 4, elevate: 0 }; body.ch.sc_l = clone(body.ch.sc_r);
  const along = (S, Fr, u, v, w) => V.add(V.add(V.add(S, V.scale(Fr.u, u)), V.scale(Fr.v, v)), V.scale(Fr.w, w)).map(r1);
  const grip = opt.grip ?? 'neutral', GZ = opt.GZ ?? 3, g0 = opt.G0 || [-17, 0, GZ], e0 = opt.elbow0 || [-0.55, -0.75, 0.35];
  const palm = grip === 'neutral' ? [0, 0, -1] : grip === 'over' ? [-1, 0, 0] : [1, 0, 0], pr = grip === 'neutral' ? 90 : grip === 'over' ? 170 : 5;
  const RR = G3.arcPress(meta, {
    type: 'seated_row', seq: true, NK: opt.NK ?? 12, ease: (f) => f, keepHead: true,
    params: { arms: 'split', endRot: grip === 'neutral' ? [-90, 70, 0] : [0, 0, 0], endSize: [12, 1.6], pads: [], seat: null, back: null, load: 'plates', plateAt: opt.plateAt ?? 0.6 },
    base: () => ({ pose: body, contacts: hb.contacts, planted: ['leg_r', 'leg_l'], props: [] }),
    arc: (W0, S, Fr) => ({ G0: along(S, Fr, g0[0], g0[1], g0[2]), G1: [r1(S[0] + (opt.ahead ?? 3)), r1(S[1] - (opt.drop ?? 50)), r1(S[2] + GZ)], radius: opt.radius ?? 110, side: opt.side ?? 1, ...(opt.pivot ? { pivot: [r1(S[0] + opt.pivot[0]), opt.pivot[1], 0] } : {}) }),
    palm: () => (opt.palm || palm), wPalm: opt.wPalm ?? 1,
    g0: opt.g0 || { plane: 40, elev: 30, axial: 30, pron: pr, flex: 100 }, g1: opt.g1 || { plane: 80, elev: 60, axial: 0, pron: pr, flex: 8 },
    elbow0: (W0, S, Fr) => V.add(S, V.scale(V.norm(V.add(V.scale(Fr.u, e0[0]), V.add(V.scale(Fr.v, e0[1]), V.scale(Fr.w, e0[2])))), L.UA)),
    elbow1: (W0, S) => V.add(S, V.scale([0.05, -1, 0.06], L.UA)),
    maxOffArc: opt.maxOffArc ?? 0.8, partSkip: {},
  });
  return Object.assign(RR, { ANG: opt.trunk ?? 40, hb });
}
module.exports.standTbar = standTbar;

/* ---------------- backward sled push (facing the sled, hands on its poles, walking backward) ---------------- */
// gear-g3lower sledWalk with the walk played backward in time (as its 'drag' style) but the push-style sled: the hands
// hold the upright poles at a constant height a fixed distance ahead of the shoulders and the sled follows them, so the
// sled moves backward with the athlete. opt as sledWalk: { step, period, pitch, knee, fwd, handY, out }.
function sledBack(id, opt = {}) {
  const G = require('./gear-g3lower'), P = require('./b4-power'), GL = require('./gear-lever');
  const meta = require(`../meta/${id}.json`);
  const Fm = P.makeFamily({ toe: 6, half: 10 });
  const { keys: gk, travel } = P.gait(Fm, { step: opt.step ?? 40, period: opt.period ?? 0.62, knee: opt.knee ?? 30, pitch: opt.pitch ?? -10, sc: { protract: 6, elevate: 2 }, lift: opt.lift ?? 6 });
  const HY = opt.handY, FWD = opt.fwd ?? 40;
  const arm = { w: (W) => [W.shoulder_r.p[0] + FWD, HY, W.shoulder_r.p[2] + (opt.out ?? 1)], elbow: (W) => V.add(W.shoulder_r.p, V.scale(V.norm([FWD, HY - W.shoulder_r.p[1], 6]), L.UA)), thumb: [0, 1, 0], elbowW: 0.4 };
  const keys = gk.map((k) => Object.assign(k, { arm }));
  keys.splice(1, 0, { same: 'stand', t: 0.6 });
  keys.push({ same: 'end', t: +(keys[keys.length - 1].t + 0.6).toFixed(3) });
  let { poses, keyframes } = P.chain(Fm, keys);
  const D = keyframes[keyframes.length - 1].t;
  keyframes = keyframes.map((k) => ({ t: +(D - k.t).toFixed(3), pose: k.pose })).reverse();
  for (const k in poses) delete poses[k].__spec;
  const ex = H.module_(meta, Fm.contacts, poses, keyframes);
  const walkStart = +(D - keys[keys.length - 2].t).toFixed(3), walkEnd = +(D - 0.6).toFixed(3);
  ex.timeline = Object.assign({}, ex.timeline, { duration: D, phases: [Object.assign({}, meta.timeline.phases[0], { start: 0, end: walkStart }), Object.assign({}, meta.timeline.phases[1], { start: walkStart, end: walkEnd }), Object.assign({}, meta.timeline.phases[2], { start: walkEnd, end: D })] });
  const sc = (lv) => lv.map(([t, v]) => [+(t * D / meta.timeline.duration).toFixed(3), v]);
  ex.activation = Object.fromEntries(Object.entries(meta.activation).map(([m, c]) => [m, sc(c)]));
  const W0 = L.fk(poses[keyframes[0].pose], Fm.contacts), g0 = V.scale(V.add(EQ.gripPoint(W0, 'r', 'handle').p, EQ.gripPoint(W0, 'l', 'handle').p), 0.5);
  const S = G.sled('power_sled', { o: [r1(g0[0]), r1(g0[1])], range: [-400, 400], sled: { style: 'push' }, follow: { grip: 'handle', side: 'both' }, dirDeg: 0 });
  S.prop.size = [2 * (g0[0] + 120), 120, 90];
  ex.props = [S.prop, ...GL.handProps()];
  const rep = G.sledTrack(ex, S, { planted: ['leg_r', 'leg_l'], skip: { car: /^(hand|thumb|forearm)_/ } });
  const lr = Fm.report(ex), set = H.setKin(ex), Wm = L.fk(poses.k2swing || poses[keyframes[Math.floor(keyframes.length / 2)].pose], Fm.contacts), d = (v) => `≈${Math.round(v)}°`;
  set('Step length', 'setup', 'Feet together'); set('Step length', 'peak', `${opt.step ?? 40} cm steps backward, ${travel} cm per loop`);
  set('Cadence', 'setup', `${opt.period ?? 0.62} s per step`); set('Cadence', 'peak', `≈${Math.round(60 / (opt.period ?? 0.62))} steps per minute`);
  set('Body lean', 'setup', `${d(P.trunkLean(W0))} from vertical`); set('Body lean', 'peak', `${d(P.trunkLean(Wm))} mid-step; knees ${d(H.kneeOf(Wm, 'r'))}`);
  set('Sled', 'setup', `Hands on the poles ${r1(g0[1])} cm high, ${FWD} cm ahead of the shoulders`); set('Sled', 'peak', `Sled travels ${r1(rep.sled.travel[1] - rep.sled.travel[0])} cm; hands within ${rep.sled.offLine} cm of the pole line`);
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)} (${keyframes.length} keys, ${D} s)\n  ${JSON.stringify({ floor: rep.floor, slide: rep.slide, sled: rep.sled, lr })}`);
  G.sledGate(id, rep, { maxOff: 1.0, minCar: -1.0 });
  if (lr.slide > 0.05) { console.error('FAIL: planted feet slide'); process.exitCode = 1; }
  return { ex, S, rep };
}
module.exports.sledBack = sledBack;
