// Authoring helpers for the b8-42 arm blaster (src/gear/b8-42-armblaster.js): a curved plate across the front of the trunk
// at elbow height, on a strap round the neck, body-mounted on spine_t12 so it rides with the trunk.
//  - blasterProp(W, opt): builds the prop from a reference pose: the plate's ends sit just inside the elbows and a little
//    below them (the upper arms rest against them), the middle arcs forward round the belly with `gap` cm of clearance
//    (body shapes); the strap runs from the ends up over the shoulders and round the back of the neck.
//  - blasterPts(W, prop): plate sample points in world cm for clearance checks.
const L = require('../lib');
const { V, Q, rig, r1 } = L;
const EQ = require('./equip');

const JOINT = 'spine_t12';
const loc = (W, p) => Q.rot(Q.conj(W[JOINT].q), V.sub(p, W[JOINT].p));
const wor = (W, p) => V.add(W[JOINT].p, Q.rot(W[JOINT].q, p));
const TRUNK = rig.shapes.filter((s) => !/^(hand|thumb|forearm|upperarm|biceps|triceps|deltoid)_/.test(s.id)).flatMap((s) => (s.bilateral ? [`${s.id}_r`, `${s.id}_l`] : [s.id]));
function bodyClear(W, p) { let d = 1e9; for (const id of TRUNK) d = Math.min(d, EQ.pointShape(W, p, id)); return d; }

function blasterProp(W, { inset = 5.5, drop = 3, gap = 2.5, n = 9, h = 8, id = 'armBlaster' } = {}) {
  const eR = loc(W, W.elbow_r.p), y = r1(eR[1] - drop), zEnd = eR[2] - inset, xEnd = eR[0] + 1.5;
  const plate = [];
  for (let i = 0; i <= n; i++) {
    const z = -zEnd + (2 * zEnd * i) / n;
    // forward until clear of the trunk at the top, middle and bottom of the plate height
    let x = xEnd;
    const ok = (xx) => [-h / 2, 0, h / 2].every((dy) => bodyClear(W, wor(W, [xx, y + dy, z])) > gap);
    while (!ok(x) && x < 60) x += 0.25;
    plate.push([r1(x), y, r1(z)]);
  }
  // smooth: the centre line never bends back toward the body between the ends
  for (let k = 0; k < 3; k++) for (let i = 1; i < n; i++) plate[i][0] = r1(Math.max(plate[i][0], (plate[i - 1][0] + plate[i + 1][0]) / 2));
  const sR = loc(W, W.shoulder_r.p), c7 = loc(W, W.neck_c7.p);
  const up = (z) => [[plate[z > 0 ? n : 0][0], y + h / 2, plate[z > 0 ? n : 0][2]], [r1(sR[0] + 6), r1(sR[1] + 4), r1(Math.sign(z) * (sR[2] - 9))], [r1(c7[0] - 2), r1(c7[1] - 1), r1(Math.sign(z) * 7)]];
  const strap = [...up(-1), [r1(c7[0] - 6), r1(c7[1] - 2), 0], ...up(1).reverse()];
  return { id, kind: 'stick', size: [r1(2 * zEnd), h, 1], attach: { joint: JOINT, offset: [0, 0, 0] }, params: { shape: 'arm_blaster', plate, h, t: 0.8, strap } };
}
// plate sample points (world cm): along the centre line, at three heights
function blasterPts(W, pr) {
  const pts = [], P = pr.params.plate, h = pr.params.h;
  for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < 4; k++) { const p = V.lerp(P[i], P[i + 1], k / 4); for (const dy of [-h / 2, 0, h / 2]) pts.push(wor(W, [p[0], p[1] + dy, p[2]])); }
  return pts;
}
module.exports = { JOINT, blasterProp, blasterPts, bodyClear };
