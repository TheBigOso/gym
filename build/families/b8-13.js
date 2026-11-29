// Batch 8 family b8-13: helpers for the b8-13 authors. Builds on b6-01.js pressPath (lying / incline press with a chosen
// hand orientation and an optional base), b7-11.js benchFinish (module, props, sweep, kinematics rows, self-check gate),
// b5-bbpress.js (overhand seeds, bench-press stands) and gear-benches.js (decline bench) without changing them.
//  - press(meta, cfg): a lying barbell press (flat, incline or a given base) with overhand or underhand hands, an optional
//    board on the sternum (the bar stops on the board), finished by benchFinish.
//  - declineBase(angle): a lying base on the gear-pack decline bench (feet hooked under the roller), as
//    author-smith-decline-bench-press.js builds it, in the { B, base, contacts, foot } form pressPath takes.
const L = require('../lib');
const { V, r1, clone } = L;
const EQ = require('./equip');
const P5 = require('./b5-bbpress');
const F1 = require('./b6-01');
const K = require('./b7-11');

const UNDER = { palm: V.norm([-1, 0.7, 0]), thumb: [0, 0, 1], pron: -20, dirW: 0.6 };
const UNDER_SEEDS = [];
for (const pr of [-150, -100, -60, -20, 20]) for (const [pl, el, ax] of [[0, 55, 0], [20, 70, -60], [10, 80, 60], [30, 60, 30]]) UNDER_SEEDS.push([pl, el, ax, 100, pr]);

// highest body point under a board footprint (x0..x1 along the trunk, |z| <= hz)
function topUnder(W, x0, x1, hz) {
  let top = -1e9;
  for (let x = x0; x <= x1 + 1e-6; x += 1) {
    let a = 30, b = 160;
    for (let i = 0; i < 36; i++) { const m = (a + b) / 2, c = EQ.segmentClear(W, [x, m, -hz], [x, m, hz], 0.2, { skip: /^(hand|thumb|forearm|upperarm|biceps|deltoid)_/ }); if (c.d > 0) b = m; else a = m; }
    top = Math.max(top, b);
  }
  return top;
}

function press(meta, cfg) {
  const under = cfg.grip === 'under';
  const hand = under ? { palm: UNDER.palm, thumb: UNDER.thumb, pron: UNDER.pron, dirW: UNDER.dirW, seeds: UNDER_SEEDS } : { palm: P5.PALM, thumb: P5.THUMB, seeds: P5.SEEDS, dirW: 0.4 };
  let board = null, touch = cfg.touch ?? 0.5;
  if (cfg.board) {
    // the board lies along the sternum, centred on the bar's touch point; its underside rests on the highest chest point
    const C = require('./b3-chest');
    const L0 = cfg.base || C.benchBase(cfg.angle || 0), W0 = L.fk(L0.base, L0.contacts), S = W0.shoulder_r.p, xb = S[0] + cfg.bottomDX;
    const len = cfg.board.len ?? 26, th = cfg.board.th ?? 3.8, wid = cfg.board.wid ?? 14;
    const under0 = topUnder(W0, xb - len / 2, xb + len / 2, wid / 2) - 0.3;
    board = { id: 'board', kind: 'box', center: [r1(xb), r1(under0), 0], size: [len, th, wid], color: '#b08a5a' };
    touch = r1(under0 + th + EQ.BAR.shaftR + 0.3 - require('./barbell').chestTop(W0, r1(xb)));
    cfg.base = L0;
  }
  const P = F1.pressPath(meta, { angle: cfg.angle || 0, GW: cfg.GW, bottomDX: cfg.bottomDX, flare: cfg.flare, dip: cfg.dip, foreW: cfg.foreW ?? 1.0, wristBot: cfg.wristBot ?? -20, wristTop: cfg.wristTop ?? -10, touch, base: cfg.base || null, chestSkip: cfg.chestSkip, ...hand });
  const info = K.benchFinish(meta, P, { GW: cfg.GW, minBody: cfg.minBody, props: (Pp) => [...(board ? [board] : []), ...(cfg.props ? cfg.props(Pp) : [P5.stands(Pp.W0, Pp.ct).prop])], rows: (set, i) => cfg.rows && cfg.rows(set, Object.assign(i, { board, touch })) });
  if (board) {
    // the bar comes to rest on the board: bar underside within a centimetre of the board top at the bottom
    const bb = EQ.barAt(info.Wb, require('./barbell').GRIP).c, gap = bb[1] - EQ.BAR.shaftR - (board.center[1] + board.size[1]);
    console.log(`  board top ${r1(board.center[1] + board.size[1])} bar underside gap ${gap.toFixed(2)}`);
    K.fail(meta.exercise.id, [[gap > -0.3 && gap < 1.2, `bar not resting on the board (${gap.toFixed(2)})`]]);
  }
  return { P, info, board };
}

module.exports = { press, topUnder, UNDER, UNDER_SEEDS };

/* ---------------- butterfly sit (soles together, knees out and up) ---------------- */
// The b4-shoulders2.js longSit with the legs in a butterfly: hips flexed, abducted to the rig limit (45) and turned out, knees
// bent hard, soles toward each other. The rig hip limits (abduction 45, rotation 40) keep the knees up rather than near the
// floor (a tight-hipped butterfly). The pelvis tips back by `pitch` until the sit bones and the feet both rest on the
// floor, and the lumbar / thoracic flexion bring the trunk back over the hips (trunk lean ~ `trunk` from vertical).
function butterflySit({ hf = 125, abd = 45, rot = -30, knee = 135, dorsi = 10, trunk = 0 } = {}) {
  const H = require('./hips');
  const st = L.POSES.standing({ stance: 10, toeOut: 0 });
  const BUT = ['buttock_r', 'buttock_l', 'pelvis'], FEET = ['foot_r', 'foot_l', 'calf_r', 'calf_l', 'shank_r', 'shank_l'];
  const low = (W, ids) => Math.min(...ids.map((id) => H.bottomOf(W, id)));
  const build = (pitch) => {
    const p = clone(st.pose); delete p.ik;
    p.root.rot = { pitch: r1(pitch) }; p.root.pos = [0, 40, 0];
    for (const s of ['r', 'l']) { p.ch[`hip_${s}`] = { flex: hf, abd, rot }; p.ch[`knee_${s}`] = { flex: knee }; p.ch[`ankle_${s}`] = { dorsi }; }
    // spine flexion that brings the trunk back to `trunk` degrees from vertical over the tipped pelvis
    const sp = Math.max(0, pitch + trunk);
    p.ch.spine_l5 = { rot: 0, flex: r1(sp * 0.45), latFlex: 0 }; p.ch.spine_t12 = { rot: 0, flex: r1(sp * 0.35), latFlex: 0 }; p.ch.spine_t6 = { rot: 0, flex: r1(sp * 0.2), latFlex: 0 };
    p.ch.neck_c7 = { rot: 0, flex: 0 }; p.ch.head_c1 = { rot: 0, flex: 0 };
    p.ch.sc_r = { protract: 2, elevate: 0 }; p.ch.sc_l = { protract: 2, elevate: 0 };
    return p;
  };
  let a = -10, b = 40;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2, W = L.fk(build(m)); if (low(W, FEET) < low(W, BUT)) a = m; else b = m; }
  const pitch = r1((a + b) / 2), p = build(pitch);
  const W1 = L.fk(p); p.root.pos[1] = r1(p.root.pos[1] - Math.min(low(W1, BUT), low(W1, FEET)));
  const W = L.fk(p);
  const contacts = ['r', 'l'].map((s) => Object.assign(L.legContact(s), { pole: [0.3, 1, s === 'r' ? 0.6 : -0.6], handRot: H.qArr(W[`ankle_${s}`].q) }));
  p.ik = { leg_r: { target: W.ankle_r.p.map((v) => +v.toFixed(3)), weight: 1 }, leg_l: { target: W.ankle_l.p.map((v) => +v.toFixed(3)), weight: 1 } };
  const info = { pitch, but: r1(low(W, BUT)), feet: r1(low(W, FEET)), knee: W.knee_r.p.map(r1), ankle: W.ankle_r.p.map(r1), trunk: r1(V.angle(V.sub(W.neck_c7.p, W.pelvis.p), [0, 1, 0])) };
  return { pose: p, contacts, info };
}
Object.assign(module.exports, { butterflySit });

/* ---------------- barbell curl with denser keys ---------------- */
// b6-02.js buildCurlW with the key fractions as an option (a close grip with the elbows braced drifts more between keys)
function buildCurl(meta, o) {
  const W6 = require('./b6-02'), BB = require('./barbell'), A = require('./b5-bbarms'), K4 = require('./b4-curls2'), C3 = require('./b3-curls'), H = require('./hips');
  const FS = o.FS || [0, 0.08, 0.16, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.84, 0.92, 1];
  const plateD = o.plateD ?? A.PLATE_D, under = o.under ?? true, skip = o.skip ?? A.SKIP;
  const c = W6.curlPosesW(o.base, o.contacts, { E: o.E, a1: o.a1, FS, gw: o.gw, plateD, under, drift: o.drift || [0, 0, 0], down: o.down, fwd: o.fwd, skip, a0: o.a0 ?? null, clear: o.clear ?? 0.8 });
  const poses = {}, names = [];
  c.poses.forEach((p, i) => { poses[`c${i}`] = p; names.push(`c${i}`); });
  const top = names[names.length - 1];
  poses.squeeze = clone(poses[top]); for (const s of ['r', 'l']) poses.squeeze.ch[`wrist_${s}`].flex = r1(poses.squeeze.ch[`wrist_${s}`].flex + (under ? 3 : 0));
  const ph = (id) => meta.timeline.phases.find((p) => p.id === id);
  const keyframes = K4.keys(names, FS, { t0: ph('lift').start, t1: ph('lift').end, t2: ph('top').end, t3: ph('lower').end, D: meta.timeline.duration, squeeze: 'squeeze' });
  const ex = H.module_(meta, o.contacts, poses, keyframes);
  ex.props = [...(o.props || []), BB.barbellProp({ plateD })];
  const sw = BB.sweep(ex, { skip, fixed: o.fixed || [] });
  const Wb = L.fk(poses.c0, o.contacts), Wt = L.fk(poses.squeeze, o.contacts), bb = EQ.barAt(Wb, BB.GRIP);
  C3.fillCurlKin(ex, Wb, Wt, poses.c0, poses.squeeze, 'r', o.tempo);
  if (o.rows) o.rows(H.setKin(ex), { Wb, Wt, sw, c, poses });
  const info = { a0: c.a0, gripErr: +c.gripErr.toFixed(2), elbow: [r1(C3.elbowFlex(Wb, 'r')), r1(C3.elbowFlex(Wt, 'r'))], bar0: bb.c.map(r1), barTop: EQ.barAt(Wt, BB.GRIP).c.map(r1) };
  A.report(o.name, L.write(ex), sw, info, A.failures(sw, [[c.gripErr < 0.5, `hands off the bar (${c.gripErr.toFixed(2)} cm)`], ...(o.checks ? o.checks(sw, { Wb, Wt, poses }) : [])]));
  return { ex, sw, c, poses };
}
Object.assign(module.exports, { buildCurl });

/* ---------------- Olympic lifts from the floor or from blocks (b6-02 oly kit) ---------------- */
// One builder for the clean / snatch family, assembled from author-barbell-clean-and-jerk.js, author-barbell-power-snatch.js
// and author-barbell-hang-clean-high-pull.js (both arms solved onto the bar at every key and in-between key on one
// continuous branch, so the grip width stays constant). cfg:
//   kind: 'clean' (catch on the front of the shoulders) | 'snatch' (catch overhead) | 'highpull' (bar to the chest, no catch)
//         | 'pull' (extension and shrug on straight arms)
//   GW, env (oly options), startF (0: plates on the floor; > 0: the first-pull fraction where the plates rest on blocks),
//   FH (hang fraction the first pull ends at), FS (first-pull fractions), C (body configs overriding the defaults:
//   catch / absorb / rise / top), times (explosive key offsets), rows(set, info)
// Phases (meta order): setup, first pull, explosive, stand, lower[, reset].
function olyLift(meta, cfg) {
  const BB = require('./barbell'), H = require('./hips'), X = require('./b5-bbhinge'), W6 = require('./b6-02'), Bk = require('./b3-back');
  const id = meta.exercise.id, kind = cfg.kind;
  const O = W6.oly({ GW: cfg.GW, env: Object.assign({}, cfg.env || {}, process.env) });
  const { F, flat, roll, sc, ARM, HANG, EXT, K, poses, errs, seq, state } = O;
  const ph = meta.timeline.phases, D = meta.timeline.duration, PH = ph.map((p) => [p.start, p.end]);
  const [, T1, T2, T3, T4] = PH;
  const FB = cfg.startF ?? 0, FH = cfg.FH ?? 0.62;
  const FS = cfg.FS || (FB > 0 ? [FB, FB + (FH - FB) * 0.35, FB + (FH - FB) * 0.7, FH] : [0, 0.1, 0.2, 0.3, 0.4, 0.5, FH]), NH = FS.length - 1;
  const HANG0 = cfg.hang0 ? Object.assign({}, HANG, cfg.hang0) : HANG;
  FS.forEach((f, i) => O.addK(`d${i}`, O.solve(O.hingeCfg(f), HANG0, i > 0)));
  const snatch = kind === 'snatch';
  const C = Object.assign({
    ext: { feet: roll(24), knee: 6, pitch: 0, sc: sc(0, 14) },
    pull: { feet: roll(14), knee: 9, pitch: 1, sc: sc(0, snatch ? 22 : 18) },
    catch: snatch ? { feet: flat, knee: 44, pitch: -10, spine: { l5: -2, t12: 0, t6: 0 }, sc: sc(0, 24), neck: [-2, -2] } : { feet: flat, knee: 42, pitch: -11, spine: { l5: -2, t12: 0, t6: 0 }, sc: sc(4, 8) },
    absorb: snatch ? { feet: flat, knee: 48, pitch: -11, spine: { l5: -2, t12: 0, t6: 0 }, sc: sc(0, 24), neck: [-2, -2] } : { feet: flat, knee: 46, pitch: -12, spine: { l5: -2, t12: 0, t6: 0 }, sc: sc(4, 8) },
    rise: snatch ? { feet: flat, knee: 22, pitch: -5, sc: sc(0, 24), neck: [-2, -2] } : { feet: flat, knee: 22, pitch: -6, sc: sc(4, 8) },
    top: snatch ? { feet: flat, knee: 5, pitch: 0, sc: sc(0, 24), neck: [-2, -2] } : kind === 'clean' ? { feet: flat, knee: 5, pitch: 0, sc: sc(4, 8), neck: [0, 0] } : { feet: flat, knee: 7, pitch: 0, sc: sc(0, 12) },
    shrug: { feet: roll(22), knee: 5, pitch: 1, sc: sc(0, 18), neck: [0, 0] },
  }, cfg.C || {});
  const firstSeq = X.eased('d', FS.map((f, i) => (FB > 0 ? i / NH : f / FS[NH])), T1[0], T1[1]).map((x) => ({ t: x.t, name: x.pose }));
  firstSeq.push({ t: +(T1[1] + 0.03).toFixed(3), name: `d${NH}` });
  const t0 = T2[0], tm = cfg.times || {};
  const at = (k, d) => +(t0 + (tm[k] ?? d)).toFixed(3);
  const PULLF = [0.025, 0.05, 0.08, 0.12, 0.17, 0.23, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
  let k = K[`d${NH}`];
  k = O.link(k, 'ext', C.ext, EXT, [0.25, 0.5, 0.7, 0.85, 0.95], at('ext0', 0.03), at('ext', 0.12));
  let topName;
  if (kind === 'clean') {
    k = O.link(k, 'pull', C.pull, ARM.pull, PULLF, at('ext', 0.12), at('pull', 0.24));
    k = O.link(k, 'catch', C.catch, ARM.rack, cfg.catchF || [0.04, 0.09, 0.15, 0.25, 0.37, 0.43, 0.5, 0.56, 0.63, 0.76, 0.88], at('pull', 0.24), at('catch', 0.46));
    k = O.link(k, 'absorb', C.absorb, ARM.rack, 1, at('catch', 0.46), T2[1] + 0.1);
    k = O.link(k, 'rise', C.rise, ARM.rack, cfg.riseN ?? 4, T2[1] + 0.1, +(T3[0] + (T3[1] - T3[0]) * (cfg.riseF ?? 0.5)).toFixed(3));
    k = O.link(k, 'top', C.top, ARM.rack, 4, +(T3[0] + (T3[1] - T3[0]) * (cfg.riseF ?? 0.5)).toFixed(3), T3[1] - 0.15);
    topName = 'top';
  } else if (snatch) {
    k = O.link(k, 'pull', C.pull, ARM.pull, PULLF, at('ext', 0.12), at('pull', 0.25));
    const FACE = { bar: (W) => X.touchAlong(W, [W.head_c1.p[0], O.S_(W)[1] + (cfg.faceY ?? 18), 0], [1, 0, 0], O.GW / 2 - 8, { margin: cfg.faceM ?? 4, skip: O.touchSkip }), elbow: (W) => O.sphere(O.S_(W), [-0.1, 0.55, 0.85]), elbowW: 0.6, th: cfg.faceTh ?? 150 };
    const CF = { feet: flat, knee: 16, pitch: 0, sc: sc(0, 22), neck: [-4, -4] };
    k = O.link(k, 'face', CF, FACE, [0.06, 0.13, 0.2, 0.28, 0.36, 0.45, 0.55, 0.65, 0.75, 0.85], at('pull', 0.25), at('face', 0.36), true);
    k = O.link(k, 'catch', C.catch, ARM.ptop, cfg.catchF || [0.06, 0.13, 0.2, 0.28, 0.32, 0.36, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.75, 0.85, 0.93], at('face', 0.36), at('catch', 0.5), true);
    k = O.link(k, 'absorb', C.absorb, ARM.ptop, 1, at('catch', 0.5), T2[1]);
    k = O.link(k, 'rise', C.rise, ARM.ptop, cfg.riseN ?? 3, T2[1], +(T3[0] + (T3[1] - T3[0]) * (cfg.riseF ?? 0.45)).toFixed(3));
    k = O.link(k, 'top', C.top, ARM.ptop, 3, +(T3[0] + (T3[1] - T3[0]) * (cfg.riseF ?? 0.45)).toFixed(3), T3[1] - 0.2);
    topName = 'top';
  } else if (kind === 'highpull') {
    k = O.link(k, 'pull', C.pull, ARM.pull, PULLF, at('ext', 0.12), T2[1]);
    k = O.link(k, 'top', C.top, ARM.pull, 4, T2[1], T3[1] - 0.2);
    topName = 'top';
  } else {
    k = O.link(k, 'top', C.shrug, EXT, [0.3, 0.6, 0.85], at('ext', 0.12), T2[1]);
    k = O.link(k, 'hold', Object.assign({}, C.shrug, { feet: roll(14) }), EXT, 1, T2[1], T3[1] - 0.1);
    topName = 'hold';
  }
  const up = [...firstSeq, ...seq];
  // lowering back to the hang above the knees, then the first pull in reverse to the floor or the blocks
  const S_ = O.S_, sphere = O.sphere;
  seq.length = 0;
  const tL = T4[0], LL = T4[1] - T4[0];
  const HANGD = Object.assign({}, HANG, { th: -180 });
  const lowEnd = tL + LL * (cfg.lowSplit ?? 0.5);
  if (kind === 'clean') {
    const chest = { cfg: { feet: flat, knee: 10, pitch: -1, sc: sc(3, 4) }, arm: { bar: (W) => V.add(S_(W), [24, -14, 0]), elbow: (W, c) => [c[0] - 4, c[1] - L.FA, O.GW / 2 + 2], elbowW: 0.5, th: 0 } };
    const waist = { cfg: { feet: flat, knee: 12, pitch: -6, sc: sc(3, 0) }, arm: { bar: (W) => V.add(S_(W), [30, -36, 0]), elbow: (W) => sphere(S_(W), [0.15, -1, 0.2]), elbowW: 0.5, th: -80 } };
    state.guess = K[topName].guess.slice();
    k = O.link(K[topName], 'lw1', chest.cfg, chest.arm, 5, tL, tL + LL * 0.15);
    k = O.link(k, 'lw2', waist.cfg, waist.arm, 5, tL + LL * 0.15, tL + LL * 0.3);
    k = O.link(k, `e${NH}`, K[`d${NH}`].cfg, HANGD, [0.15, 0.3, 0.45, 0.6, 0.72, 0.82, 0.88, 0.93, 0.97, 0.99], tL + LL * 0.3, lowEnd, true, false);
    for (let i = NH - 1; i >= 0; i--) O.addK(`e${i}`, O.solve(K[`d${i}`].cfg, HANGD, true));
  } else if (snatch) {
    const CH = { cfg: { feet: flat, knee: 10, pitch: 0, sc: sc(0, 16), neck: [-4, -4] }, arm: { bar: (W) => V.add(S_(W), [20, -8, 0]), elbow: (W) => sphere(S_(W), [-0.2, 0.35, 0.9]), elbowW: 0.6, th: 200 } };
    k = O.link(K.top, 'lw1', CH.cfg, CH.arm, [0.08, 0.16, 0.22, 0.28, 0.32, 0.36, 0.4, 0.45, 0.5, 0.55, 0.65, 0.75, 0.85, 0.93], tL, tL + LL * 0.25, true);
    k = O.link(k, `e${NH}`, K[`d${NH}`].cfg, HANG0, [0.08, 0.16, 0.25, 0.35, 0.45, 0.55, 0.65, 0.74, 0.82, 0.88, 0.93, 0.97, 0.99], tL + LL * 0.25, lowEnd, true);
    for (let i = NH - 1; i >= 0; i--) O.addK(`e${i}`, O.solve(K[`d${i}`].cfg, HANG0, true));
  } else if (kind === 'highpull') {
    const waist = { cfg: { feet: flat, knee: 10, pitch: -4, sc: sc(3, 0) }, arm: { bar: (W) => V.add(S_(W), [30, -36, 0]), elbow: (W) => sphere(S_(W), [0.15, -1, 0.2]), elbowW: 0.5, th: -80 } };
    state.guess = K.top.guess.slice();
    k = O.link(K.top, 'lw2', waist.cfg, waist.arm, 6, tL, tL + LL * 0.3);
    k = O.link(k, `e${NH}`, K[`d${NH}`].cfg, HANGD, [0.15, 0.3, 0.45, 0.6, 0.72, 0.82, 0.9, 0.96], tL + LL * 0.3, lowEnd, true, false);
    for (let i = NH - 1; i >= 0; i--) O.addK(`e${i}`, O.solve(K[`d${i}`].cfg, HANGD, true));
  } else {
    k = O.link(K.hold, `e${NH}`, K[`d${NH}`].cfg, HANG, [0.2, 0.4, 0.6, 0.8], tL, lowEnd, true);
    for (let i = NH - 1; i >= 0; i--) O.addK(`e${i}`, O.solve(K[`d${i}`].cfg, HANG, true));
  }
  const down = seq.slice();
  const keyframes = [{ t: 0, pose: 'd0' }];
  for (const x of up) keyframes.push({ t: x.t, pose: x.name });
  keyframes.push({ t: T3[1], pose: topName });
  for (const x of down) keyframes.push({ t: x.t, pose: x.name });
  const tH2 = +(lowEnd + 0.05).toFixed(3);
  keyframes.push({ t: tH2, pose: `e${NH}` });
  X.eased('e', FS.map((f, i) => (FB > 0 ? i / NH : f / FS[NH])), tH2, T4[1], true).slice(1).forEach((x) => keyframes.push(x));
  if (D > T4[1] + 1e-6) keyframes.push({ t: D, pose: 'd0' });
  // the loop closes on e0 (the start re-solved on the lowering branch) when it differs from d0
  const ex = H.module_(meta, F.contacts, poses, keyframes);
  if (ex.keyframes[ex.keyframes.length - 1].pose === 'e0') { for (const kf of ex.keyframes) if (kf.pose === 'd0') kf.pose = 'e0'; }
  ex.props = [];
  const Wd0 = L.fk(poses.d0, F.contacts), bb0 = EQ.barAt(Wd0, BB.GRIP);
  let blockH = 0;
  if (FB > 0) {
    blockH = r1(EQ.barMinY(Wd0, { grip: BB.GRIP }) - 0.05);
    for (const s of [1, -1]) ex.props.push({ id: `block_${s > 0 ? 'r' : 'l'}`, kind: 'box', center: [r1(bb0.c[0]), 0, r1(s * EQ.BAR.plateX)], size: [36, blockH, 24] });
  }
  ex.props.push(BB.barbellProp());
  const SKIP = cfg.skip || (kind === 'snatch' ? /^(hand|thumb|forearm)_/ : /^(hand|thumb|forearm)_|^deltoid_|^chest$|^pecs_|^traps_/);
  const sw = BB.sweep(ex, { skip: SKIP, probe: (W, pz, t, o) => { const g = EQ.barGeometry(EQ.barAt(W, BB.GRIP)); let hd = 1e9; for (const [a, b, r] of g.caps.slice(0, 1)) for (const jd of ['head', 'jaw', 'nose', 'neck']) { const c = EQ.segmentClear(W, a, b, r, { skip: new RegExp(`^(?!${jd}$)`) }); hd = Math.min(hd, c.d); } if (hd < (o.head ?? 1e9)) { o.head = hd; o.headAt = +t.toFixed(2); } } }, 1100);
  const rest = kind === 'clean' ? BB.sweep(ex, {}, 300) : null;
  const jump = O.P.jumps(ex);
  const Wn = (n) => L.fk(poses[n], F.contacts);
  const humElev = (Wx) => V.angle(V.sub(Wx.elbow_r.p, Wx.shoulder_r.p), V.sub(Wx.pelvis.p, Wx.neck_c7.p));
  const d = (v) => `≈${Math.round(v)}°`, set = H.setKin(ex);
  const info = { O, poses, K, Wn, humElev, d, sw, NH, blockH, bb0, FS, T: PH, Wd0, Bk };
  try { if (cfg.rows) cfg.rows(set, info); } catch (e) { console.error(`FAIL ${id}: rows ${e.stack}`); process.exitCode = 1; }
  require('./b6-14').fitMeasure(ex, 'kneeFlexion', 5);
  for (const g of ex.guides || []) if (g.kind === 'jointAngle' && g.joint === 'knee_r' && cfg.kneeBand) g.normBand = cfg.kneeBand;
  const maxErr = Math.max(...Object.values(errs));
  const kneeMax = Math.max(...Object.keys(poses).map((n) => Bk.kneeOf(Wn(n), 'r')));
  if (!ex.keyframes.some((kf) => kf.pose === 'd0')) delete ex.poses.d0;
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  pitchB ${O.PITCH_B} blocks ${blockH} maxErr ${maxErr} at ${Object.entries(errs).sort((a, b) => b[1] - a[1])[0]} kneeMax ${r1(kneeMax)} hipMax ${Math.max(...Object.values(poses).map((p) => p.ch.hip_r.flex))}\n  sweep ${JSON.stringify(sw)}\n  rest ${rest ? rest.barBody : '-'} jump ${JSON.stringify(jump)}`);
  require('./b7-11').fail(id, [[sw.widthRange <= 2.0 && maxErr <= (kind === 'pull' ? 1.0 : 0.6), `hands do not stay on the bar (${sw.widthRange} / ${maxErr})`], [sw.barFloor >= -0.1 && sw.barBody >= -0.3 && (sw.head ?? 1) >= 0, `bar or plates through the floor or the body ${JSON.stringify(sw.barBodyAt)} head ${sw.head}`],
    [!rest || rest.barBody >= -2, `bar sinks into the shoulders ${rest && rest.barBody}`], [sw.slide <= 0.05, 'planted feet slide'], [sw.floor > -0.5, `body through the floor ${sw.floor}`]]);
  return { ex, info };
}
Object.assign(module.exports, { olyLift });
