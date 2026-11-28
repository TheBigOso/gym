// b7-33: wall slide half squat (reps and hold) shared builder. The squat family (squat.js) with the back on a wall as in
// author-bodyweight-wall-squat.js / author-dumbbell-goblet-wall-sit.js: the pelvis moves straight down the wall (no pitch,
// no travel), feet planted about 34 cm out, hands on the hips (lunge.js handsOnHips). Half squat: knees to about 60 degrees.
const L = require('../lib');
const { V, rig, r1 } = L;
const F = require('./squat');
const { makeFamily } = require('./lunge');
const H = require('./b7-33');
const LF = makeFamily({ toe: 8, half: 15 });
const THIGH = V.len(rig.byId.knee_r.offset);
function wallHalfSquat(m, { keyframes, depths, kneeBottom = 60 }) {
  const STANCE = 15, FOOT_X = 34;
  const { ex: ex0, report: r, contacts, poses } = F.author({
    stance: STANCE, toe: 8, footX: FOOT_X, rootX: 0, kneeTop: 22, kneeBottom, pitchTop: 0, pitchBottom: 0, backBottom: 0, kneeOut: 0.5,
    spine: { l5: 0, t12: 0, t6: 0 }, armsFn: (p) => LF.handsOnHips(p), lead: 1.0, settle: 0.25, depths, keyframes,
  }, m);
  const back = -8.6; // rearmost back point on the clay body (bodyweight wall squat)
  const props = [{ id: 'wall', kind: 'wall', center: [r1(back - 5), 0, 0], size: [10, 180, 160] }];
  const ex = H.assemble(m, { contacts, poses, keyframes: ex0.keyframes, props });
  return { ex, r, contacts, poses, STANCE, FOOT_X, back, THIGH };
}
module.exports = { wallHalfSquat };
