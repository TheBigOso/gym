// Lever Glute Press (GymVisual; movement reference only, the page could not be read): kneeling on all fours on a glute
// press machine (prop kind 'lever_machine', one lever arm behind the athlete carrying a foot pad), hands under the
// shoulders and the left knee under the hip on the machine's low deck. The right sole presses the pad: from the knee tucked
// under the hip the leg drives back and up until it is long and level with the hips, then returns. The motion is the
// authored band kneeling rear kick; the pivot is fitted to the sole's path and each key's right knee is nudged a little so
// the pad stays exactly on the sole. Authored on the right leg. Family build/families/b7-02.js footLever.
const F = require('./families/b7-02');
const L = require('./lib');
F.footLever('lever-glute-press', 'band-kneeling-rear-kick', { fit: { x: [-100, -10], y: [-40, 20] }, minR: 30, maxNudge: 25, gap: 1.0, padLen: 16, footX: 8, alignFoot: true, stack: (piv) => ({ x: Math.round(piv[0] - 28), z: 0, h: 100 }), keepProps: /^(mat)$/,
  edit: (ex, { M, rep, piv, Rr, nudge }) => { F.kinRow(ex, 'Lever', `Foot pad on the right sole; pivot (${piv[0]}, ${piv[1]} cm), arm ${L.r1(Rr)} cm`, `Lever swings ${L.r1(rep.arms.arm_r.range[1] - rep.arms.arm_r.range[0])}°; pad within ${rep.arms.arm_r.offArc} cm of the sole (knee nudged at most ${nudge.toFixed(1)}°)`); } });
