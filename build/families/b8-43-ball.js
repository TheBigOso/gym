// b8-43: one-arm dumbbell work lying with the upper back on a stability ball (hips up level with the knees, feet flat):
// fly, hammer press and pullover. The right arm works; the left hand rests on the stomach. Key wishes in world cm
// (lying face up, head toward -X, chest facing +Y, right arm on the +Z side).
const L = require('../lib');
const { V, r1, clone } = L;
const B = require('./b8-43');
const { F, S } = B;

function supineBase() {
  const base = B.ballSupine();
  const W = L.fk(base.pose, base.contacts);
  // left hand on the stomach: wrist just above the abdomen surface, palm down
  const belly = B.extreme(W, 'abdomen', [0, 1, 0]);
  const rest = B.leftRest(base.pose, [r1(belly[0] - 2), r1(belly[1] + 3.5), -7], [0, -1, 0.2], { plane: 60, elev: 40, axial: 0, flex: 80, pron: 90 });
  const restErr = rest.__err; delete rest.__err;
  return { base, rest, restErr };
}
const D = Math.PI / 180;
const WISH = {
  // fly: arm vertical over the shoulder (palm in) -> out to the side about level with the trunk (palm up), elbow soft
  fly: (f) => (W, Sh) => { const d = B.arc([0.02, 1, 0.06], [0.05, -0.1, 1], f); return { wrist: B.dirPt(Sh, d, L.reach(14 + 12 * f)), hint: B.arc([0.6, 0, 1], [0.7, -0.7, 0], f), wElbow: 0.5, palm: B.arc([0, 0, -1], [0, 1, -0.05], f), wPalm: 3 }; },
  // hammer press: forearm vertical over an elbow tucked about 30-40 degrees from the trunk -> arm straight up over the shoulder
  press: (f) => (W, Sh) => {
    const e0 = V.add(Sh, V.scale(V.norm([0.42, -0.62, 0.66]), L.UA)), w0 = V.add(e0, [0, L.FA, 0]), w1 = V.add(Sh, [0, L.reach(10), 1]);
    const k = B.ss(f), w = V.add(V.lerp(w0, w1, k), [0, 0, 3 * Math.sin(Math.PI * f)]);
    return { wrist: w, hint: [0.45, -0.6, 0.7], wElbow: 0.6, palm: [0, 0, -1], wPalm: 3, thumb: [-1, 0, 0], wThumb: 1 };
  },
  // pullover: arm vertical over the chest -> arched back over the head to about level with the trunk, elbow soft
  pull: (f) => (W, Sh) => { const d = B.arc([0.05, 1, -0.05], [-1, -0.08, 0.02], f); return { wrist: B.dirPt(Sh, d, L.reach(22)), hint: B.arc([0.3, 0, 1], [0, 0.5, 1], f), wElbow: 0.4, palm: B.arc([0, 0, -1], [0, 1, -0.3], f * 0.5), wPalm: 2 }; },
};
// keys: f values for the right arm; phases: setup (top), lower (top -> bottom), hold (bottom), raise (bottom -> top), reset
function build(meta, kind, { fs = [0, 0.25, 0.5, 0.75, 1], props = [], kin } = {}) {
  const { base, rest, restErr } = supineBase();
  const names = fs.map((f) => `k${Math.round(f * 100)}`);
  const guess = { fly: { plane: 90, elev: 90, axial: 0, flex: 14, pron: 90 }, press: { plane: 40, elev: 50, axial: -40, flex: 100, pron: 90 }, pull: { plane: 90, elev: 90, axial: 0, flex: 22, pron: 90 } }[kind];
  const sol = B.armSeq(base.pose, names.map((n, i) => [n, WISH[kind](fs[i]), { protract: r1(kind === 'press' ? 2 + 6 * (1 - fs[i]) * 0 + 6 * fs[i] : 4), elevate: 0 }]), guess);
  const poses = {}; for (const n of names) poses[n] = B.one(base.pose, sol.P[n], rest);
  const T = B.phaseT(meta), top = kind === 'press' ? names[names.length - 1] : names[0], bot = kind === 'press' ? names[0] : names[names.length - 1];
  const down = kind === 'press' ? [...names].reverse() : names, up = [...down].reverse();
  const keyframes = B.kf([[0, top], [T.setup.end, top], ...B.run(down.slice(1), T.lower.start, T.lower.end), [T.hold.end, bot], ...B.run(up.slice(1), T.raise.start, T.raise.end), [meta.timeline.duration, top]]);
  const ball = B.ballProbe(base.ball, { sides: ['r'] });
  const W = (n) => L.fk(poses[n], base.contacts);
  return B.finish(meta, base, poses, keyframes, {
    props: [base.ball.prop, ...S.handProps(['r']), ...props], sides: ['r'], measure: 'rootTravel', measurePad: 1, ball, info: { armErr: sol.maxErr, restErr },
    kin: kin ? (set) => kin(set, W(top), W(bot)) : null,
  });
}
module.exports = { build, supineBase, WISH };
