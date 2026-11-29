// Authoring helpers for the b8-53 asymmetric bar (src/gear/b8-53-asymbar.js): a one-hand 'dumbbell' prop with
// params.shape 'asym_bar'. The bar runs from the grip point out past the thumb to the loaded end.
const L = require('../lib');
const { R, V, rig } = L;
const D = require('./dumbbell');
const SB = require('./b3-back');
const PARAMS = { shape: 'asym_bar', length: 45, stub: 5, d: 2.8, plateD: 18, plateT: 3, plateAt: 4 };
const prop = (side = 'r', params = {}) => ({ id: 'asymBar', kind: 'dumbbell', size: [50, 18, 18], attach: { joint: `wrist_${side}`, grip: 'handle' }, params: Object.assign({}, PARAMS, params) });
const shapeById = Object.fromEntries(rig.shapes.map((s) => [s.id, s]));
// grip point, unit direction toward the loaded end (out of the thumb side) and the plate centre, world cm
function barAt(W, side = 'r', params = PARAMS) {
  const d = D.dumbbellAt(W, side, 'handle'), th = R.shapeWorld(W, shapeById[`thumb_${side}`]).c;
  const dir = V.dot(V.sub(th, d.c), d.ax) >= 0 ? d.ax : V.scale(d.ax, -1);
  const plate = V.add(d.c, V.scale(dir, params.length - params.plateAt));
  return { grip: d.c, dir, end: V.add(d.c, V.scale(dir, params.length)), plate, plateR: params.plateD / 2 };
}
// clearance of the bar (radius 1.4) and plate (sphere of its radius, conservative) from body shapes other than the
// gripping hand and forearm, and from the floor
function barClear(W, side = 'r', params = PARAMS) {
  const b = barAt(W, side, params), own = new RegExp(`^(hand|thumb|forearm)_${side}$`);
  let best = { d: 1e9 };
  for (const s of rig.shapes) {
    if (own.test(s.id)) continue;
    for (let k = 2; k <= 10; k++) { const p = V.add(b.grip, V.scale(b.dir, (params.length * k) / 10)); const dd = SB.shapeDist(W, s, p) - 1.4; if (dd < best.d) best = { d: +dd.toFixed(2), shape: s.id, at: k / 10 }; }
    const dp = SB.shapeDist(W, s, b.plate) - b.plateR; if (dp < best.d) best = { d: +dp.toFixed(2), shape: s.id, at: 'plate' };
  }
  best.floor = +(Math.min(b.plate[1] - b.plateR, b.end[1]) ).toFixed(2);
  return best;
}
module.exports = { PARAMS, prop, barAt, barClear };
