// Batch 8, package b8-14 helpers.
//  - ezCurlPoses: both hands on an EZ curl bar's cambers at a constant grip width, the bar swinging about pinned elbows
//    (the solve of author-ez-barbell-curl.js as a function). under: palms up (true) or down (false); either way the camber
//    turns the hands from flat toward neutral (thumbs up).
//  - ezAxes: right-hand thumb / palm wishes for that camber turn.
const L = require('../lib');
const { V, R, r1, clone } = L;
const BB = require('./barbell');
const C = require('./b3-curls');
const K = require('./b4-curls2');
const G = require('./gear-bars');

function ezAxes(palm0, camber = G.EZ.camber, under = true) {
  if (under) return G.ezHandAxes(palm0, camber);
  const c = Math.cos(camber * R.DEG), s = Math.sin(camber * R.DEG), Z = [0, 0, -1], P = V.norm(palm0);
  return { thumb: V.sub(V.scale(Z, c), V.scale(P, s)), palm: V.add(V.scale(P, c), V.scale(Z, s)) };
}
const UNDER_G = [[0, 10, 0, 20, 25], [-58, 14, 113, 4, 137], [-20, 10, -10, 20, 40], [10, 20, 20, 60, 30], [0, 5, 0, 5, 60]];
const OVER_G = [[-58, 14, 113, 4, 137], [-50, 15, 90, 4, 150], [-20, 10, -10, 20, 170], [10, 20, 20, 60, 160], [0, 5, 0, 5, 120]];
// E: elbow (world, right); a: grip angle about the elbow from straight down toward +X (deg). a0 null -> fit(a) callback
// returning true when the start is clear (bisection between lo and hi).
function ezCurlPoses(base, contacts, { E, a1, FS, gw = 30, camber = G.EZ.camber, under = true, drift = [0, 0, 0], a0 = null, fit = null, lo = 0, hi = 60, elbowW = 2 }) {
  const q0 = clone(base); C.setArm(q0, 'r', { plane: 0, elev: 0.01, axial: 0, flex: 0, pron: under ? 25 : 150 });
  const W0 = L.fk(q0); const FR = V.len(V.sub(G.handFrame(W0, 'r', 'bar').p, W0.elbow_r.p));
  const dz = gw / 2 - E[2], rr = Math.sqrt(FR * FR - dz * dz);
  let guesses = under ? UNDER_G : OVER_G, gErr = 0, kink = 0;
  const solve = (a, f) => {
    const Ef = V.add(E, V.scale(drift, f)), g = [Ef[0] + rr * Math.sin(a * R.DEG), Ef[1] - rr * Math.cos(a * R.DEG), gw / 2];
    const p0 = [Math.cos(a * R.DEG), Math.sin(a * R.DEG), 0], ax = ezAxes(under ? p0 : V.scale(p0, -1), camber, under);
    const q = BB.armsOnBar(base, g, { palm: ax.palm, thumb: ax.thumb, ax: ax.thumb, elbow: Ef, elbowW, guesses });
    delete q.__cost;
    const W = L.fk(q, contacts);
    gErr = Math.max(gErr, V.len(V.sub(G.handFrame(W, 'r', 'bar').p, g)));
    kink = Math.max(kink, Math.abs(G.ezAt(W).camber - camber));
    return q;
  };
  if (a0 == null) { let l = lo, h = hi; for (let i = 0; i < 16; i++) { const m = (l + h) / 2; if (fit(L.fk(solve(m, 0), contacts))) h = m; else l = m; } a0 = r1(h + 0.05); }
  const poses = [];
  let prev = null;
  for (const f of FS) {
    const q = solve(a0 + (a1 - a0) * f, f);
    guesses = [G.guessOf(q)];
    if (prev) K.unwrapTo(q, prev);
    poses.push(q); prev = q;
  }
  if (FS.length > 1) { guesses = [G.guessOf(poses[1])]; poses[0] = K.unwrapTo(solve(a0, 0), poses[1]); }
  return { poses, a0, gripErr: gErr, kink };
}


/* ---------------- decline bench lying base ---------------- */
// The lying set-up of author-smith-decline-bench-press.js without the Smith machine: a decline board (gear pack
// decline_bench, head at the low end toward -X), knees bent about 90 degrees with the feet hooked under the ankle roller
// (planted contacts); the flat lying base (b4-core2.js lie, core-a.js plantFeet) moved onto the board with
// gear-benches.boardFrame and the roller fitted over the insteps. Returns the lyingPress base shape { B, base, contacts,
// foot } (B.prop the bench, B.top the board surface height under the shoulder joints) plus { db, W0, frame }.
function declineBase({ angle = 20, ankX = -26, knee = 88 } = {}) {
  const CA = require('./core-a'), M = require('./b4-core2'), GB = require('./gear-benches');
  const lie0 = M.lie({ kneeFlex: 90, headRest: 'none' });
  lie0.ch.sc_r = { protract: -6, elevate: -2 }; lie0.ch.sc_l = clone(lie0.ch.sc_r);
  const FP = CA.plantFeet(lie0, knee);
  const dx = ankX - FP.targets.r[0];
  const flat = clone(FP.pose); flat.root.pos[0] = r1(flat.root.pos[0] + dx); for (const k in flat.ik) flat.ik[k].target[0] = r1(flat.ik[k].target[0] + dx);
  const benchAt = (rollerAt, rollerUp) => GB.declineBench({ x: 0, params: { angle, rollerAt, rollerUp } });
  const frame = GB.boardFrame(benchAt(10, 13)), contacts = frame.contacts(FP.contacts), base = frame.pose(flat);
  const W0 = L.fk(base, contacts);
  const rollerAt = r1(-(ankX + 7));
  const footGap = (db) => GB.bodyClear(W0, db, { skip: /^(?!foot_|toe|shank_|calf_)/, parts: /^pad[5-7]$/ }).d;
  let lo = 6, hi = 24; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (footGap(benchAt(rollerAt, m)) >= 0.3) hi = m; else lo = m; }
  const db = benchAt(rollerAt, r1(hi + 0.05));
  const S = W0.shoulder_r.p, t = (S[0] - frame.H[0]) / frame.ex[0], boardY = r1(frame.H[1] + frame.ex[1] * t);
  return { B: { prop: db.prop, top: boardY }, base, contacts, foot: FP.targets.r, db, W0, frame, angle };
}

/* ---------------- lying elbow-extension presses (skull crusher / skull press / face press family) ---------------- */
// Upper arm tilted `tilt` deg from the trunk normal (positive toward the feet) and the elbow bent `flex`, both blended from
// the top (f = 1) to the bottom (f = 0), so the bar can arc toward the forehead (upper arms still, skull crusher) or travel
// down toward the face / throat while the upper arms drop (skull press, face press, California press). The frame is the
// trunk frame (works flat, incline or decline). Bottom bend by bisection on the bar's clearance from the head shapes when
// flexBot is null. bar: 'barbell' or 'ez' (overhand on the cambers, turned toward neutral). opt.L0: { B, base, contacts }.
function extPress(meta, opt) {
  const C3 = require('./b3-chest'), F = require('./b5-bbpress'), H = require('./hips'), EQ = require('./equip');
  const { L0, GW, tiltTop = 0, tiltBot = 0, flexTop = 5, headClear = 3, bar = 'barbell', camber = G.EZ.camber, name } = opt;
  const T = C3.phaseT(meta), { B, base, contacts } = L0;
  const W0 = L.fk(base, contacts), Fr = C3.trunkFrame(W0), S = W0.shoulder_r.p, dG = F.elbowToGrip(base);
  const up = Fr.v, head = Fr.u;
  const SEEDS = [[90, 90, -90, 10, -170], [90, 90, 0, 10, 90], [60, 80, -60, 30, 170], [100, 70, -80, 60, 170], [90, 80, 90, 40, 0]];
  const BAR = bar === 'ez' ? G.ezProp({ width: GW, grip: 'inner', camber }) : BB.barbellProp(opt.plateD ? { plateD: opt.plateD } : {});
  const keyAt = (tilt, flex, prev) => {
    const dirs = F.extDirs(up, head, tilt, flex), seeds = prev ? [F.seedOf(prev)] : SEEDS;
    if (bar !== 'ez') return F.extKey(base, contacts, dirs, { S, GW, d: dG, seeds, wrist: -4, elbowW: 3, flex });
    const { E, g } = F.extTarget(S, dirs.ua, dirs.fa, dG, GW), ax = ezAxes(dirs.palm, camber, false);
    const q = BB.armsOnBar(base, g, { palm: ax.palm, thumb: ax.thumb, ax: ax.thumb, dirW: opt.dirW ?? 0.6, wristW: 0.01, guesses: seeds, elbow: E, elbowW: 2, extra: [F.wristAt(-6, 0.3), (W, qq) => [(qq.ch.elbow_r.flex - flex) * 0.15]] });
    q.__err = V.len(V.sub(G.handFrame(L.fk(q, contacts), 'r', 'bar').p, g));
    return q;
  };
  const clr = (W) => Math.min(F.clearHead(W).d, bar === 'ez' ? G.ezClear(W, BAR.params).d + 0.5 : 1e9);
  let flexBot = opt.flexBot;
  if (flexBot == null) {
    let fa = 50, fb = 145, ref = keyAt(tiltBot, 50, null);
    for (let i = 0; i < 18; i++) { const m = (fa + fb) / 2, q = keyAt(tiltBot, m, ref); if (clr(L.fk(q, contacts)) > headClear) { fa = m; ref = q; } else fb = m; }
    flexBot = r1(fa);
  }
  const at = (f) => { const s = 1 - f; return [tiltTop + (tiltBot - tiltTop) * s, flexTop + (flexBot - flexTop) * s]; };
  const solve = (f, prev) => { const [t, fl] = at(f); return F.strip(keyAt(t, fl, prev)); };
  const path = F.refine(solve, opt.n ?? 12, GW, contacts, { from: -1 });
  const [tb, fb0] = at(0), settle = F.strip(keyAt(tb, fb0 - 1.2, path[0].pose));
  const { poses, keyframes } = F.repKeysF(path, T, settle);
  const ex = H.module_(meta, contacts, poses, keyframes);
  ex.props = [B.prop, BAR, ...(opt.props ? opt.props(poses) : [])];
  let head2 = { d: 1e9 }, gripErr = 0, ezc = { d: 1e9 }, kink = 0;
  for (const k of path) gripErr = Math.max(gripErr, F.widthErr(k.pose, contacts, GW));
  // the barbell sweep checks grip width, floor and planted feet; for the EZ bar its straight-bar body check is skipped
  // (every shape) and the EZ geometry is checked in the probe instead
  const fake = Object.assign({}, ex, { props: [...ex.props.filter((p) => p.kind !== 'ez_bar'), ...(bar === 'ez' ? [{ kind: 'barbell', plates: 1, size: [220, 32] }] : [])] });
  const sw = BB.sweep(fake, { planted: contacts.map((c) => c.id), skip: bar === 'ez' ? /./ : undefined, probe: (W, pz, t) => {
    const h = F.clearHead(W); if (h.d < head2.d) head2 = { d: +h.d.toFixed(2), id: h.id, t: +t.toFixed(2) };
    if (bar === 'ez') { const c = G.ezClear(W, BAR.params); if (c.d < ezc.d) ezc = { d: +c.d.toFixed(2), id: c.id, t: +t.toFixed(2) }; kink = Math.max(kink, Math.abs(G.ezAt(W).camber - camber)); }
  } });
  const Wt = L.fk(poses.top, contacts), Wb = L.fk(poses.bottom, contacts), bt = EQ.barAt(Wt, BB.GRIP), bb = EQ.barAt(Wb, BB.GRIP);
  const set = H.setKin(ex), d = (v) => `≈${Math.round(v)}°`, uaAng = (W) => V.angle(V.sub(W.elbow_r.p, W.shoulder_r.p), up);
  const res = { ex, sw, poses, path, Wt, Wb, bt, bb, S, W0, up, head, flexBot, head2, ezc, set, d, uaAng, T, B };
  set('Grip width', 'setup', `${bar === 'ez' ? 'EZ bar inner cambers, ' : ''}${GW} cm between the ${bar === 'ez' ? 'grip points' : 'handle centres'} (shoulder joints ${r1(2 * S[2])} cm apart)`); set('Grip width', 'peak', `Constant (${sw.width[0]}-${sw.width[1]} cm over the loop)`);
  set('Elbow flexion', 'setup', `${d(BB.elbowOf(Wt, 'r'))} (arms straight, not locked)`); set('Elbow flexion', 'peak', `${d(BB.elbowOf(Wb, 'r'))} at the bottom`);
  set('Upper arm angle', 'setup', `${d(uaAng(Wt))} from perpendicular to the trunk`); set('Upper arm angle', 'peak', `${d(uaAng(Wb))} at the bottom (${tiltBot >= 0 ? 'toward the feet' : 'back toward the head'})`);
  set('Tempo', 'setup', `Top ${T.h} s`); set('Tempo', 'peak', `${r1(T.b - T.h)} s down, ${r1(T.p - T.b)} s pause, ${r1(T.r - T.p)} s up, ${r1(T.D - T.r)} s at the top`);
  if (opt.rows) opt.rows(set, res);
  const tf = V.angle(V.sub(W0.neck_c7.p, W0.pelvis.p), [0, 1, 0]);
  ex.checks.measure = { name: 'trunkFlexion', min: Math.floor(tf - 3), max: Math.ceil(tf + 3) };
  console.log(`${name}: wrote ${L.write(ex)}\n  keys ${path.length} flexBot ${flexBot} bar top ${bt.c.map(r1)} bottom ${bb.c.map(r1)} elbow ${r1(BB.elbowOf(Wt, 'r'))}/${r1(BB.elbowOf(Wb, 'r'))} ua ${r1(uaAng(Wt))}/${r1(uaAng(Wb))}\n  sweep ${JSON.stringify(sw)} head ${JSON.stringify(head2)} ez ${JSON.stringify(ezc)} kink ${r1(kink)} keyWidthErr ${gripErr.toFixed(2)}`);
  const fails = [];
  if (sw.widthRange > 1.0 || gripErr > 0.5) fails.push('hands do not stay on the bar at a constant grip width');
  if (sw.barFloor < 0 || (bar !== 'ez' && sw.barBody < 0) || head2.d < 2 || (bar === 'ez' && (ezc.d < 0.3 || kink > 4))) fails.push('bar too close to the body or head');
  if (sw.slide > 0.05) fails.push('planted feet slide');
  if (sw.floor < -0.5) fails.push('body through the floor');
  if (opt.checks) for (const [ok, msg] of opt.checks(res)) if (!ok) fails.push(msg);
  if (fails.length) { console.error(`FAIL ${meta.exercise.id}: ${fails.join('; ')}`); process.exitCode = 1; }
  return res;
}

/* ---------------- standing barbell overhead press ---------------- */
// The press of author-barbell-half-kneeling-shoulders-press.js on a standing base (b3-curls.js standing: feet planted,
// `stance` = half the ankle spacing, knees soft): bar from the front of the shoulders past the face (head back a little,
// bar path pushed forward just enough to clear the chin and nose) to straight arms overhead over the shoulders; shoulder
// blades rise and rotate up. Both arms on the bar at every key (b6-01 segment, mirrored, constant grip width).
// opt: { GW, stance, toeOut, bx, by (bar start relative to the shoulder joint), pron, name, rows(set, info) }
function standPress(meta, opt) {
  const H = require('./hips'), K = require('./b4-shoulders3'), P5 = require('./b5-bbpress'), F6 = require('./b6-01'), S5 = require('./b5-bbsquat'), EQ = require('./equip');
  const { GW = 58, stance = 11, toeOut = 8, bx = 13, by = 7, PRON = 150, EW = 0.1, TOPD = -0.4, name } = opt;
  const st = C.standing({}, { stance, toeOut, sc: { protract: 6, elevate: 4 } });
  const contacts = st.contacts, P0 = st.base;
  if (opt.drop) P0.root.pos[1] = r1(P0.root.pos[1] - opt.drop); // narrow stance: lower the hips a touch so the straight legs reach the floor
  const lerp = (a, b, f) => a + (b - a) * f;
  const headBack = (f) => Math.sin(Math.PI * Math.min(1, f / 0.8));
  const body = (f) => {
    const p = clone(P0), g = F6.smooth(f), h = headBack(f);
    p.ch.sc_r = { protract: r1(lerp(6, 2, g)), elevate: r1(lerp(4, 22, g)) }; p.ch.sc_l = clone(p.ch.sc_r);
    p.ch.neck_c7 = { rot: 0, flex: r1(-7 * h) }; p.ch.head_c1 = { rot: 0, flex: r1(-9 * h) };
    return p;
  };
  const SEEDS = [[30, 30, -80, 125, 135], [20, 40, -60, 120, 135], [40, 20, -100, 130, 135], [0, 15, -50, 130, 120], [50, 45, -90, 115, 150]];
  const bar = (W, p, f) => {
    const S = W.shoulder_r.p, zm = W.neck_c7.p[2];
    const Rg = BB.reachG(p, 5) - TOPD, dz = GW / 2 - (S[2] - zm), dx = 1.5;
    const top = [S[0] + dx, S[1] + Math.sqrt(Rg * Rg - dz * dz - dx * dx), zm];
    const bot = [S[0] + bx, S[1] + by, zm];
    const c = [lerp(bot[0], top[0], F6.smooth(f)), lerp(bot[1], top[1], f), zm];
    return F6.clearFront(W, c, GW / 2 - 8, f < 0.85 ? 1.5 : 0.5);
  };
  const spec = {
    body, bar,
    elbow: (W, f, c) => { const S = W.shoulder_r.p, g = [c[0], c[1], c[2] + GW / 2], dir = V.norm(V.add(V.scale(V.norm(opt.elbowDir || [0.35, -0.75, 0.55]), 1 - F6.smooth(f)), V.scale(V.norm(V.sub(g, S)), F6.smooth(f)))); return V.add(S, V.scale(dir, L.UA)); },
    elbowW: () => 0.5,
    palm: () => V.norm([1, opt.py ?? 0.35, 0]), thumb: [0, 0, -1], dirW: 0.5,
    wrist: (f) => lerp(-25, -10, f),
    extra: (f) => { const r = F6.smooth(Math.max(0, (f - 0.7) / 0.3)); return [(W, q) => [(q.ch.wrist_r.pron - PRON) * 0.06, (q.ch.elbow_r.flex - 5) * EW * r]]; },
  };
  const path = F6.segment(spec, contacts, GW, { n: 12, seeds: SEEDS });
  const ph = Object.fromEntries(meta.timeline.phases.map((x) => [x.id, x])), D = meta.timeline.duration;
  const t0 = ph.press.start, t1 = ph.press.end, t2 = ph.lower.start, t3 = ph.lower.end;
  const n = path.length - 1, poses = { bottom: path[0].pose, top: path[n].pose };
  const kf = [{ t: 0, pose: 'bottom' }, { t: t0, pose: 'bottom' }];
  for (let i = 1; i < n; i++) { poses[`k${i}`] = path[i].pose; kf.push({ t: +(t0 + (t1 - t0) * path[i].f).toFixed(3), pose: `k${i}` }); }
  kf.push({ t: t1, pose: 'top' }, { t: t2, pose: 'top' });
  for (let i = n - 1; i >= 1; i--) kf.push({ t: +(t2 + (t3 - t2) * (1 - path[i].f)).toFixed(3), pose: `k${i}` });
  kf.push({ t: t3, pose: 'bottom' }, { t: D, pose: 'bottom' });
  const ex = H.module_(meta, contacts, poses, kf);
  ex.props = [BB.barbellProp(), ...(opt.props || [])];
  let head = { d: 1e9 };
  const sw = BB.sweep(ex, { skip: /^(hand|thumb|forearm)_|^deltoid_/, planted: ['leg_r', 'leg_l'], probe: (W) => { const c = P5.clearHead(W); if (c.d < head.d) head = c; } });
  const rest = BB.sweep(ex, {}, 150);
  const Wb = L.fk(poses.bottom, contacts), Wt = L.fk(poses.top, contacts);
  const set = H.setKin(ex), d = (v) => `≈${Math.round(v)}°`, bt = EQ.barAt(Wt, BB.GRIP).c;
  set('Shoulder elevation', 'setup', `${d(K.humElev(Wb))} with the bar at the front of the shoulders`); set('Shoulder elevation', 'peak', `${d(K.humElev(Wt))} overhead`);
  set('Elbow flexion', 'setup', d(BB.elbowOf(Wb, 'r'))); set('Elbow flexion', 'peak', `${d(BB.elbowOf(Wt, 'r'))} (arms straight)`);
  set('Bar path', 'setup', `Front of the shoulders, ${GW} cm overhand grip (shoulder joints ${r1(2 * Wb.shoulder_r.p[2])} cm apart)`); set('Bar path', 'peak', `Over the shoulder joints at the top (${r1(bt[0] - Wt.shoulder_r.p[0])} cm in front of them); ${r1(head.d)} cm or more from the face on the way up`);
  set('Tempo', 'setup', `Brace ${t0} s at the shoulders`); set('Tempo', 'peak', `${r1(t1 - t0)} s up, ${r1(t2 - t1)} s at the top, ${r1(t3 - t2)} s down, ${r1(D - t3)} s reset`);
  const info = { Wb, Wt, sw, ex, contacts, set, d };
  if (opt.rows) opt.rows(set, info);
  ex.checks.measure = { name: 'rootTravel', min: 0, max: 2 };
  const lim = S5.limits(ex), rep = H.loopReport(ex, { planted: ['leg_r', 'leg_l'] });
  console.log(`${name}: wrote ${L.write(ex)}\n  ${JSON.stringify(rep)}\n  sweep ${JSON.stringify(sw)} restOnDelts ${rest.barBody} head ${JSON.stringify(head)} gripErr ${path.worst.toFixed(2)} keys ${n + 1} limits ${JSON.stringify(lim)}\n  bottom elbow ${BB.elbowOf(Wb, 'r').toFixed(0)} top elbow ${BB.elbowOf(Wt, 'r').toFixed(0)}`);
  const bad = [];
  if (sw.widthRange > 1.0 || path.worst > 0.5) bad.push('grip width');
  if (sw.barFloor < 0 || sw.barBody < 0 || head.d < 0 || rest.barBody < -1.5) bad.push('bar collision');
  if (rep.slide > 0.05) bad.push('planted contacts slide');
  if (Object.keys(lim).length) bad.push(`joint limits ${JSON.stringify(lim)}`);
  if (bad.length) { console.error(`FAIL ${meta.exercise.id}: ${bad.join('; ')}`); process.exitCode = 1; }
  return info;
}

/* ---------------- barbell hinges: Romanian deadlift (any stance), RDL to row, row from the floor ---------------- */
// Standing barbell hinge of author-barbell-stiff-legged-deadlift.js (b3-back.js hinge: root balanced so the body + bar
// centre of mass stays over mid-foot; b5-bbhinge.js hangBar: the bar hangs from straight arms just clear of the legs),
// generalised: stance half-width / toe-out, knees pushed out over the toes (kneeOut), grip width, knee bend held at the
// bottom, depth by hip flexion. Arms inside the knees are checked against the legs.
function hingeBase(cfg) {
  const { makeFamily } = require('./lunge'), Bk = require('./b3-back'), Xh = require('./b5-bbhinge');
  const F = makeFamily({ toe: cfg.toe ?? 6, half: cfg.half ?? 11 });
  if (cfg.kneeOut) { const t = (cfg.toe ?? 6) * R.DEG; for (const c of F.contacts) { const sd = c.id.endsWith('_r') ? 1 : -1; c.pole = [+Math.cos(t).toFixed(4), 0, +(sd * Math.sin(t)).toFixed(4)]; } }
  const feet = { r: { c: 'flat', x: 0 }, l: { c: 'flat', x: 0 } }, state = {};
  const GUESS = [[60, 20, 30, 5, 150], [80, 40, 0, 5, 100], [40, 10, 20, 5, 160], [0, 10, 0, 5, 90]];
  // zr: the bar shaft is kept clear of the legs and hips between z = -zr and zr (a wide stance puts the thighs outside the
  // hands, so the whole inner shaft must pass in front of them: the placement of b7-11.js deadlift); otherwise hangBar
  const FRONT = L.rig.shapes.filter((sh) => /^(thigh|quad|shank|calf|foot)_|^(pelvis|abdomen)$/.test(sh.id));
  const frontClear = (W, x, y, zr) => { let best = 1e9; for (let k = -10; k <= 10; k++) { const pt = [x, y, (k / 10) * zr]; for (const sh of FRONT) best = Math.min(best, Bk.shapeDist(W, sh, pt) - require('./equip').BAR.shaftR); } return best; };
  const place = (p) => {
    const W0 = L.fk(p, F.contacts), S = W0.shoulder_r.p, Rg = BB.reachG(p) - 0.4, z = cfg.gw / 2, clear = cfg.clear ?? 1.0;
    const at = (y) => { let a = Math.min(BB.legX(W0, y), W0.ankle_r.p[0]) - 10, b = a + 70; for (let i = 0; i < 36; i++) { const m = (a + b) / 2; if (frontClear(W0, m, y, cfg.zr) > clear) b = m; else a = m; } return b; };
    let ya = -10, yb = S[1];
    for (let i = 0; i < 36; i++) { const y = (ya + yb) / 2; if (V.len(V.sub([at(y), y, z], S)) > Rg) ya = y; else yb = y; }
    return [at(yb), yb, 0];
  };
  const arms = (p) => {
    if (!cfg.zr) return Xh.hangBar(p, F.contacts, { gw: cfg.gw, clear: cfg.clear ?? 1.0, state, guesses: GUESS });
    const q = Xh.barArms(p, place(p), cfg.gw, { palm: [-1, 0, 0], thumb: [0, 0, -1], dirW: 1.5, guesses: GUESS, extra: [(W, qq) => [(qq.ch.elbow_r.flex - 4) * 0.3]] }, state);
    return q;
  };
  const sp = Object.assign({ l5: -3, t12: 1, t6: 2 }, cfg.spine || {});
  const hinge = (pitch, knee, g) => Bk.hinge(F, { pitch: r1(pitch), knee: r1(knee), feet, spine: { l5: r1(sp.l5 * g), t12: r1(sp.t12 * g), t6: r1(sp.t6 * g) }, sc: { protract: r1(2 + 4 * g), elevate: r1(-2 - 3 * g) }, kg: cfg.kg ?? 25, midfoot: 5, arms });
  return { F, hinge, state };
}
const ARM_SH = ['upperarm', 'biceps', 'forearm', 'hand'].flatMap((x) => [`${x}_r`, `${x}_l`]), LEG_SH = ['thigh', 'quad', 'shank', 'calf'].flatMap((x) => [`${x}_r`, `${x}_l`]);
function rdl(meta, cfg) {
  const Bk = require('./b3-back'), Xh = require('./b5-bbhinge'), H = require('./hips'), EQ = require('./equip'), P5 = require('./b5-bbpress');
  const { F, hinge, state } = hingeBase(cfg);
  const KNEE_TOP = cfg.kneeTop ?? 5, KNEE_B = cfg.kneeB ?? 18, HIP_MAX = cfg.hipMax ?? 110, GW = cfg.gw;
  let pa = -30, pb = -110;
  for (let i = 0; i < 20; i++) { const pm = (pa + pb) / 2, r = hinge(pm, KNEE_B, 1); if (r.pose.ch.hip_r.flex < HIP_MAX) pa = pm; else pb = pm; }
  const PITCH_B = r1((pa + pb) / 2);
  const at = (f) => { const g = f * f * (3 - 2 * f) * 0.35 + f * 0.65; const p = hinge(PITCH_B * g, KNEE_TOP + (KNEE_B - KNEE_TOP) * Math.min(1, f / 0.3), g).pose; delete p.__bar; return p; };
  const FS = [0, 0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.88, 1], N = FS.length - 1;
  const poses = {};
  FS.forEach((f, i) => { poses[`h${i}`] = at(f); });
  const ph = Object.fromEntries(meta.timeline.phases.map((x) => [x.id, [x.start, x.end]])), D = meta.timeline.duration;
  let keyframes, rowInfo = null;
  if (!cfg.row) keyframes = [{ t: 0, pose: 'h0' }, ...Xh.eased('h', FS, ph.lower[0], ph.lower[1]), ...Xh.eased('h', FS, ph.rise[0], ph.rise[1], true), { t: D, pose: 'h0' }];
  else {
    // row at the bottom: the hinge held, the bar rowed from the hang to the lower ribs / upper belly (author-barbell-reverse-
    // grip-bent-over-row.js recipe, overhand), then lowered back to the hang before standing up
    const P0 = clone(poses[`h${N}`]), W0 = F.fk(P0), C0 = EQ.barAt(W0, BB.GRIP).c.slice();
    const SC = [{ protract: P0.ch.sc_r.protract, elevate: P0.ch.sc_r.elevate }, { protract: -14, elevate: -1 }];
    const inside = V.lerp(W0.pelvis.p, W0.neck_c7.p, cfg.row.up ?? 0.4);
    const C1 = Xh.touchAlong(W0, [inside[0], inside[1], 0], L.Q.rot(W0.spine_l5.q, [1, 0, 0]), GW / 2 - 6, { margin: 0.8 });
    const st = { guess: state.guess, keep: true };
    const rowAt = (f) => {
      const g = f * f * (3 - 2 * f) * 0.4 + f * 0.6, p = clone(P0);
      p.ch.sc_r = { protract: r1(SC[0].protract + (SC[1].protract - SC[0].protract) * g), elevate: r1(SC[0].elevate + (SC[1].elevate - SC[0].elevate) * g) }; p.ch.sc_l = clone(p.ch.sc_r);
      const c = V.add(V.lerp(C0, C1, g), [3 * Math.sin(Math.PI * g), 0, 0]);
      const W = L.fk(p, F.contacts), E = Xh.elbowAt(W, cfg.row.eu ?? -20, cfg.row.ez ?? 10);
      return Xh.barArms(p, c, GW, { palm: null, thumb: [0, 0, -1], elbow: E, elbowW: 0.15 + 0.65 * g, dirW: 1.0, wristW: 0.3, extra: [(Wq, qq) => [(qq.ch.wrist_r.pron - (cfg.row.pron ?? P0.ch.wrist_r.pron)) * 0.05 * (1 - g)]] }, st);
    };
    const RS = cfg.row.RS || [0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.25, 0.3, 0.33, 0.36, 0.39, 0.42, 0.45, 0.48, 0.52, 0.56, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1], M = RS.length - 1;
    for (let i = 1; i <= M; i++) poses[`r${i}`] = Bk.wrapPose(rowAt(RS[i]));
    // the bottom of the hinge re-solved with the row objectives (same bar point), so the row starts on its own branch
    st.guess = null; st.nearest = false; const st2 = { guess: state.guess, keep: true }; Object.assign(st, st2); poses[`h${N}`] = Bk.wrapPose(rowAt(0));
    const rk = (t0, t1, rev) => Xh.eased('r', RS, t0, t1, rev).filter((k) => k.pose !== 'r0').map((k) => k);
    keyframes = [{ t: 0, pose: 'h0' }, ...Xh.eased('h', FS, ph.lower[0], ph.lower[1]), ...rk(ph.row[0], ph.row[1]), { t: ph.squeeze[1], pose: `r${M}` }, ...rk(ph.release[0], ph.release[1], true), ...Xh.eased('h', FS, ph.rise[0], ph.rise[1], true), { t: D, pose: 'h0' }];
    // drop duplicate times
    keyframes = keyframes.filter((k, i) => i === 0 || k.t > keyframes[i - 1].t || (k.t === keyframes[i - 1].t && false));
    rowInfo = { C0, C1, st, Wt: F.fk(poses[`r${M}`]) };
  }
  const ex = H.module_(meta, F.contacts, poses, keyframes);
  ex.props = [BB.barbellProp(), ...(cfg.props || [])];
  let armLeg = { d: 1e9 };
  const sw = BB.sweep(ex, { fixed: ['ankle_r', 'ankle_l', 'toe_r', 'toe_l'], probe: (W, pz, t) => { if (cfg.armsInside) { const c = P5.shapesClear(W, ARM_SH, LEG_SH); if (c.d < armLeg.d) armLeg = { d: r1(c.d), a: c.a, b: c.b, t: +t.toFixed(2) }; } } });
  const Wt = F.fk(poses.h0), Wb = F.fk(poses[`h${N}`]), bb = EQ.barAt(Wb, BB.GRIP), pB = poses[`h${N}`];
  const set = H.setKin(ex), d = (v) => `≈${Math.round(v)}°`;
  set('Hip flexion', 'setup', `${d(poses.h0.ch.hip_r.flex)} standing`); set('Hip flexion', 'peak', `${d(pB.ch.hip_r.flex)} (joint channel) at the bottom`);
  set('Knee flexion', 'setup', d(Bk.kneeOf(Wt, 'r'))); set('Knee flexion', 'peak', `${d(Bk.kneeOf(Wb, 'r'))}, held soft`);
  set('Trunk inclination', 'setup', `${d(Bk.trunkLean(Wt))} from vertical`); set('Trunk inclination', 'peak', `${d(Bk.trunkLean(Wb))} from vertical, back flat`);
  set('Bar path', 'setup', `Bar against the thighs, grip ${GW} cm (handle centres)`); set('Bar path', 'peak', `Bar ${r1(bb.c[1])} cm up at the bottom (knee joints ${r1(Wb.knee_r.p[1])} cm), plates ${r1(EQ.barMinY(Wb, { grip: BB.GRIP }))} cm off the floor`);
  const info = { Wt, Wb, bb, sw, pB, F, armLeg, rowInfo, set, d, poses, ph, D };
  if (cfg.rows) cfg.rows(set, info);
  const pk = require('./b6-14').fitMeasure(ex, cfg.measure || 'hipFlexion');
  const err = Math.max(state.err || 0, rowInfo ? rowInfo.st.err : 0);
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  bottom pitch ${PITCH_B}, hip ${pB.ch.hip_r.flex}, knee ${r1(Bk.kneeOf(Wb, 'r'))}, trunk ${r1(Bk.trunkLean(Wb))}, bar ${bb.c.map(r1)} peak ${r1(pk)}${rowInfo ? ` row ${rowInfo.C0.map(r1)} -> ${EQ.barAt(rowInfo.Wt, BB.GRIP).c.map(r1)} elbow ${r1(Bk.elbowOf(rowInfo.Wt, 'r'))}` : ''}\n  sweep ${JSON.stringify(sw)} gripErr ${err.toFixed(2)} armLeg ${JSON.stringify(armLeg)}`);
  const bad = [];
  if (sw.widthRange > 1.0 || err > 0.5) bad.push('hands do not stay on the bar at a constant grip width');
  if (sw.barFloor < 0 || sw.barBody < (cfg.minBody ?? 0)) bad.push(`plates through the floor or bar through the body ${JSON.stringify(sw.barBodyAt)}`);
  if (sw.slide > 0.05 || sw.drift > 0.05) bad.push('planted feet move');
  if (pB.ch.hip_r.flex > 139) bad.push('hip flexion at the rig limit');
  if (cfg.armsInside && armLeg.d < -1) bad.push(`arms through the legs ${JSON.stringify(armLeg)}`);
  if (bad.length) { console.error(`FAIL ${meta.exercise.id}: ${bad.join('; ')}`); process.exitCode = 1; }
  return info;
}

module.exports = { ezAxes, ezCurlPoses, declineBase, extPress, standPress, hingeBase, rdl };
