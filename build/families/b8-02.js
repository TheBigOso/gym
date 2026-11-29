// b8-02 family: single-arm lever pulldown / high-row variants on the arcPress engine (build/families/gear-g3m.js), the
// left hand resting on the left thigh and the left lever on its stop; plus an alternating-arm builder for arcPress results.
//   onePull(spec)  meta from lever-front-pulldown (metaFrom, one-sided) + arcPress type 'pulldown' with only the right arm
//   alternate(R, meta, T) rebuilds a bilateral arcPress result as right rep then left rep (the idle arm holds the start)
const L = require('../lib');
const { V, r1, clone } = L;
const H = require('./hips');
const C = require('./eq-cable');
const CH = require('./b3-chest');
const GL = require('./gear-lever');
const G3 = require('./gear-g3m');
const B7 = require('./b7-01');

function onePull(spec) {
  const meta = B7.metaFrom({
    id: spec.id, name: spec.name, base: spec.base || 'lever-front-pulldown', url: spec.url, aliases: spec.aliases,
    uni: true, addStab: ['obliques_r', 'obliques_l'], keepLeft: ['obliques_l'],
    set: Object.assign({
      'exercise.equipment': spec.equipment,
      'exercise.muscleNotes.obliques_r': 'Keep the trunk square against the one-sided pull.', 'exercise.muscleNotes.obliques_l': 'Keep the trunk from leaning toward the working side.',
    }, spec.set || {}),
    cues: spec.cues, mistakes: spec.mistakes, kin: spec.kin,
  });
  let rest = null, roller = null;
  const R = G3.arcPress(meta, {
    type: 'pulldown', seq: true, NK: spec.NK ?? 14, params: spec.stack ? {} : { stack: null },
    prep: (b) => { rest = G3.restHandOnThigh(b); },
    arc: spec.arc,
    extra: (W0) => { const top = Math.max(W0.knee_r.p[1], W0.hip_r.p[1]) + 8.5; roller = [r1(W0.knee_r.p[0] - 10), r1(top + 5.5), 0]; return { pads: [{ c: roller, size: [44, 11], kind: 'roller', post: true }] }; },
    palm: spec.palm, wPalm: spec.wPalm ?? 0.4, g0: spec.g0, g1: spec.g1,
    elbow0: spec.elbow0, elbow1: spec.elbow1 || ((W0, S, Fr, G0, G1) => V.add(S, V.scale(V.norm(V.sub(G1, S)), L.UA))),
    range: (A1) => G3.rangeOf(0, A1, 3),
    uni: (p) => { const q = clone(p); for (const j of ['shoulder', 'elbow', 'wrist']) q.ch[`${j}_l`] = clone(rest.ch[`${j}_l`]); return q; },
    partSkip: { seat: /^(hand|thumb|forearm)_/, pad0: /^(hand|thumb|forearm)_/ },
  });
  G3.kinPress(R, Object.assign({ grip: spec.gripText, top: 'with the arm long overhead', bottom: spec.bottomText || 'with the hand beside the upper chest', tempo: ['Pause 0.5 s with the arm long', '1.3 s down, 0.4 s squeeze, 2 s up'],
    rows: { Shoulder: [`Arm overhead (elevation ${G3.deg(R.poses.top.ch.shoulder_r.elev)})`, `Upper arm down beside the trunk (${G3.deg(R.poses.bottom.ch.shoulder_r.elev)})`], 'Anti-rotation': ['Trunk square, left hand on the thigh', 'No lean toward the working side'] } }, spec.kinOpt || {}));
  console.log(G3.summary(spec.name, R));
  return R;
}

// alternating arms from a bilateral arcPress result R (poses top / downN / bottom / upN, both arms mirrored).
// T: { D, r: [t0, tb, tp, tr] right rep, l: [...] left rep }. Rewrites R.ex poses / keyframes; returns them.
function alternate(R, T) {
  const J = ['shoulder', 'elbow', 'wrist'], P = R.poses, top = P.top;
  const n = Object.keys(P).filter((k) => /^down\d+$/.test(k)).length + 1;
  const seq = [top, ...Array.from({ length: n - 1 }, (_, i) => P[`down${i + 1}`]), P.bottom]; // start -> turnaround
  const work = (p, side) => { const q = clone(p), idle = side === 'r' ? 'l' : 'r'; for (const j of J) q.ch[`${j}_${idle}`] = clone(top.ch[`${j}_${idle}`]); return q; };
  const poses = { top: clone(top) }, keyframes = [{ t: 0, pose: 'top' }, { t: T.r[0], pose: 'top' }];
  for (const side of ['r', 'l']) {
    const [t0, tb, tp, tr] = T[side];
    for (let i = 1; i < n; i++) { const nm = `${side}d${i}`; poses[nm] = work(seq[i], side); keyframes.push({ t: +(t0 + ((tb - t0) * i) / n).toFixed(3), pose: nm }); }
    poses[`${side}bot`] = work(seq[n], side); keyframes.push({ t: tb, pose: `${side}bot` }, { t: tp, pose: `${side}bot` });
    for (let i = n - 1; i >= 1; i--) { const nm = `${side}u${i}`; poses[nm] = work(seq[i], side); keyframes.push({ t: +(tp + ((tr - tp) * (n - i)) / n).toFixed(3), pose: nm }); }
    keyframes.push({ t: tr, pose: 'top' });
  }
  keyframes.push({ t: T.D, pose: 'top' });
  R.ex.poses = poses; R.ex.keyframes = keyframes;
  return { poses, keyframes };
}
module.exports = { onePull, alternate };
