// Package b8-16 helpers (barbell Olympic-lift variants, presses, landmine and dumbbell variants). Built on the existing
// families without changing them:
//   olyKit(GW, env)           b6-02.js oly() with this package's defaults (wider squat stance when asked)
//   rackKey(O, name, cfg)     first key of a loop that starts with the bar in the front rack (no floor pull)
//   finishBar(O, ex, name)    whole-loop barbell scan (grip width, bar vs floor / body / head, planted feet, arm jumps,
//                             joint limits) with the standard pass / fail lines; returns the sweep
//   fitMeasure(ex, name, pad) checks.measure from the loop peak exactly as verify computes it (b6-14.js)
//   kf(list)                  [t, pose] pairs to keyframes (sorted, de-duplicated)
const L = require('../lib');
const { V, r1 } = L;
const BB = require('./barbell');
const EQ = require('./equip');
const W6 = require('./b6-02');
const S5 = require('./b5-bbsquat');
const M = require('./b6-14');

function olyKit(GW, env = {}) { return W6.oly({ GW, env: Object.assign({}, env, process.env) }); }
function rackKey(O, name, cfg, arm) { const k = O.solve(cfg, arm || O.ARM.rack, false); return O.addK(name, k); }
const headProbe = (W, pz, t, o) => { const g = EQ.barGeometry(EQ.barAt(W, BB.GRIP)); let hd = 1e9; for (const [a, b, r] of g.caps.slice(0, 1)) for (const id of ['head', 'jaw', 'nose', 'neck']) { const c = EQ.segmentClear(W, a, b, r, { skip: new RegExp(`^(?!${id}$)`) }); hd = Math.min(hd, c.d); } if (hd < (o.head ?? 1e9)) { o.head = r1(hd); o.headAt = +t.toFixed(2); } };
function finishBar(O, ex, name, { skip = /^(hand|thumb|forearm)_|^deltoid_|^chest$|^pecs_|^traps_/, widthMax = 1.4, bodyMin = -0.3, headMin = 0, n = 1100 } = {}) {
  const sw = BB.sweep(ex, { skip, probe: headProbe }, n);
  const jump = O ? O.P.jumps(ex) : null;
  const lim = S5.limits(ex);
  const maxErr = O ? Math.max(...Object.values(O.errs)) : 0;
  const fail = (m) => { console.error(`FAIL ${name}: ${m}`); process.exitCode = 1; };
  if (sw.widthRange > widthMax || maxErr > 0.6) fail(`hands do not stay on the bar (${sw.widthRange} cm, err ${maxErr})`);
  if (sw.barFloor < -0.1 || sw.barBody < bodyMin) fail(`bar or plates through the floor or the body (${sw.barFloor} / ${sw.barBody} ${JSON.stringify(sw.barBodyAt)})`);
  if ((sw.head ?? 1e9) < headMin) fail(`bar through the head (${sw.head} at ${sw.headAt})`);
  if (sw.slide > 0.05) fail(`planted feet slide (${sw.slide})`);
  if (sw.floor < -0.5) fail(`body through the floor (${sw.floor} ${JSON.stringify(sw.floorAt)})`);
  if (Object.keys(lim).length) fail(`joint limits ${JSON.stringify(lim)}`);
  return Object.assign(sw, { jump, lim, maxErr });
}
function fitMeasure(ex, name, pad = 3) { return r1(M.fitMeasure(ex, name, pad)); }
function kf(list) { const out = []; for (const [t, pose] of list.slice().sort((a, b) => a[0] - b[0])) { const tt = +(+t).toFixed(3); if (out.length && tt <= out[out.length - 1].t) continue; out.push({ t: tt, pose }); } return out; }
const seqKF = (seq) => seq.map((x) => [x.t, x.name]);
// Walk the keyframes in time order and unwrap every angle channel to within 180 degrees of the previous key (a pose used
// again later that sits a full turn away is cloned under a new name), so interpolation never spins a joint a full turn
const ANG = /^(shoulder|wrist)_/, UNW = new Set(['axial', 'pron']);
function unwrapKeys(ex) {
  let prev = null; const seen = new Map();
  for (const k of ex.keyframes) {
    let p = ex.poses[k.pose];
    if (prev) {
      const q = L.clone(p); let moved = false;
      for (const j in q.ch) { if (!ANG.test(j) || !prev.ch[j]) continue; for (const c in q.ch[j]) { if (!UNW.has(c)) continue; const v = q.ch[j][c], r = prev.ch[j][c]; if (typeof v !== 'number' || typeof r !== 'number') continue; const n = v + 360 * Math.round((r - v) / 360); if (Math.abs(n) <= 355 && Math.abs(n - v) > 1e-6) { q.ch[j][c] = r1(n); moved = true; } } }
      if (moved) { if (seen.has(k.pose)) { const nm = `${k.pose}_u${seen.get(k.pose)}`; seen.set(k.pose, seen.get(k.pose) + 1); ex.poses[nm] = q; k.pose = nm; } else ex.poses[k.pose] = q; p = ex.poses[k.pose]; }
    }
    if (!seen.has(k.pose)) seen.set(k.pose, 1);
    prev = p;
  }
  return ex;
}

module.exports = { unwrapKeys, olyKit, rackKey, finishBar, fitMeasure, kf, seqKF, headProbe };

/* ---------------- clean + thruster (power clean thruster, cluster) ---------------- */
// From the floor: first pull (balanced hinge), jump, pull under, catch on the front of the shoulders (deep: in the full
// front squat, else a quarter squat and stand, then a front squat), drive up out of the squat pressing the bar overhead,
// lower to the shoulders, then in front of the chest and waist to the hang and the floor (as author-barbell-clean-and-jerk.js).
// Phases used: setup, pull, clean, [stand, squat], drive, lockout, lower.
function cleanThruster(meta, { id, label, deep }) {
  const B = require('./b3-back'), H = require('./hips'), X = require('./b5-bbhinge');
  const O = olyKit(58, { TOE: 15, HALF: 14, RM: 7, PT: 90, PRANGE: '-20,200' });
  const { F, flat, roll, sc, ARM, HANG, EXT, K, poses, seq } = O;
  const T = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, [p.start, p.end]])), D = meta.timeline.duration;
  const FS = [0, 0.06, 0.12, 0.18, 0.24, 0.3, 0.36, 0.42, 0.48, 0.55, 0.62], NH = FS.length - 1;
  FS.forEach((f, i) => O.addK(`d${i}`, O.solve(O.hingeCfg(f), HANG, i > 0)));
  const sp = (g) => ({ l5: r1(-2 * g), t12: 0, t6: 0 });
  const CFG = {
    ext: { feet: roll(24), knee: 6, pitch: 0, sc: sc(0, 14) },
    pull: { feet: roll(14), knee: 9, pitch: 1, sc: sc(0, 18) },
    qcatch: { feet: flat, knee: 46, pitch: -12, x: -3, spine: sp(1), sc: sc(4, 8) },
    qabsorb: { feet: flat, knee: 50, pitch: -13, x: -4, spine: sp(1), sc: sc(4, 8) },
    qrise: { feet: flat, knee: 24, pitch: -6, x: -1, sc: sc(4, 8) },
    rack: { feet: flat, knee: 5, pitch: 0, sc: sc(4, 8), neck: [0, 0] },
    s1: { feet: flat, knee: 45, pitch: -9, x: -5, spine: sp(0.4), sc: sc(4, 8), neck: [2, 2] },
    s2: { feet: flat, knee: 85, pitch: -20, x: -12, spine: sp(0.8), sc: sc(4, 8), neck: [6, 6] },
    bottom: { feet: flat, knee: 116, pitch: -28, x: -19, spine: sp(1), sc: sc(4, 8), neck: [9, 9] },
    dcatch: { feet: flat, knee: 108, pitch: -27, x: -17, spine: sp(1), sc: sc(4, 8), neck: [8, 8] },
    u2: { feet: flat, knee: 80, pitch: -19, x: -11, spine: sp(0.8), sc: sc(4, 8), neck: [6, 6] },
    u1: { feet: flat, knee: 35, pitch: -7, x: -4, spine: sp(0.3), sc: sc(4, 9), neck: [0, 0] },
    mid: { feet: flat, knee: 8, pitch: 0.5, sc: sc(2, 14), neck: [-8, -10] },
    top: { feet: flat, knee: 4, pitch: 0, sc: sc(0, 24), neck: [-2, -2] },
    low: { feet: flat, knee: 8, pitch: 0.5, sc: sc(2, 14), neck: [-8, -10] },
    rack2: { feet: flat, knee: 14, pitch: -2, sc: sc(4, 8), neck: [0, 0] },
  };
  const pullSeq = X.eased('d', FS.map((f) => f / FS[NH]), T.pull[0], T.pull[1]).map((x) => ({ t: x.t, name: x.pose }));
  pullSeq.push({ t: +(T.pull[1] + 0.03).toFixed(3), name: `d${NH}` });
  const t0 = T.clean[0];
  let k = K[`d${NH}`];
  k = O.link(k, 'ext', CFG.ext, EXT, [0.25, 0.5, 0.7, 0.85, 0.95], t0 + 0.03, t0 + 0.12);
  k = O.link(k, 'pull', CFG.pull, ARM.pull, [0.025, 0.05, 0.08, 0.12, 0.17, 0.23, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9], t0 + 0.12, t0 + 0.24);
  let tq;
  if (deep) {
    k = O.link(k, 'dcatch', CFG.dcatch, ARM.rack, [0.03, 0.06, 0.09, 0.12, 0.15, 0.18, 0.22, 0.26, 0.3, 0.34, 0.38, 0.42, 0.46, 0.5, 0.54, 0.58, 0.62, 0.66, 0.7, 0.74, 0.78, 0.82, 0.85], t0 + 0.24, t0 + 0.55);
    k = O.link(k, 'bottom', CFG.bottom, ARM.rack, 2, t0 + 0.55, T.clean[1]);
    tq = T.drive[0];
  } else {
    k = O.link(k, 'qcatch', CFG.qcatch, ARM.rack, [0.04, 0.09, 0.15, 0.25, 0.37, 0.43, 0.5, 0.56, 0.63, 0.76, 0.88], t0 + 0.24, t0 + 0.46);
    k = O.link(k, 'qabsorb', CFG.qabsorb, ARM.rack, 1, t0 + 0.46, T.clean[1]);
    k = O.link(k, 'qrise', CFG.qrise, ARM.rack, 3, T.clean[1], T.clean[1] + 0.3);
    k = O.link(k, 'rack', CFG.rack, ARM.rack, 3, T.clean[1] + 0.3, T.stand[1] - 0.1);
    seq.push({ t: T.squat[0], name: 'rack' });
    const tS = T.squat;
    k = O.link(k, 's1', CFG.s1, ARM.rack, 3, tS[0] + 0.05, tS[0] + 0.4);
    k = O.link(k, 's2', CFG.s2, ARM.rack, 3, tS[0] + 0.4, tS[0] + 0.75);
    k = O.link(k, 'bottom', CFG.bottom, ARM.rack, 3, tS[0] + 0.75, tS[1] - 0.05);
    tq = T.drive[0];
  }
  const tD = [tq, T.drive[1]], dd = tD[1] - tD[0];
  k = O.link(k, 'u2', CFG.u2, ARM.rack, 2, tD[0], tD[0] + dd * 0.28);
  k = O.link(k, 'u1', CFG.u1, ARM.rack, 2, tD[0] + dd * 0.28, tD[0] + dd * 0.5);
  k = O.link(k, 'mid', CFG.mid, ARM.pmid, [0.15, 0.3, 0.45, 0.6, 0.75, 0.88], tD[0] + dd * 0.5, tD[0] + dd * 0.72, true);
  k = O.link(k, 'top', CFG.top, ARM.ptop, [0.1, 0.2, 0.32, 0.45, 0.6, 0.75, 0.85, 0.91, 0.95, 0.98], tD[0] + dd * 0.72, tD[1], true);
  const up = [...pullSeq, ...seq];
  seq.length = 0;
  const S_ = O.S_, sphere = O.sphere, tL = T.lower[0];
  const LOWER = {
    chest: { cfg: { feet: flat, knee: 8, pitch: -1, sc: sc(3, 4) }, arm: { bar: (W) => V.add(S_(W), [24, -14, 0]), elbow: (W, c) => [c[0] - 4, c[1] - L.FA, O.GW / 2 + 2], elbowW: 0.5, th: 0 } },
    waist: { cfg: { feet: flat, knee: 12, pitch: -6, sc: sc(3, 0) }, arm: { bar: (W) => V.add(S_(W), [30, -36, 0]), elbow: (W) => sphere(S_(W), [0.15, -1, 0.2]), elbowW: 0.5, th: -80 } },
  };
  k = O.link(K.top, 'low', CFG.low, ARM.pmid, [0.03, 0.07, 0.12, 0.18, 0.25, 0.4, 0.55, 0.7, 0.85], tL, tL + 0.35, true);
  k = O.link(k, 'rack2', CFG.rack2, ARM.rack, [0.07, 0.15, 0.25, 0.37, 0.5, 0.63, 0.76, 0.88], tL + 0.35, tL + 0.75);
  // (the chest / waist keys of the clean and jerk lowering cross the shoulder's plane singularity with this stance and flip
  // the arm branch; the bar goes from the rack straight down to the hang instead, the in-betweens straightening the arms)
  void LOWER;
  k = O.link(k, `e${NH}`, K[`d${NH}`].cfg, Object.assign({}, HANG, { th: -180 }), [0.03, 0.06, 0.09, 0.12, 0.16, 0.2, 0.24, 0.28, 0.33, 0.38, 0.43, 0.48, 0.53, 0.58, 0.63, 0.68, 0.73, 0.78, 0.83, 0.87, 0.91, 0.94, 0.97, 0.99], tL + 0.95, tL + 2.3, true, false);
  for (let i = NH - 1; i >= 0; i--) O.addK(`e${i}`, O.solve(K[`d${i}`].cfg, Object.assign({}, HANG, { th: -180 }), true));
  const down = seq.slice();
  const kl = [[0, 'd0'], ...up.map((x) => [x.t, x.name]), [T.lockout[1], 'top'], ...down.map((x) => [x.t, x.name])];
  const tH2 = tL + 2.35;
  kl.push([tH2, `e${NH}`]);
  X.eased('e', FS.map((f) => f / FS[NH]), tH2, T.lower[1], true).slice(1).forEach((x) => kl.push([x.t, x.pose]));
  kl.push([D, 'd0']);
  const ex = unwrapKeys(H.module_(meta, F.contacts, poses, kf(kl)));
  ex.props = [BB.barbellProp()];
  const sw = finishBar(O, ex, id, { headMin: 0.5, widthMax: 1.45 });
  const pk = fitMeasure(ex, 'kneeFlexion', 3);
  const Wn = (n) => L.fk(poses[n], F.contacts), Wf = Wn('d0'), Wb = Wn('bottom'), Wt = Wn('top');
  const d = (v) => `≈${Math.round(v)}°`, set = H.setKin(ex);
  set('Start', 'setup', `Plates on the floor; knees ${d(B.kneeOf(Wf, 'r'))}, trunk ${d(B.trunkLean(Wf))} from vertical, ${O.GW} cm between the handle centres`); set('Start', 'peak', `Above the knees after the first pull: knees ${d(B.kneeOf(Wn(`d${NH}`), 'r'))}; grip held ${sw.width[0]}-${sw.width[1]} cm`);
  if (deep) { set('Catch', 'setup', 'Second pull on the balls of the feet, elbows high'); set('Catch', 'peak', `Full front squat, knees ${d(pk)}, trunk ${d(B.trunkLean(Wb))}, bar on the shoulders`); }
  else {
    const Wc = Wn('qabsorb');
    set('Catch', 'setup', 'Second pull on the balls of the feet, elbows high'); set('Catch', 'peak', `Quarter squat, knees ${d(B.kneeOf(Wc, 'r'))}, bar on the front of the shoulders`);
    set('Knee flexion', 'setup', `${d(B.kneeOf(Wn('rack'), 'r'))} standing in the rack`); set('Knee flexion', 'peak', `${d(pk)} at the bottom of the front squat, trunk ${d(B.trunkLean(Wb))}`);
  }
  set('Lockout', 'setup', `Drive out of the squat into the press`); set('Lockout', 'peak', `Elbows ${d(B.elbowOf(Wt, 'r'))}, bar ${r1(EQ.barAt(Wt, BB.GRIP).c[0] - O.MIDFOOT)} cm from mid-foot; closest to the head ${sw.head} cm`);
  set('Tempo', 'setup', `Set ${T.setup[1]} s, first pull ${r1(T.pull[1] - T.pull[0])} s, clean ${r1(T.clean[1] - T.clean[0])} s`); set('Tempo', 'peak', `Drive and press ${r1(T.drive[1] - T.drive[0])} s, down to the floor ${r1(T.lower[1] - T.lower[0])} s`);
  console.log(`${label}: wrote ${L.write(ex)}\n  sweep ${JSON.stringify(sw)} measure ${pk}`);
  return ex;
}
module.exports.cleanThruster = cleanThruster;

/* ---------------- landmine tall-kneeling two-hand press (squeeze press, thruster press) ---------------- */
// Tall kneeling on a pad facing a landmine pivot (b5-misc.js tallKneel, as author-landmine-kneeling-180s.js); both hands on
// the end of the sleeve, right hand at the end and the left hand just behind it on the sleeve, squeezing it. The bar end
// presses from in front of the chest up and forward along its arc (216 cm about the pivot) to long arms and back.
// sit: the thruster version first sits the hips back toward the heels (thighs tilting back about the planted knees, the
// trunk leaning forward a little) with the bar at the chest, then drives the hips forward and presses in one motion.
// Each key solved for both hands (gear-bars.js armTo / gear-g3-bars.js armToL; sleeve pointing at the pivot).
function landmineKneelPress(meta, { id, label, sit = 0 }) {
  const H = require('./hips'), K = require('./b4-shoulders3'), G = require('./gear-bars'), X = require('./gear-g3-bars'), M5 = require('./b5-misc'), S5b = require('./b5-bbsquat');
  const ENV = (k, d) => +(process.env[k] ?? d), GAP = ENV('GAP', 8), PAD = 3.5;
  const base = M5.tallKneel({ kneeY: 5.0, toePitch: 88, width: 12, thigh: 4 });
  const P0 = base.pose, W0 = L.fk(P0, base.contacts), TH = V.len(L.rig.byId.knee_r.offset);
  const Kp = { r: W0.knee_r.p.slice(), l: W0.knee_l.p.slice() };
  const tgt = { r: P0.ik.leg_r.target.slice(), l: P0.ik.leg_l.target.slice() };
  // body for a sit-back share u (0 tall, 1 hips back sit degrees): hips on the thigh-length circle about the knees
  function body(u) {
    const p = L.clone(P0), th = 4 + sit * u, lean = 14 * u;
    p.root.rot = { pitch: r1(-lean) };
    p.ch.neck_c7 = { rot: 0, flex: r1(-lean * 0.4) }; p.ch.head_c1 = { rot: 0, flex: r1(-lean * 0.4) };
    if (sit) {
      const off = V.sub(L.fk(p).hip_r.p, p.root.pos), want = V.add(Kp.r, [-TH * Math.sin(th * Math.PI / 180), TH * Math.cos(th * Math.PI / 180), 0]);
      p.root.pos = [r1(want[0] - off[0]), r1(want[1] - off[1]), 0];
      let q = p; for (const s of ['r', 'l']) q = H.fitLeg(q, s, base.contacts.find((c) => c.id === `leg_${s}`), tgt[s]);
      for (const j of ['hip_r', 'hip_l', 'knee_r', 'knee_l', 'ankle_r', 'ankle_l']) for (const c in q.ch[j]) q.ch[j][c] = r1(L.wrap(q.ch[j][c]));
      delete q.__cost; return q;
    }
    return p;
  }
  const S0 = W0.shoulder_r.p;
  const H0 = [r1(S0[0] + ENV('HX', 24)), r1(S0[1] - ENV('HY', 16)), 0];
  const anchor = G.landmineAnchorFor(H0, { y: G.LM.pivotY, z: 0 });
  const HT = G.onSphere(anchor, G.LM.R, [S0[0], S0[1], 0], L.reach(8) + ENV('RX', 2), [0.55, 1, 0]);
  const D0 = V.len(V.sub(H0, [S0[0], S0[1], 0]));
  const GD = [[40, 40, -40, 120, -80], [20, 40, -40, 120, 70], [30, 30, 0, 130, 90], [10, 60, -60, 110, 60], [60, 70, -20, 60, 0], [30, 100, 0, 30, 90]];
  let gR = GD.slice(), gL = GD.slice();
  const poses = {}, err = [];
  function solveAt(name, f, u) {
    const p = body(u); p.ch.sc_r = { protract: r1(4 + 8 * f), elevate: r1(10 * f * f) }; p.ch.sc_l = L.clone(p.ch.sc_r);
    const S = L.fk(p, base.contacts).shoulder_r.p;
    // the bar end rides with the chest as the hips sit back: same distance from the shoulders as at the start
    const a0 = u > 0 ? G.onSphere(anchor, G.LM.R, [S[0], S[1], 0], D0, V.sub(H0, [S0[0], S0[1], 0])) : H0;
    const tip = G.sphereArc(anchor, G.LM.R, a0, HT, f), sh = X.unit(V.sub(anchor, tip)), gl = V.add(tip, V.scale(sh, GAP));
    const E = V.add(S, V.scale(X.unit(V.add(V.scale(X.unit(V.sub(tip, S)), 1), [0, -1.2 * (1 - f), 0.5 * (1 - f) + 0.2])), L.UA));
    const optR = { grip: 'handle', thumb: sh, wDir: 1.2, elbow: E, wElbow: 0.3, contacts: base.contacts };
    let q = G.armTo(p, tip, { ...optR, guesses: gR }); if (q.__err > 0.4) q = G.armTo(p, tip, { ...optR, guesses: [...gR, ...GD] });
    err.push(q.__err); if (q.__err > 0.8) console.log(`  R ${name} ${r1(q.__err)}`); delete q.__err; delete q.__cost; gR = [G.guessOf(q)];
    const El = [E[0], E[1], -E[2]];
    const optL = { grip: 'handle', thumb: sh, wDir: 1.2, elbow: El, wElbow: 0.3, contacts: base.contacts };
    const q1 = q; q = X.armToL(q1, gl, { ...optL, guesses: gL }); if (q.__err > 0.4) q = X.armToL(q1, gl, { ...optL, guesses: [...gL, ...GD] });
    err.push(q.__err); if (q.__err > 0.8) console.log(`  L ${name} ${r1(q.__err)}`); delete q.__err; delete q.__cost; gL = [X.guessOfL(q)];
    poses[name] = q;
  }
  const T = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, [p.start, p.end]])), D = meta.timeline.duration;
  const ease = (x) => x * x * (3 - 2 * x), kl = [];
  const FS = [0, 0.08, 0.16, 0.25, 0.34, 0.43, 0.52, 0.61, 0.7, 0.79, 0.87, 0.94, 1], N = FS.length - 1;
  solveAt('c', 0, 0);
  kl.push([0, 'c']);
  if (sit) {
    const US = [0.2, 0.4, 0.6, 0.8, 1];
    US.forEach((u, i) => solveAt(`s${i + 1}`, 0, u));
    kl.push([T.setup[1], 'c']); US.forEach((u, i) => kl.push([T.sit[0] + (T.sit[1] - T.sit[0]) * ease(u), `s${i + 1}`]));
    kl.push([T.hold[1], `s${US.length}`]);
    // drive: the hips come forward over the first 60 % while the press runs over the whole drive
    FS.slice(1).forEach((f, i) => { solveAt(`d${i + 1}`, f, Math.max(0, 1 - f / 0.6)); kl.push([T.drive[0] + (T.drive[1] - T.drive[0]) * f, `d${i + 1}`]); });
    gR = [G.guessOf(poses[`d${N}`])]; gL = [X.guessOfL(poses[`d${N}`])];
    kl.push([T.lockout[1], `d${N}`]);
    for (let i = N - 1; i >= 1; i--) { solveAt(`l${i}`, FS[i], 0); kl.push([T.lower[0] + (T.lower[1] - T.lower[0]) * ease(1 - FS[i]), `l${i}`]); }
    kl.push([T.lower[1], 'c'], [D, 'c']);
  } else {
    FS.slice(1).forEach((f, i) => solveAt(`p${i + 1}`, f, 0));
    kl.push([T.setup[1], 'c']); FS.slice(1).forEach((f, i) => kl.push([T.press[0] + (T.press[1] - T.press[0]) * ease(f), `p${i + 1}`]));
    kl.push([T.lockout[1], `p${N}`]);
    for (let i = N - 1; i >= 1; i--) kl.push([T.lower[0] + (T.lower[1] - T.lower[0]) * ease(1 - FS[i]), `p${i}`]);
    kl.push([T.lower[1], 'c'], [D, 'c']);
  }
  const ex = unwrapKeys(H.module_(meta, base.contacts, poses, kf(kl)));
  ex.props = G.landmineProps({ anchor });
  ex.props[1].attach.with = 'wrist_l'; ex.props[1].params.plateAt = -26;
  { const Wk = L.fk(P0, base.contacts); ex.props.push({ id: 'mat', kind: 'mat', center: [r1(Wk.knee_r.p[0] - 4), 0, 0], size: [34, PAD, 52] }); }
  let lm = { gap: [1e9, -1e9], dist: 0, clear: { d: 1e9 } };
  const rep = K.scanHeld(ex, [], { probe: (W, pz, t) => {
    const r = EQ.gripPoint(W, 'r', 'handle').p, l = EQ.gripPoint(W, 'l', 'handle').p, gap = V.len(V.sub(r, l));
    lm.gap = [Math.min(lm.gap[0], gap), Math.max(lm.gap[1], gap)];
    lm.dist = Math.max(lm.dist, Math.abs(V.len(V.sub(anchor, r)) - G.LM.R));
    const caps = [[anchor, l, 1.4, 'shaft']], discs = [{ c: V.add(r, V.scale(X.unit(V.sub(anchor, r)), 26 + 4.5)), ax: X.unit(V.sub(anchor, r)), r: G.LM.plateD / 2, w: 5 }];
    const c = G.geomClear(W, { caps, discs }, /^(hand|thumb|forearm)_/); if (c.d < lm.clear.d) lm.clear = { ...c, d: r1(c.d), t: +t.toFixed(2) };
  } });
  const lim = S5b.limits(ex);
  const fails = [];
  if (Math.max(...err) > 0.8) fails.push(`hands off their grip points (${r1(Math.max(...err))} cm)`);
  if (lm.gap[1] - lm.gap[0] > 1.5) fails.push(`hands drift on the sleeve ${lm.gap.map(r1)}`);
  if (lm.dist > 1.5) fails.push(`bar end off its arc ${r1(lm.dist)}`);
  if (lm.clear.d < 0) fails.push(`bar into the body ${JSON.stringify(lm.clear)}`);
  if (rep.slide > 0.05) fails.push('knees or feet slide');
  if (rep.floor < -0.5) fails.push('below the floor');
  if (Object.keys(lim).length) fails.push(`joint limits ${JSON.stringify(lim)}`);
  const top = sit ? `d${N}` : `p${N}`, Wc = L.fk(poses.c, base.contacts), Wt = L.fk(poses[top], base.contacts);
  const set = H.setKin(ex), d = (v) => `≈${Math.round(v)}°`;
  set('Kneeling', 'setup', `Tall kneeling on a pad, knees about hip width; pivot ${r1(anchor[0] - Wc.knee_r.p[0])} cm in front of the knees`);
  if (sit) { const Ws = L.fk(poses[`s${5}`], base.contacts); set('Kneeling', 'peak', `Hips back toward the heels: knees ${d(H.kneeOf(Ws, 'r'))}, trunk ${d(V.angle(V.sub(Ws.neck_c7.p, Ws.pelvis.p), [0, 1, 0]))} forward; tall again at the lockout`); }
  else set('Kneeling', 'peak', 'Unchanged: hips over the knees, glutes tight');
  set('Shoulder elevation', 'setup', `${d(K.humElev(Wc))}, bar end at the chest`); set('Shoulder elevation', 'peak', `${d(K.humElev(Wt))} at the top`);
  set('Elbow flexion', 'setup', d(K.elbowAng(Wc))); set('Elbow flexion', 'peak', `${d(K.elbowAng(Wt))} (arms long)`);
  set('Tempo', 'setup', `${T.setup[1]} s set`); set('Tempo', 'peak', sit ? `Sit back ${r1(T.sit[1] - T.sit[0])} s, drive and press ${r1(T.drive[1] - T.drive[0])} s, lower ${r1(T.lower[1] - T.lower[0])} s` : `${r1(T.press[1] - T.press[0])} s up, ${r1(T.lockout[1] - T.lockout[0])} s at the top, ${r1(T.lower[1] - T.lower[0])} s down`);
  fitMeasure(ex, 'trunkFlexion', 3);
  console.log(`${label}: wrote ${L.write(ex)}\n  anchor ${anchor.map(r1)} err ${r1(Math.max(...err))} loop ${JSON.stringify({ gap: lm.gap.map(r1), dist: r1(lm.dist), clear: lm.clear, floor: rep.floor, slide: rep.slide, jump: rep.jump })} measure ${JSON.stringify(ex.checks.measure)}`);
  if (fails.length) { console.error(`FAIL ${id}: ${fails.join('; ')}`); process.exitCode = 1; }
  return ex;
}
module.exports.landmineKneelPress = landmineKneelPress;

/* ---------------- two hands on the landmine sleeve end ---------------- */
// Right hand at the bar end `tip`, left hand gap cm behind it on the sleeve; both solved with the sleeve pointing at the
// pivot (gear-bars.js armTo / gear-g3-bars.js armToL). st carries the guesses from key to key. Returns { q, err }.
function twoHandSleeve(p, contacts, tip, anchor, st, { gap = 8, elbowR = null, elbowL = null, wElbow = 0.3 } = {}) {
  const G = require('./gear-bars'), X = require('./gear-g3-bars');
  const GD = [[40, 40, -40, 120, -80], [20, 40, -40, 120, 70], [30, 30, 0, 130, 90], [10, 60, -60, 110, 60], [60, 70, -20, 60, 0], [30, 100, 0, 30, 90], [20, 150, 0, 10, 90], [40, 140, -40, 10, 0]];
  const sh = X.unit(V.sub(anchor, tip)), gl = V.add(tip, V.scale(sh, gap));
  const oR = { grip: 'handle', thumb: sh, wDir: 1.2, elbow: elbowR, wElbow: elbowR ? wElbow : 0, contacts };
  let q = G.armTo(p, tip, { ...oR, guesses: st.gR || GD }); if (q.__err > 0.4) q = G.armTo(p, tip, { ...oR, guesses: [...(st.gR || []), ...GD] });
  const eR = q.__err; delete q.__err; delete q.__cost; st.gR = [G.guessOf(q)];
  const oL = { grip: 'handle', thumb: sh, wDir: 1.2, elbow: elbowL, wElbow: elbowL ? wElbow : 0, contacts };
  const q1 = q; q = X.armToL(q1, gl, { ...oL, guesses: st.gL || GD }); if (q.__err > 0.4) q = X.armToL(q1, gl, { ...oL, guesses: [...(st.gL || []), ...GD] });
  const eL = q.__err; delete q.__err; delete q.__cost; st.gL = [X.guessOfL(q)];
  return { q, err: Math.max(eR, eL) };
}
module.exports.twoHandSleeve = twoHandSleeve;
