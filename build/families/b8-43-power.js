// b8-43: dumbbell clean and jerk family (two dumbbells or one), built on b4-power.js (clean keys from the hang or the
// floor, quarter-squat or deep catch) plus the jerk: a push jerk (dip, drive onto the balls, re-bend under straight arms,
// stand) or a split jerk (keys from author-dumbbell-split-jerk.js: dip, drive, flight, split landing, recovery).
//   cj({ start: 'hang' | 'floor', deep, jerk: 'push' | 'split', single }) -> { poses, keyframes, contacts, phases, rep, ... }
// Phases (for the meta): returned as [[id, label, start, end]] so the meta's timeline matches the keys.
const L = require('../lib');
const { V, r1, clone } = L;
const P = require('./b4-power');
const H = require('./hips');

function cj({ start = 'hang', deep = false, jerk = 'push', single = false } = {}) {
  const F = P.makeFamily({ toe: start === 'floor' ? 10 : 8, half: start === 'floor' ? 12 : 11 });
  if (start === 'floor') for (const c of F.contacts) c.pole = [1, 0, (c.id.endsWith('_r') ? 1 : -1) * 0.6];
  const Bd = P.cleanBodies(F), A = Object.assign({}, P.CLEAN_ARMS);
  const flatFeet = Bd.stand.feet;
  if (deep) { // squat clean: catch low and ride it down into a front squat, then stand
    Object.assign(Bd.catch, { knee: 60, pitch: -14 }); Object.assign(Bd.absorb, { knee: 70, pitch: -22, spine: { l5: -3, t12: 0, t6: 0 } });
    Object.assign(Bd.rise, { knee: 40, pitch: -10 });
  }
  if (start === 'floor') {
    Object.assign(A, { stand: P.hangKey(1, 8, 5) });
    A.floor = P.hangKey(0, 12, 4); A.knee = P.hangKey(0, 12, 4);
    const floorCfg = (pitch) => ({ feet: flatFeet, knee: 110, pitch, shX: 9, spine: { l5: -2, t12: 4, t6: 5 }, sc: { protract: 10, elevate: -9 }, neck: [-14, -12] });
    let pa = -20, pb = -85;
    for (let i = 0; i < 20; i++) { const pm = (pa + pb) / 2, q = P.handArm(P.body(F, floorCfg(pm)), A.floor, {}); if (P.B.dbFloor(L.fk(q, F.contacts), 'r') > 4.3) pa = pm; else pb = pm; }
    Bd.floor = floorCfg(r1((pa + pb) / 2));
    Bd.knee = { feet: flatFeet, knee: 42, shX: 9, pitch: r1(Bd.floor.pitch * 0.95), spine: { l5: -3, t12: 0, t6: 1 }, sc: { protract: 7, elevate: -5 }, neck: [-10, -8] };
  }
  // jerk bodies
  const flat = (x = 0, o = {}) => Object.assign({ c: 'flat', x }, o);
  const ball = (x, o = {}) => Object.assign({ c: 'ball', x }, o);
  const roll = (pitch) => ({ c: 'roll', pitch, ballX: F.BALL_X });
  const sc = (e, p = 4) => ({ protract: p, elevate: e });
  Object.assign(Bd, {
    jrack: { feet: flatFeet, knee: 5, pitch: 0, sc: sc(6) },
    dip: { feet: flatFeet, knee: 24, pitch: 1, sc: sc(6) },
    drive: { feet: { r: roll(22), l: roll(22) }, knee: 3, pitch: 1, sc: sc(12, 2) },
    top: { feet: flatFeet, knee: 4, pitch: 0, sc: sc(20, 0) },
    p50: { feet: flatFeet, knee: 4, pitch: 0, sc: sc(10, 2) },
  });
  Object.assign(A, { jrack: P.RACK, dip: P.RACK, drive: P.NEUTRAL_UP([14, 6, 8], [22, -12, 12]), top: P.OVERHEAD, p50: P.PRESS_MID });
  const K = (name, t, n) => ({ name, t, cfg: Bd[name], arm: A[name], n });
  // clean part
  let keys, t;
  if (start === 'floor') {
    keys = [K('floor', 0), { same: 'floor', t: 0.5 }, K('knee', 1.05, 1), K('hang', 1.25), K('ext', 1.42, 2), K('pull', 1.55, 2), K('turn', 1.66, 1), K('catch', 1.77, 1), K('absorb', deep ? 2.0 : 1.95)];
    t = deep ? 2.0 : 1.95;
  } else {
    keys = [K('stand', 0), { same: 'stand', t: 0.5 }, K('h50', 0.85), K('hang', 1.2), { same: 'hang', t: 1.32 }, K('ext', 1.5, 2), K('pull', 1.63, 2), K('turn', 1.74, 1), K('catch', 1.85, 1), K('absorb', deep ? 2.1 : 2.02)];
    t = deep ? 2.1 : 2.02;
  }
  const tRise = t + (deep ? 0.6 : 0.43), tRack = tRise + (deep ? 0.6 : 0.4);
  keys.push(K('rise', tRise, deep ? 1 : 0), K('rack', tRack), { same: 'rack', t: tRack + 0.5 });
  const phases = [];
  const j0 = tRack + 0.5;
  // jerk part (times relative to j0)
  let jEnd;
  if (jerk === 'push') {
    Object.assign(Bd, {
      fly: { feet: { r: flat(0, { lift: 2.5, w: 0 }), l: flat(0, { lift: 2.5, w: 0 }) }, knee: 6, pitch: 0, sc: sc(16, 1) },
      jcatch: { feet: flatFeet, knee: 30, pitch: -1, sc: sc(20, 0) },
      jsettle: { feet: flatFeet, knee: 33, pitch: -1, sc: sc(20, 0) },
    });
    const pDrive = P.body(F, clone(Bd.drive));
    Bd.fly.rootY = r1(pDrive.root.pos[1] - 3); Bd.fly.x = 0;
    Object.assign(A, { fly: P.PRESS_MID, jcatch: P.OVERHEAD, jsettle: P.OVERHEAD });
    keys.push(K('dip', j0 + 0.35), { same: 'dip', t: j0 + 0.43 }, K('drive', j0 + 0.59), K('fly', j0 + 0.7), K('jcatch', j0 + 0.82), K('jsettle', j0 + 0.95), { same: 'jsettle', t: j0 + 1.2 },
      K('top', j0 + 1.75, 1), { same: 'top', t: j0 + 2.15 });
    jEnd = j0 + 2.15;
  } else {
    const FX = 34, BX = -50, SP = -8, KS = 58, KB = 45;
    Object.assign(Bd, {
      split: { feet: { r: flat(FX), l: ball(BX) }, knee: KS, pitch: SP, x: (FX + BX) / 2, sc: sc(20, 0) },
      settle: { feet: { r: flat(FX), l: ball(BX) }, knee: KS + 4, pitch: SP, x: (FX + BX) / 2, sc: sc(20, 0) },
      rec1a: { feet: { r: flat(FX * 0.5, { lift: 5, w: 0 }), l: ball(BX) }, knee: 22, side: 'l', pitch: 0, x: BX * 0.45, sc: sc(20, 0) },
      rec1: { feet: { r: flat(0), l: ball(BX) }, knee: 28, pitch: 0, x: BX * 0.3, sc: sc(20, 0) },
      rec2u: { feet: { r: flat(0), l: ball(BX + 3, { lift: 3, w: 0 }) }, knee: 18, pitch: 0, x: BX * 0.2, sc: sc(20, 0) },
      rec2a: { feet: { r: flat(0), l: flat(BX * 0.5, { lift: 6, w: 0 }) }, knee: 8, pitch: 0, x: -2, sc: sc(20, 0) },
    });
    for (const [n, kf] of [['split', 0], ['settle', 4]]) {
      const c = Bd[n], cost = (x, y) => { const W = L.fk(F.build({ root: [x, y, 0], pitch: c.pitch, spine: { l5: 0, t12: 0, t6: 0 }, feet: c.feet }), F.contacts); return (P.kneeOf(W, 'r') - c.knee) ** 2 + (P.kneeOf(W, 'l') - KB - kf * 0.6) ** 2; };
      let best = { c: 1e9 };
      for (let x = -25; x <= 15; x += 1) for (let y = 60; y <= 95; y += 0.5) { const v = cost(x, y); if (v < best.c) best = { c: v, x, y }; }
      Object.assign(c, { x: best.x, rootY: best.y });
    }
    const pDrive = P.body(F, clone(Bd.drive));
    Bd.rec2u.x = r1(Bd.rec1.x * 0.6);
    Bd.fly = { feet: { r: flat(FX * 0.5, { lift: 5, w: 0 }), l: flat(BX * 0.5, { lift: 9, w: 0 }) }, rootY: r1(pDrive.root.pos[1] - 7), x: r1(Bd.split.x * 0.5), pitch: 0, sc: sc(16, 1) };
    Bd.land = { feet: { r: flat(FX, { lift: 1.5, w: 0 }), l: ball(BX, { lift: 2, w: 0 }) }, rootY: r1(Bd.split.rootY + 3), x: Bd.split.x, pitch: SP, sc: sc(19, 0) };
    Object.assign(A, { fly: P.PRESS_MID, land: P.NEUTRAL_UP([3, 50, 1], [3, 28, 10]), split: P.OVERHEAD, settle: P.OVERHEAD, rec1a: P.OVERHEAD, rec1: P.OVERHEAD, rec2u: P.OVERHEAD, rec2a: P.OVERHEAD });
    keys.push(K('dip', j0 + 0.35), { same: 'dip', t: j0 + 0.43 }, K('drive', j0 + 0.59), K('fly', j0 + 0.69), K('land', j0 + 0.77), K('split', j0 + 0.83), K('settle', j0 + 1.0), { same: 'settle', t: j0 + 1.6 },
      K('rec1a', j0 + 1.85), K('rec1', j0 + 2.1), K('rec2u', j0 + 2.2), K('rec2a', j0 + 2.37), K('top', j0 + 2.6), { same: 'top', t: j0 + 2.9 });
    jEnd = j0 + 2.9;
  }
  // lower: overhead -> shoulders -> sides (-> floor)
  const tR = jEnd + 0.65, tRk = tR + 0.6;
  keys.push(K('p50', tR, 1), { ref: 'rack', t: tRk, n: 1 }, { same: 'rack', t: tRk + 0.3 }, K('low1', tRk + 0.7, 1), K('low2', tRk + 1.05, 1));
  let end;
  if (start === 'floor') { keys.push({ ref: 'knee', t: tRk + 1.6, n: 1 }, { ref: 'floor', t: tRk + 2.05, n: 1 }, { same: 'floor', t: tRk + 2.7 }); end = tRk + 2.7; }
  else { keys.push({ ref: 'stand', t: tRk + 1.45, n: 1 }, { same: 'stand', t: tRk + 2.05 }); end = tRk + 2.05; }
  const { poses, keyframes, err } = P.chain(F, keys, { both: !single });
  if (single) for (const n in poses) { const s = poses[n].ch.sc_r; poses[n].ch.sc_l = { protract: 2, elevate: Math.min(4, s.elevate) }; poses[n].ch.shoulder_l = { plane: 30, elev: 10, axial: 0 }; poses[n].ch.elbow_l = { flex: 14 }; poses[n].ch.wrist_l = { pron: 70, flex: 0, dev: 0 }; }
  const st = start === 'floor' ? 0.5 : 1.32;
  phases.push(['setup', start === 'floor' ? 'Set at the floor' : 'Hinge to the hang', 0, st], ['clean', 'Clean', st, tRack + 0.5], ['jerk', jerk === 'push' ? 'Push jerk' : 'Split jerk', tRack + 0.5, jEnd], ['lower', 'Lower', jEnd, end]);
  return { F, poses, keyframes, err, phases, end, jEnd, tRack, st };
}
// loop checks shared by the authors
function check(ex, F, single) {
  const held = single ? [{ side: 'r', grip: 'handle' }] : ['r', 'l'].map((side) => ({ side, grip: 'handle' }));
  const rep = P.B.sweep(ex, { held });
  const jump = P.jumps(ex);
  const lr = F.report(ex);
  const bad = [];
  if (rep.slide > 0.05) bad.push(`planted feet slide ${rep.slide}`);
  if (rep.dbFloor < 0 || rep.dbBody < -3) bad.push(`dumbbell through the floor or the body ${rep.dbFloor} ${rep.dbBody}`);
  if (lr.floor < -0.5) bad.push(`below the floor ${lr.floor}`);
  return { rep, jump, lr, bad };
}
const kneeMax = (poses, contacts) => { let m = 0; for (const n in poses) { const W = L.fk(poses[n], contacts); m = Math.max(m, P.kneeOf(W, 'r'), P.kneeOf(W, 'l')); } return m; };
module.exports = { cj, check, kneeMax, P, H };
