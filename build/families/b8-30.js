// Batch 8 package b8-30: shared helpers for this package's authors, built on b7-06.js (writeMeta, assemble, check),
// eq-cable.js (armR right-arm solver) and b5-cablearms.js (curl geometry), without changing any of them.
//  - szBar(anchor, width, len): a cable bar drawn as an SZ (EZ) curl bar (gear plug-in src/gear/b8-30-szcable.js).
//  - curlKeys(base, contacts, opt): right-arm curl keys with the upper arm pinned, palm up (underhand) or down
//    (overhand / reverse grip), grip on a fixed z; mirrored to the left arm.
//  - standCurl(opt): a complete standing low-pulley bar curl (bottom = the lowest elbow angle at which the bar clears the
//    thighs), timeline from the meta's five phases, loop checks and kinematics rows.
const L = require('../lib');
const { V, r1, clone } = L;
const EQ = require('./equip');
const C = require('./eq-cable');
const K = require('./b7-06');
const B = require('./b5-cablearms');
const F = require('./b3-shoulders');

const DEG = Math.PI / 180;
const szBar = (anchor, width, len = 64, id = 'bar') => ({ id, kind: 'cable', attachment: 'bar', size: [len, 3, 3], anchor: anchor.slice(), attach: { joint: 'wrist_r', with: 'wrist_l' }, params: { style: 'b830_sz', width: +width.toFixed(1) } });

// palm direction for a curl (b5-cablearms palmUp), flipped for an overhand grip
const palmDir = (uaFwd, flex, over) => { const b = (uaFwd + flex) * DEG, p = [Math.cos(b), Math.sin(b), 0]; return over ? V.scale(p, -1) : p; };
function curlKeys(base, contacts, { uaFwd = 4, gz = 18, flexes, over = false, guess = null }) {
  const W0 = L.fk(base, contacts), a = uaFwd * DEG, E = V.add(W0.shoulder_r.p, V.scale([Math.sin(a), -Math.cos(a), 0], L.UA));
  const mid = 70, g0 = guess || (over ? { plane: 20, elev: 8, axial: -15, pron: 175, flex: mid } : { plane: 20, elev: 8, axial: -15, pron: 2, flex: mid });
  const m = C.armR(base, contacts, { flex: mid, elbow: E, gripZ: gz, axis: [0, 0, 1], palm: palmDir(uaFwd, mid, over), guess: g0, axialRef: g0.axial, wAxial: 0.3, wDev: 0.03 });
  const out = new Array(flexes.length), err = [];
  const order = flexes.map((f, i) => [f, i]);
  const up = order.filter(([f]) => f >= mid).sort((x, y) => x[0] - y[0]), down = order.filter(([f]) => f < mid).sort((x, y) => y[0] - x[0]);
  for (const list of [up, down]) {
    let g = C.guessOf(m);
    for (const [flex, i] of list) {
      const p = C.armR(base, contacts, { flex, lockUA: true, gripZ: gz, axis: [0, 0, 1], palm: palmDir(uaFwd, flex, over), guess: { ...g, flex }, axialRef: g.axial, wAxial: 0.05, wDev: 0.03 });
      err[i] = p.__err; g = C.guessOf(p); out[i] = K.mirrorArm(K.strip(p));
    }
  }
  return { keys: out, err, elbow: E };
}

// Standing low-pulley bar curl. opt: { meta, id, name, over, gz (grip half width), uaFwd, top (elbow flex at the top),
//   barLen, sz, anchorFwd, stance, rows(fill extra kin) }
function standCurl(opt) {
  const { meta, id } = opt, st = F.standing({ stance: opt.stance ?? 12, knee: 5 });
  const base = clone(st.pose); base.ch.sc_r = { protract: 0, elevate: -2 }; base.ch.sc_l = clone(base.ch.sc_r);
  base.ch.neck_c7 = { rot: 0, flex: 0 }; base.ch.head_c1 = { rot: 0, flex: 4 };
  const half = (opt.barLen ?? 56) / 2, top = opt.top ?? 132, solve = (fl) => curlKeys(base, st.contacts, { uaFwd: opt.uaFwd ?? 4, gz: opt.gz, flexes: fl, over: opt.over });
  let lo = 0, hi = 60;
  for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2, r = solve([m]); if (B.barClear(L.fk(r.keys[0], st.contacts), { half }).d > 1.0) hi = m; else lo = m; }
  const bottom = Math.max(opt.minBottom ?? 0, Math.ceil(hi)), N = 8, flexes = Array.from({ length: N + 1 }, (_, i) => bottom + (top - bottom) * i / N);
  const { keys, err } = solve(flexes);
  const W0 = L.fk(keys[0], st.contacts), b0 = EQ.barAt(W0), A = [r1(b0.c[0] + (opt.anchorFwd ?? 55)), 14, 0];
  const bar = opt.sz ? szBar(A, b0.width, 2 * half) : { id: 'bar', kind: 'cable', attachment: 'bar', size: [2 * half, 3, 3], anchor: A, attach: { joint: 'wrist_r', with: 'wrist_l' } };
  const ex = K.assemble(meta, st.contacts, keys, [K.tower(A, [-10, 0]), bar]);
  const rep = K.check(id, ex, { minLine: 1, width: true, items: [K.barClear(2 * half, 1.5)] });
  const Wb = L.fk(keys[0], st.contacts), Wt = L.fk(keys[N], st.contacts);
  K.fill(ex, Object.assign({
    'Elbow flexion': [`${K.deg(K.elbowAng(Wb))} (bar just in front of the thighs)`, `${K.deg(K.elbowAng(Wt))} at the top`],
    'Upper arm': [`${K.deg(V.angle(V.sub(Wb.elbow_r.p, Wb.shoulder_r.p), [0, -1, 0]))} from vertical, elbows at the sides`, `Unchanged (elbows move ${r1(V.len(V.sub(Wt.elbow_r.p, Wb.elbow_r.p)))} cm)`],
    Grip: [`${opt.over ? 'Overhand (palms down)' : 'Underhand (palms up)'}, ${Math.round(b0.width)} cm between the hands${opt.sz ? ' on the SZ bar' : ''}`, `Unchanged (${rep.width.join('-')} cm)`],
    Cable: [`Low pulley ${Math.round(A[0] - b0.c[0])} cm in front of the bar, ${A[1]} cm high`, `Clear of the body by at least ${Math.min(...Object.values(rep.lines).map((x) => x.d))} cm; bar ${rep.item.d} cm clear`],
    Tempo: K.tempoText(meta),
  }, opt.rows || {}));
  console.log(K.summary(opt.name || id, ex, rep), '\n  bottom', bottom, 'err', JSON.stringify(err.map((e) => e.cost)));
  return { ex, rep, keys, contacts: st.contacts };
}

module.exports = { szBar, curlKeys, palmDir, standCurl };

// Target-driven arm keys (b5-cablepull pullKeys through b7-06 solveKeys; eased positions, so the loop plays them with
// linear timing), assembled on the meta's five phases and checked (b7-06 check). opt: { meta, id, contacts, trunkAt,
// gripAt, elbowAt, wElbowAt, palmAt, axis, guess, N, mirror, props(keys) -> [], check: {...} }
function pullMod(o) {
  // reverse: solve from the peak back to the start (guess = the peak pose), then play forward
  const rv = !!o.reverse, fm = (fn) => (fn && rv ? (f, k, W, p) => fn(1 - f, 1 - k, W, p) : fn), km = (fn) => (fn && rv ? (k) => fn(1 - k) : fn);
  const s = K.solveKeys({ N: o.N ?? 10, contacts: o.contacts, base: o.base, trunkAt: fm(o.trunkAt), gripAt: fm(o.gripAt), elbowAt: fm(o.elbowAt) || null, wElbowAt: km(o.wElbowAt) || (() => 0.5), palmAt: fm(o.palmAt), axis: 'axis' in o ? o.axis : [0, 0, 1], guess: o.guess, mirror: o.mirror ?? true, wPalm: o.wPalm ?? 2, flexAt: km(o.flexAt) || null });
  const keys = rv ? s.keys.reverse() : s.keys, err = s.err;
  if (o.post) keys.forEach((k, i) => o.post(k, i / (keys.length - 1)));
  const ex = K.assemble(o.meta, o.contacts, keys, o.props(keys), { linear: true });
  const rep = K.check(o.id, ex, o.check || {});
  const worst = Math.max(...Object.values(err).map((e) => e.grip || 0));
  if (worst > (o.maxGripErr ?? 1.5)) { console.error(`FAIL ${o.id}: grip off target ${worst}`); process.exitCode = 1; }
  return { ex, rep, keys, err, worst };
}
module.exports.pullMod = pullMod;

// Standing T-bar row on a plate-loaded lever (prop kind 'lever_machine', type seated_row re-fitted: twin arms (one per
// side, moving together) from a floor pivot behind the athlete, running forward between the legs to the handles; plates on a horn near the handles; no seat,
// back or pads). Bent-over hinge base (b3-shoulders hinge), the handles ride the lever arc from the arms hanging (G0) to
// the end of the row (G1); right arm solved on the arc (gear-g3m arcPress), left mirrored. opt: { meta, trunk, knee,
// hz (half grip width), handles 'neutral' | 'over', G0 [dx, dy] and G1 [dx, dy] from the shoulder, elbow0 / elbow1 dirs,
// pivotBack (cm behind the heels), g0, g1, palm, NK }
function tbarRow(opt) {
  const G3 = require('./gear-g3m'), CH = require('./b3-chest');
  const hz = opt.hz, neutral = opt.handles === 'neutral';
  return G3.arcPress(opt.meta, {
    type: 'seated_row', seq: true, keepHead: true, NK: opt.NK ?? 12,
    params: { arms: 'split', endKind: 'handles', endSize: neutral ? [14, 1.8] : [16, 1.8], endRot: neutral ? [0, 90, 0] : [0, 0, 0], seat: null, back: null, pads: [], load: 'plates', stack: null, plateAt: opt.plateAt ?? 0.3 },
    base: () => { const b = F.hinge({ stance: opt.stance ?? 20, knee: opt.knee ?? 25, trunk: opt.trunk ?? 40 }); return { pose: b.pose, contacts: b.contacts, planted: ['leg_r', 'leg_l'], props: [] }; },
    arc: (W0, S) => {
      // the floor pivot (10 cm high) equidistant from both handle positions, so the arc passes through both
      const G0 = [r1(S[0] + opt.G0[0]), r1(S[1] + opt.G0[1]), hz], G1 = [r1(S[0] + opt.G1[0]), r1(S[1] + opt.G1[1]), hz], y = 10;
      const x = ((G1[0] ** 2 - G0[0] ** 2) + ((y - G1[1]) ** 2 - (y - G0[1]) ** 2)) / (2 * (G1[0] - G0[0]));
      return { G0, G1, pivot: [r1(x), y, 0] };
    },
    range: (A1) => G3.rangeOf(0, A1, 3),
    palm: opt.palm || (() => (neutral ? [0, 0, -1] : [-1, 0, 0])), wPalm: 1.5,
    g0: opt.g0, g1: opt.g1,
    elbow0: (W0, S) => V.add(S, V.scale(V.norm(opt.elbow0), L.UA)),
    elbow1: (W0, S) => V.add(S, V.scale(V.norm(opt.elbow1), L.UA)),
    partSkip: { arm_r: /^(hand|thumb|forearm)_/, arm_l: /^(hand|thumb|forearm)_/ }, maxOffArc: 1.0,
  });
}
module.exports.tbarRow = tbarRow;

// A power sled standing still on the floor in front of the athlete (prop kind 'sled', type power_sled, range [0, 0] so it
// never slides): the push-pole stubs sit at the sled's front edge just off the floor; straps (gear-pack 'rings' props,
// style 'handle', the strap drawn from the anchor) run from the sled's front ring to the hands. frontX: the sled's front
// edge (cm, world x). Returns { props (sled + two straps), ring: anchors }.
function staticSled(frontX, { strapZ = 6, ringY = 18, sides = ['r', 'l'] } = {}) {
  const G = require('./gear-g3lower'), GB = require('./gear-bars');
  const S = G.sled('power_sled', { o: [r1(frontX - 10), 9], range: [0, 0], sled: { style: 'push' }, follow: { grip: 'handle', side: 'both' }, dirDeg: 0 });
  S.prop.size = [2 * (frontX + 110), 60, 90];
  const anchors = { r: [r1(frontX + 2), ringY, strapZ], l: [r1(frontX + 2), ringY, -strapZ] };
  return { props: [S.prop, ...GB.ringProps({ anchors, style: 'handle', sides })], anchors, S };
}
module.exports.staticSled = staticSled;

// Copy of gear-g3lower.js sledWalk (power sled walk, the forward gait played backward for a drag) with the arm key given
// by the author (opt.arm: { w (wrist target), elbow, thumb, elbowW } as b4-power handArm keys) instead of the long-arm
// default, and an opt.after(ex, info) hook to fill extra kinematics rows before the module is rewritten.
function sledWalkArms(id, opt = {}) {
  const { sled, sledTrack, sledGate } = require('./gear-g3lower');
  const P = require('./b4-power'), H = require('./hips'), GL = require('./gear-lever');
  const meta = require(`../meta/${id}.json`), drag = opt.style === 'drag';
  const F = P.makeFamily({ toe: 6, half: 10 });
  const { keys: gk, travel } = P.gait(F, { step: opt.step ?? 45, period: opt.period ?? 0.62, knee: opt.knee ?? 20, pitch: opt.pitch ?? -38, sc: drag ? { protract: -4, elevate: -2 } : { protract: 10, elevate: 4 }, lift: opt.lift ?? 6 });
  // hands: constant height, a fixed distance ahead of the right shoulder (out a little), thumbs up (push poles) or forward
  const HY = opt.handY, FWD = opt.fwd ?? 40;
  const arm = opt.arm || { w: (W) => [W.shoulder_r.p[0] + FWD, HY, W.shoulder_r.p[2] + (opt.out ?? 1)], elbow: (W) => V.add(W.shoulder_r.p, V.scale(V.norm([FWD, HY - W.shoulder_r.p[1], 4]), L.UA)), thumb: drag ? [1, 0, 0] : [0, 1, 0], elbowW: 0.4 };
  const keys = gk.map((k) => Object.assign(k, { arm }));
  keys.splice(1, 0, { same: 'stand', t: 0.6 });
  keys.push({ same: 'end', t: +(keys[keys.length - 1].t + 0.6).toFixed(3) });
  let { poses, keyframes } = P.chain(F, keys);
  const D = keyframes[keyframes.length - 1].t;
  if (drag) keyframes = keyframes.map((k) => ({ t: +(D - k.t).toFixed(3), pose: k.pose })).reverse();
  for (const k in poses) delete poses[k].__spec;
  const ex = H.module_(meta, F.contacts, poses, keyframes);
  const walkStart = drag ? +(D - keys[keys.length - 2].t).toFixed(3) : 0.6, walkEnd = drag ? +(D - 0.6).toFixed(3) : keys[keys.length - 2].t;
  ex.timeline = Object.assign({}, ex.timeline, { duration: D, phases: [Object.assign({}, meta.timeline.phases[0], { start: 0, end: walkStart }), Object.assign({}, meta.timeline.phases[1], { start: walkStart, end: walkEnd }), Object.assign({}, meta.timeline.phases[2], { start: walkEnd, end: D })] });
  const sc = (lv) => lv.map(([t, v]) => [+(t * D / meta.timeline.duration).toFixed(3), v]);
  ex.activation = Object.fromEntries(Object.entries(meta.activation).map(([m, c]) => [m, sc(c)]));
  // the sled: carriage origin at the hands' midpoint at t = 0, following the hands along X
  const W0 = L.fk(poses[keyframes[0].pose], F.contacts), g0 = V.scale(V.add(EQ.gripPoint(W0, 'r', 'handle').p, EQ.gripPoint(W0, 'l', 'handle').p), 0.5);
  const S = sled('power_sled', { o: [r1(g0[0]), r1(g0[1])], range: [-400, 400], sled: { style: drag ? 'drag' : 'push' }, follow: { grip: 'handle', side: 'both' }, dirDeg: 0 });
  S.prop.size = drag ? [2 * (g0[0] + 230), 90, 90] : [2 * (g0[0] + 120), 120, 90]; // viewer framing: the sled's reach in front of the hands
  ex.props = [S.prop, ...GL.handProps()];
  const rep = sledTrack(ex, S, { planted: ['leg_r', 'leg_l'], skip: { car: /^(hand|thumb|forearm)_/ } });
  const jump = P.jumps(ex), lr = F.report(ex), set = H.setKin(ex), Wm = L.fk(poses.k2swing || poses[keyframes[Math.floor(keyframes.length / 2)].pose], F.contacts), d = (v) => `≈${Math.round(v)}°`;
  set('Step length', 'setup', 'Feet together'); set('Step length', 'peak', `${opt.step ?? 45} cm steps, ${travel} cm per loop${drag ? ' (backward)' : ''}`);
  set('Cadence', 'setup', `${opt.period ?? 0.62} s per step`); set('Cadence', 'peak', `≈${Math.round(60 / (opt.period ?? 0.62))} steps per minute`);
  set('Body lean', 'setup', `${d(P.trunkLean(W0))} from vertical`); set('Body lean', 'peak', `${d(P.trunkLean(Wm))} mid-step; knees ${d(H.kneeOf(Wm, 'r'))}`);
  set('Sled', 'setup', `Hands ${r1(g0[1])} cm high, ${r1(g0[0] - W0.shoulder_r.p[0])} cm ahead of the shoulders`); set('Sled', 'peak', `Sled travels ${r1(rep.sled.travel[1] - rep.sled.travel[0])} cm; hands within ${rep.sled.offLine} cm of the handle line`);
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)} (${keyframes.length} keys, ${D} s)\n  ${JSON.stringify({ floor: rep.floor, slide: rep.slide, sled: rep.sled, lr, jump })}`);
  sledGate(id, rep, { maxOff: 1.0, minCar: -1.0 });
  if (lr.slide > 0.05) { console.error('FAIL: planted feet slide'); process.exitCode = 1; }
  if (opt.after) opt.after(ex, { W0, Wm, poses, contacts: F.contacts });
  console.log(`  rewrote ${L.write(ex)}`);
  return { ex, S, rep };
}
module.exports.sledWalkArms = sledWalkArms;
