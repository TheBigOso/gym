// Batch 8, package b8-40: shared helpers for the package's authors. Builds on b5-bbpress.js (lyingPress), b6-01.js
// (pressPath with the hand orientation as an option), b7-11.js (benchFinish, fail), b3-chest.js, barbell.js, equip.js,
// hips.js, b4-floorpush.js and gear-benches.js without changing them.
//  - boardPress(meta, { boards, thick }): flat barbell bench press stopping on a stack of 2x6 boards resting along the
//    lower breastbone (a box prop on the chest; the torso does not move, so the board stays put).
//  - declineBase(): the smith-decline-bench-press lying base (20-degree decline bench, feet under the roller) as a
//    lyingPress `base` ({ B, base, contacts, foot }).
//  - floorBase(): the floor-press lying base (b4-floorpush lieFloor) as a lyingPress `base`.
const L = require('../lib');
const { V, r1, clone } = L;
const EQ = require('./equip');
const BB = require('./barbell');
const P5 = require('./b5-bbpress');
const K = require('./b7-11');

// box props from a centre and size (oriented with the world axes)
const box = (id, c, s, color) => Object.assign({ id, kind: 'box', center: c.map(r1), size: s.map(r1) }, color ? { color } : {});

function boardPress(meta, { boards, thick = 3.8, GW = 78 }) {
  const H = r1(boards * thick), LEN = 28, WID = 14;
  // first pass: where the bar touches the chest (bottomDX 16 cm toward the feet from the shoulder joints)
  const P0 = P5.lyingPress(meta, { GW, bottomDX: 16, flare: 50, dip: 35, foreW: 1.2, wristBot: -20, wristTop: -10, touch: 0.5, n: 4 });
  const W0 = P0.W0, xb = P0.cb[0];
  // boards along the breastbone (long side along x), resting on the highest chest point under them
  let low = 0; for (let k = -4; k <= 4; k++) low = Math.max(low, BB.chestTop(W0, xb + (k / 4) * (LEN / 2)));
  // chestTop is the bar-shaft clearance height: the board bottom sits shaftR lower (on the skin)
  const bottom = r1(low - EQ.BAR.shaftR + 0.3), top = r1(bottom + H);
  const touch = r1(top + EQ.BAR.shaftR + 0.2 - BB.chestTop(W0, xb));
  const P = P5.lyingPress(meta, { GW, bottomDX: 16, flare: 50, dip: 35, foreW: 1.2, wristBot: -20, wristTop: -10, touch, settleDY: 0.2 });
  const boardsProp = box('boards', [xb, bottom + H / 2, 0], [LEN, H, WID], '#b08850');
  K.benchFinish(meta, P, { GW, minBody: -0.5, props: (Px) => [P5.stands(Px.W0, Px.ct).prop, boardsProp], rows: (set) => {
    set('Board height', 'setup', `${boards} boards, ${H} cm stack on the lower breastbone (top ${top} cm above the floor)`);
    set('Board height', 'peak', `The bar pauses on the boards ${r1(P.cb[1] - BB.chestTop(P.W0, xb))} cm above where it would touch the chest`);
  } });
  return P;
}

module.exports = { box, boardPress };

/* ---------------- floor press base ---------------- */
// lieFloor (supine on the mat, knees bent, feet planted) wrapped as a pressPath / lyingPress base
function floorBase() {
  const FP = require('./b4-floorpush');
  const { base, contacts, foot } = FP.lieFloor();
  return { B: { prop: null, top: 0 }, base, contacts, foot };
}
module.exports.floorBase = floorBase;

/* ---------------- decline bench base ---------------- */
// The smith-decline-bench-press lying base: flat lie (b4-core2 lie, core-a plantFeet) moved onto a 20-degree decline board
// (gear-benches boardFrame), head at the low end, the roller fitted over the insteps. Returns a lyingPress base.
function declineBase({ ANGLE = 20, ANK_X = -26, KNEE = 88 } = {}) {
  const CA = require('./core-a'), M = require('./b4-core2'), GB = require('./gear-benches');
  const lie0 = M.lie({ kneeFlex: 90, headRest: 'none' });
  lie0.ch.sc_r = { protract: -6, elevate: -2 }; lie0.ch.sc_l = clone(lie0.ch.sc_r);
  const FPl = CA.plantFeet(lie0, KNEE);
  const dx = ANK_X - FPl.targets.r[0];
  const flat = clone(FPl.pose); flat.root.pos[0] = r1(flat.root.pos[0] + dx); for (const k in flat.ik) flat.ik[k].target[0] = r1(flat.ik[k].target[0] + dx);
  const benchAt = (rollerAt, rollerUp) => GB.declineBench({ x: 0, params: { angle: ANGLE, rollerAt, rollerUp } });
  const frame = GB.boardFrame(benchAt(10, 13)), contacts = frame.contacts(FPl.contacts), base = frame.pose(flat);
  const W0 = L.fk(base, contacts);
  const rollerAt = r1(-(ANK_X + 7));
  const footGap = (db) => GB.bodyClear(W0, db, { skip: /^(?!foot_|toe|shank_|calf_)/, parts: /^pad[5-7]$/ }).d;
  let lo = 6, hi = 24; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (footGap(benchAt(rollerAt, m)) >= 0.3) hi = m; else lo = m; }
  const db = benchAt(rollerAt, r1(hi + 0.05));
  return { B: { prop: db.prop, top: r1(W0.pelvis.p[1]) }, base, contacts, foot: W0.ankle_r.p.map(r1), angle: ANGLE, bench: db };
}
module.exports.declineBase = declineBase;

/* ---------------- standing EZ-bar work ---------------- */
// Both hands on the EZ bar's cambers: the right grip point at g (z = half the grip width), the thumb-side axis turned
// `camber` degrees from the bar axis toward the palm (gear-bars.js ezHandAxes, generalised to an overhand grip where the
// thumb points inward), solved with barbell.js armsOnBar along that axis and mirrored to the left.
const G = require('./gear-bars');
function ezAxes(palm0, over, camber = G.EZ.camber) {
  // underhand: the thumb axis turns toward the palm (gear-bars ezHandAxes); overhand: away from it. Either way the camber
  // turns the hand toward neutral (thumbs up), which keeps the forearm inside its rotation range
  const c = Math.cos(camber * Math.PI / 180), s = Math.sin(camber * Math.PI / 180), Z = over ? [0, 0, -1] : [0, 0, 1], P = V.norm(palm0), k = over ? -1 : 1;
  return { thumb: V.norm(V.add(V.scale(Z, c), V.scale(P, k * s))), palm: V.norm(V.sub(V.scale(P, c), V.scale(Z, k * s))) };
}
function ezSolve(base, contacts, g, { palm0, over = true, elbow = null, elbowW = 1, guesses, camber = G.EZ.camber, extra = [], dirW = 1.5 }) {
  const ax = ezAxes(palm0, over, camber);
  const q = BB.armsOnBar(base, g, { palm: ax.palm, thumb: ax.thumb, ax: ax.thumb, elbow, elbowW, guesses, extra, dirW });
  delete q.__cost;
  const W = L.fk(q, contacts), ez = G.ezAt(W);
  q.__err = V.len(V.sub(G.handFrame(W, 'r', 'bar').p, g)); q.__kink = Math.abs(ez.camber - camber);
  return q;
}
// whole-loop EZ sweep: grip width, bar vs body (skip regex) and floor, planted feet slide, camber match
function ezSweep(ex, bar, { planted = ['leg_r', 'leg_l'], skip, n = 300, probe } = {}) {
  const tl = L.R.buildTimeline(ex), D = ex.timeline.duration, sw = { width: [1e9, -1e9], clear: { d: 1e9 }, floor: 1e9, barFloor: 1e9, slide: 0, kink: 0 };
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * D, pz = tl.pose(t), W = L.R.evalPose(L.rig, pz, ex.contacts), ez = G.ezAt(W);
    sw.width = [Math.min(sw.width[0], ez.width), Math.max(sw.width[1], ez.width)]; sw.kink = Math.max(sw.kink, Math.abs(ez.camber - (bar.params.camber ?? G.EZ.camber)));
    const c = G.ezClear(W, bar.params, skip); if (c.d < sw.clear.d) sw.clear = { ...c, t: +t.toFixed(2) };
    sw.barFloor = Math.min(sw.barFloor, G.ezMinY(W, bar.params));
    sw.floor = Math.min(sw.floor, L.shapeMinY(W).y);
    for (const id of planted) { const k = pz.ik && pz.ik[id]; if (!k) continue; const cc = ex.contacts.find((x) => x.id === id); sw.slide = Math.max(sw.slide, V.len(V.sub(W[cc.chain[2]].p, k.target))); }
    if (probe) probe(W, pz, t, sw);
  }
  sw.width = sw.width.map(r1); sw.clear.d = r1(sw.clear.d); sw.floor = r1(sw.floor); sw.barFloor = r1(sw.barFloor); sw.slide = +sw.slide.toFixed(3); sw.kink = r1(sw.kink);
  return sw;
}
// spine rotation (deg, + = upper trunk turns to the LEFT) split over the lumbar / lower and upper thoracic segments; the
// head turns a little less than the chest
function twist(p, deg, { neck = 0.25 } = {}) {
  const q = clone(p);
  for (const [j, f] of [['spine_l5', 0.1], ['spine_t12', 0.42], ['spine_t6', 0.48]]) q.ch[j] = Object.assign({ flex: 0, latFlex: 0 }, q.ch[j], { rot: r1(deg * f) });
  q.ch.neck_c7 = Object.assign({ flex: 0 }, q.ch.neck_c7, { rot: r1(-deg * neck) });
  return q;
}
// keyframes from a list of [t, poseName] with dense in-between names already in poses
const eased = (a, b, u) => +(a + (b - a) * (u * u * (3 - 2 * u))).toFixed(3);
Object.assign(module.exports, { G, ezAxes, ezSolve, ezSweep, twist, eased });

// Straight arms holding the EZ bar overhand (outer cambers) at elevation `a` deg in front (0 = hanging, 90 = shoulder
// height): the right grip point on the sagittal circle of the straight-arm reach at z = GW / 2. Returns a solver that
// keeps one continuous branch (seeded from the previous call).
function ezFront(base, contacts, GW, { flex = 6 } = {}) {
  const W0 = L.fk(base, contacts), S = W0.shoulder_r.p, Rr = BB.reachG(base, flex) - 0.3, rxy = Math.sqrt(Rr * Rr - (GW / 2 - S[2]) ** 2);
  const G0 = [[89, 17, 108, 6, 3], [88, 96, 109, 6, 3], [89, 17, 108, 6, 40], [88, 96, 109, 6, 40], [0, 10, 0, 6, 90], [10, 40, 0, 6, 90], [20, 80, 0, 6, 90]];
  let guesses = G0;
  const straight = (W, q) => [(q.ch.elbow_r.flex - flex) * 0.4];
  return (a) => {
    const t = a * Math.PI / 180, g = [S[0] + rxy * Math.sin(t), S[1] - rxy * Math.cos(t), GW / 2], palm0 = [-Math.cos(t), -Math.sin(t), 0];
    let q = ezSolve(base, contacts, g, { palm0, over: true, guesses, extra: [straight] });
    // overhand check: the palm normal must face the wanted way; otherwise restart from the default seeds
    if (V.dot(L.Q.rot(L.fk(q, contacts).wrist_r.q, [1, 0, 0]), palm0) < 0.5) q = ezSolve(base, contacts, g, { palm0, over: true, guesses: G0, extra: [straight] });
    guesses = [G.guessOf(q)];
    return q;
  };
}
module.exports.ezFront = ezFront;
// every pose lists rot for the spine and neck channels (missing channels are not interpolated as 0)
function fillRot(poses) { for (const p of Object.values(poses)) for (const j of ['spine_l5', 'spine_t12', 'spine_t6', 'neck_c7']) { p.ch[j] = Object.assign({ flex: 0 }, p.ch[j] || {}); if (p.ch[j].rot == null) p.ch[j].rot = 0; if (j !== 'neck_c7' && p.ch[j].latFlex == null) p.ch[j].latFlex = 0; } return poses; }
module.exports.fillRot = fillRot;
