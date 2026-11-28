// Authoring helpers for the b7-11 gear plug-in (src/gear/b7-11-bars.js): the safety squat bar body-mounted on the upper
// back and the fat (thick-handled) barbell. The SSB geometry constants are read from the plug-in file itself, so the
// clearance checks here use exactly what the player draws. Units: cm, world axes (+X forward, +Y up, +Z the figure's
// right). The SSB is placed at spine_t6 + offset in the T6 joint frame (src/player.js placeHeld, single-joint body mount);
// rig v2 matches the drawn body, no mesh offsets.
const fs = require('fs');
const path = require('path');
const L = require('../lib');
const { V, Q, r1 } = L;
const EQ = require('./equip');
const X = require('./b5-bbhinge');

const SRC = fs.readFileSync(path.join(__dirname, '../../src/gear/b7-11-bars.js'), 'utf8');
const B711 = (0, eval)(`(${SRC.match(/const B711 = (\{.*\});/)[1]})`);
const SSB = B711.SSB;

const ssbProp = (offset, { plateD = 45, plates = 1, id = 'safety_bar' } = {}) => ({ id, kind: 'barbell', size: [220, plateD, plateD], plates, attach: { joint: 'spine_t6', offset: offset.map(r1) }, params: { shape: 'ssb_b711', plateD, plates } });
const fatProp = ({ plateD = 45, plates = 1, gripD = 5, id = 'fat_bar' } = {}) => ({ id, kind: 'barbell', size: [220, plateD, plateD], plates, attach: { joint: 'wrist_r', with: 'wrist_l', grip: 'bar' }, params: { shape: 'fat_b711', gripD } });

// world point of a local SSB point (cm) for a given T6 offset
const ssbAt = (W, offset, p) => V.add(W.spine_t6.p, Q.rot(W.spine_t6.q, V.add(offset, p)));
const ssbDir = (W, d) => V.norm(Q.rot(W.spine_t6.q, d));
// grip point (middle of the rubber grip) and handle axis (forward along the handle), right side; s = -1 for the left
function ssbGrip(W, offset, s = 1) {
  const h1 = [SSB.handleMid[0], SSB.handleMid[1], s * SSB.handleMid[2]], h2 = [SSB.handle[0], SSB.handle[1], s * SSB.handle[2]];
  const a = [h1[0] + (h2[0] - h1[0]) * 0.45, h1[1] + (h2[1] - h1[1]) * 0.45, h2[2]], e = [h2[0] + (h2[0] - h1[0]) * 0.25, h2[1] + (h2[1] - h1[1]) * 0.25, h2[2]];
  return { p: ssbAt(W, offset, V.scale(V.add(a, e), 0.5)), ax: ssbDir(W, V.sub(e, a)) };
}
// capsules [a, b, r, tag] and plate discs, world
function ssbGeometry(W, offset, { plateD = 45, plates = 1 } = {}) {
  const P = (p) => ssbAt(W, offset, p), caps = [], discs = [];
  caps.push([P([0, 0, -SSB.yokeHalf + 4]), P([0, 0, SSB.yokeHalf - 4]), SSB.padR, 'pad']);
  for (const s of [1, -1]) {
    caps.push([P([0, 0, s * SSB.yokeHalf]), P([SSB.fwd * 0.5, -SSB.drop * 0.6, s * (SSB.sleeveIn - 4)]), 1.6, 'camber']);
    caps.push([P([SSB.fwd, -SSB.drop, s * SSB.sleeveIn]), P([SSB.fwd, -SSB.drop, s * SSB.sleeveOut]), 2.5, 'sleeve']);
    caps.push([P([0, 0, s * SSB.handleRoot]), P([SSB.handleMid[0], SSB.handleMid[1], s * SSB.handleMid[2]]), 1.5, 'handle']);
    caps.push([P([SSB.handleMid[0], SSB.handleMid[1], s * SSB.handleMid[2]]), P([SSB.handle[0], SSB.handle[1], s * SSB.handle[2]]), 1.5, 'handle']);
    for (let i = 0; i < plates; i++) discs.push({ c: P([SSB.fwd, -SSB.drop, s * (SSB.plateX + i * 6 + 2.75)]), ax: ssbDir(W, [0, 0, 1]), r: plateD / 2, w: 5.5 });
  }
  return { caps, discs };
}
const discMinY = (dd) => dd.c[1] - dd.r * Math.sqrt(Math.max(0, 1 - dd.ax[1] * dd.ax[1])) - (dd.w / 2) * Math.abs(dd.ax[1]);
const ssbMinY = (W, offset, o) => { const g = ssbGeometry(W, offset, o); return Math.min(...g.discs.map(discMinY), ...g.caps.map(([a, b, r]) => Math.min(a[1], b[1]) - r)); };
// clearance from the body; parts: which capsule tags to test (the pad rests on the traps: test it separately)
function ssbClear(W, offset, { tags = ['camber', 'sleeve', 'handle'], plates = true, skip = /^(hand|thumb|forearm)_/ } = {}) {
  const g = ssbGeometry(W, offset); g.caps = g.caps.filter((c) => tags.includes(c[3])); if (!plates) g.discs = [];
  return X.barGeomClear(W, g, skip);
}
module.exports = { B711, SSB, ssbProp, fatProp, ssbAt, ssbGrip, ssbGeometry, ssbMinY, ssbClear };
