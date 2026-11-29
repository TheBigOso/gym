// Batch 8, package b8-12: lifts that start with the bar on the upper back (snatch balance, heaving snatch balance,
// behind-the-neck push press). Built on the b6-02.js oly() kit (body configs with planted feet, both arms solved onto the
// bar at every key and in-between on one continuous branch, so the grip width stays constant), with a back-rack arm spec:
// the bar on the upper traps behind the neck, palms forward, elbows down and back.
// backLift(meta, cfg): cfg = { GW, half, toe, dip: body cfg, drive: body cfg, catch / absorb / rise: body cfgs, label,
//   catchArm: 'ptop' (locked overhead), rows(set, info) }.
const L = require('../lib');
const { V, r1 } = L;
const BB = require('./barbell');
const EQ = require('./equip');
const H = require('./hips');
const Bk = require('./b3-back');
const W6 = require('./b6-02');

function backLift(meta, cfg) {
  const E = (k, d) => +(process.env[k] ?? d);
  const O = W6.oly({ GW: cfg.GW, env: Object.assign({ HALF: cfg.half ?? 15, TOE: cfg.toe ?? 12, PUP: 0.62, EO: 0.8, PDX: -1, PRANGE: '-20,200', EXM: 2 }, process.env) });
  const { F, flat, roll, sc, ARM, K, poses, errs, seq, S_, sphere } = O;
  if (cfg.make) Object.assign(cfg, cfg.make(O));
  const T = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, [p.start, p.end]])), D = meta.timeline.duration, ph = meta.timeline.phases.map((p) => p.id);
  const [pSet, pDip, pLift, pStand, pLower] = ph;
  // bar on the upper back: behind the neck, just above the shoulder joints; elbows down and back; palms forward
  const BACK = { bar: (W) => { const c = [W.neck_c7.p[0] - E('BX', 6), S_(W)[1] + E('BY', 5), 0]; return c; }, elbow: (W) => sphere(S_(W), [-0.35, -0.75, 0.55]), elbowW: 0.5, th: E('BTH', 10) };
  const BACKUP = { bar: (W) => [W.neck_c7.p[0] - E('BX', 6) - 1, S_(W)[1] + E('BY', 5) + (cfg.launch ?? 3), 0], elbow: (W) => sphere(S_(W), [-0.35, -0.6, 0.7]), elbowW: 0.5, th: E('BTH', 10) };
  const stand = { feet: flat, knee: 4, pitch: 0, sc: sc(0, 10), neck: [2, 2] };
  O.addK('st', O.solve(stand, BACK, false));
  O.addK('st', O.solve(stand, BACK, true));
  let k = K.st;
  const t1 = T[pDip][0];
  k = O.link(k, 'dip', cfg.dip, BACK, 3, t1, T[pDip][1] - 0.1);
  seq.push({ t: T[pDip][1], name: 'dip' }); // hold the dip a moment
  const t0 = T[pLift][0], tl = T[pLift][1] - t0;
  k = O.link(k, 'drive', cfg.drive, BACKUP, 3, t0, t0 + tl * (cfg.driveF ?? 0.25));
  k = O.link(k, 'catch', cfg.catch, ARM.ptop, cfg.catchFr || [0.08, 0.16, 0.24, 0.32, 0.4, 0.48, 0.56, 0.64, 0.72, 0.8, 0.88, 0.95], t0 + tl * (cfg.driveF ?? 0.25), t0 + tl * 0.8, true);
  k = O.link(k, 'absorb', cfg.absorb, ARM.ptop, 2, t0 + tl * 0.8, T[pLift][1]);
  if (cfg.rise) k = O.link(k, 'rise', cfg.rise, ARM.ptop, 4, T[pStand][0] + 0.1, T[pStand][0] + (T[pStand][1] - T[pStand][0]) * 0.55);
  k = O.link(k, 'top', { feet: flat, knee: 5, pitch: 0, sc: sc(0, 24), neck: [-2, -2] }, ARM.ptop, 4, T[pStand][0] + (T[pStand][1] - T[pStand][0]) * (cfg.rise ? 0.6 : 0.2), T[pStand][1] - 0.15);
  const tL = T[pLower][0];
  // lowering from the lockout back onto the upper back: in-betweens as O.between() (body config, bar relative to the
  // shoulder and elbow direction interpolated) plus a continuity term on the arm's rotation channels, so the straight-arm
  // split (shoulder axial vs forearm rotation) carries smoothly into the bending arm
  {
    const Xh = require('./b5-bbhinge'), A = K.top, g0 = A.guess.slice();
    const Bk0 = O.solve(stand, BACK, true); O.state.guess = g0;
    const fr = [0.04, 0.08, 0.13, 0.19, 0.26, 0.34, 0.42, 0.5, 0.58, 0.66, 0.74, 0.82, 0.9, 0.96, 1];
    let prev = A.pose;
    fr.forEach((f, i) => {
      const c = O.P.lerpCfg(A.cfg, Bk0.cfg, f), rel = V.scale(Xh.slerpV(A.rel, Bk0.rel, f), V.len(A.rel) + (V.len(Bk0.rel) - V.len(A.rel)) * f);
      const pv = prev, cont = (W, qq) => [L.wrap(qq.ch.wrist_r.pron - pv.ch.wrist_r.pron) * E('CW', 0.08), L.wrap(qq.ch.shoulder_r.axial - pv.ch.shoulder_r.axial) * E('CW', 0.08)];
      const arm = { bar: (W) => V.add(S_(W), rel), elbow: (W) => sphere(S_(W), Xh.slerpV(A.e, Bk0.e, f)), elbowW: 0.25, th: A.th + (Bk0.th - A.th) * f, extra: [cont] };
      arm.extra.straight = false;
      const kk = O.solve(c, arm, true); kk.straight = false;
      const name = i === fr.length - 1 ? 'lw' : `lw_${i}`;
      O.addK(name, kk, tL + (T[pLower][1] - 0.3 - tL) * f); prev = kk.pose;
    });
  }
  const keyframes = [{ t: 0, pose: 'st' }, { t: t1, pose: 'st' }];
  for (const x of seq) keyframes.push({ t: x.t, pose: x.name });
  keyframes.push({ t: T[pStand][1], pose: 'top' });
  keyframes.sort((a, b) => a.t - b.t);
  const kf = []; for (const x of keyframes) { if (kf.length && Math.abs(kf[kf.length - 1].t - x.t) < 1e-4) { kf[kf.length - 1] = x; continue; } kf.push(x); }
  if (kf[kf.length - 1].pose !== 'st' || kf[kf.length - 1].t < D) kf.push({ t: D, pose: 'st' });
  // the lowering ends on the back rack: make the last lowering key the start pose
  // the kit unwraps rotation channels along the loop; shift each one by whole turns so it stays inside the schema's +-360
  for (const [j, c] of [['wrist_r', 'pron'], ['wrist_l', 'pron'], ['shoulder_r', 'axial'], ['shoulder_l', 'axial'], ['shoulder_r', 'plane'], ['shoulder_l', 'plane']]) {
    const vals = Object.values(poses).map((q) => q.ch[j] && q.ch[j][c]).filter((v) => typeof v === 'number').sort((a, b) => a - b);
    if (!vals.length) continue; const k = Math.round(vals[Math.floor(vals.length / 2)] / 360);
    if (k) for (const q of Object.values(poses)) if (q.ch[j] && typeof q.ch[j][c] === 'number') q.ch[j][c] = r1(q.ch[j][c] - 360 * k);
  }
  const ex = H.module_(meta, F.contacts, poses, kf);
  ex.props = [BB.barbellProp()];
  const sw = BB.sweep(ex, { skip: /^(hand|thumb|forearm)_/, probe: (W, pz, t, o) => { const g = EQ.barGeometry(EQ.barAt(W, BB.GRIP)); let hd = 1e9; for (const [a, b, r] of g.caps.slice(0, 1)) for (const id of ['head', 'jaw', 'nose', 'neck', 'hair']) { const c = EQ.segmentClear(W, a, b, r, { skip: new RegExp(`^(?!${id}$)`) }); hd = Math.min(hd, c.d); } if (hd < (o.head ?? 1e9)) { o.head = hd; o.headAt = +t.toFixed(2); } } }, 1100);
  const jump = O.P.jumps(ex);
  const Wn = (n) => L.fk(poses[n], F.contacts);
  const info = { O, K, Wn, sw, T, D, ph, Bk, GW: cfg.GW, F };
  const set = H.setKin(ex);
  cfg.rows(set, info);
  const knee = (W) => Math.max(Bk.kneeOf(W, 'r'), Bk.kneeOf(W, 'l'));
  const kc = Math.max(...Object.keys(poses).map((n) => knee(Wn(n)))); // deepest key (the catch, or the dip of a push press)
  ex.checks.measure = { name: 'kneeFlexion', min: Math.floor(kc - 6), max: Math.ceil(kc + 10) };
  const maxErr = Math.max(...Object.values(errs));
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  maxErr ${maxErr} at ${Object.entries(errs).sort((a, b) => b[1] - a[1])[0]}\n  sweep ${JSON.stringify(sw)}\n  jump ${JSON.stringify(jump)} knee ${r1(kc)}`);
  if (sw.widthRange > 2.0 || maxErr > 0.6) { console.error('FAIL: hands do not stay on the bar at a constant grip width'); process.exitCode = 1; }
  if (sw.barFloor < -0.1 || sw.barBody < -0.3 || (sw.head ?? 1) < 0) { console.error('FAIL: bar or plates through the floor or the body'); process.exitCode = 1; }
  if (sw.slide > 0.05) { console.error('FAIL: planted feet slide'); process.exitCode = 1; }
  return ex;
}
module.exports = { backLift };
