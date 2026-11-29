// b8-52 gear helpers: the ankle weight (src/gear/b8-52-ankleweight.js), a padded cuff drawn on the 'dumbbell' held-item
// kind as a body-mounted item. It rides on the knee joint frame (whose Y axis runs exactly along the shank), centred
// `above` cm above the ankle joint.
//  - ankleWeight(side, opt): the prop. opt: { id, above (cm above the ankle, default 7), r (cuff radius), h (height), color }.
//  - cuffClear(W, side, ids, opt): clearance (cm) from the cuff (a capsule along the shank) to other body shapes.
const L = require('../lib');
const { R, V, rig } = L;
const SHANK = V.len(rig.byId.ankle_r.offset);
function ankleWeight(side = 'r', { id = `ankle_weight_${side}`, above = 7, r = 5.6, h = 9, color } = {}) {
  const pr = { id, kind: 'dumbbell', size: [h, 2 * r, 2 * r], attach: { joint: `knee_${side}`, offset: [0, -(SHANK - above), 0] }, params: { shape: 'ankle_weight', r, h } };
  if (color) pr.color = color;
  return pr;
}
function cuffClear(W, side, ids, { above = 7, r = 5.6, h = 9 } = {}) {
  const A = W[`ankle_${side}`].p, K = W[`knee_${side}`].p, u = V.norm(V.sub(K, A));
  const a = V.add(A, V.scale(u, above - h / 2)), b = V.add(A, V.scale(u, above + h / 2));
  let best = { d: 1e9 };
  for (const s of rig.shapes) {
    if (!ids.includes(s.id)) continue;
    const g = R.shapeWorld(W, s);
    const pts = g.kind === 'capsule' ? [0, 0.25, 0.5, 0.75, 1].map((t) => [V.add(g.a, V.scale(V.sub(g.b, g.a), t)), g.r[0] + (g.r[1] - g.r[0]) * t]) : [[g.c, Math.min(...g.axes.map((x) => V.len(x)))]];
    for (const [p, rr] of pts) {
      const ab = V.sub(b, a), t = Math.max(0, Math.min(1, V.dot(V.sub(p, a), ab) / V.dot(ab, ab))), q = V.add(a, V.scale(ab, t));
      const d = V.len(V.sub(p, q)) - rr - r; if (d < best.d) best = { d: +d.toFixed(2), id: s.id };
    }
  }
  return best;
}
module.exports = { ankleWeight, cuffClear, SHANK };
