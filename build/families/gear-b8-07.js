// Authoring helpers for src/gear/b8-07-cablebars.js (shaped cable bars). The props are ordinary two-hand cable bars
// (kind 'cable', attachment 'bar', same grip points and checks as a straight bar); only the drawn mesh changes.
//  - szBar(anchor, { width, camber, length, id }): SZ (EZ) cable bar, grip points `width` cm apart.
//  - parallelBar(anchor, { width, handle, depth, id }): wide parallel-grip (neutral) bar, handles `width` cm apart.
//  - half(prop): the half-length (cm) to use for bar-to-body clearance checks.
const szBar = (anchor, { width = 30, camber = 4, length = 70, id = 'bar' } = {}) =>
  ({ id, kind: 'cable', attachment: 'bar', size: [length, 3, 3], anchor: anchor.slice(), attach: { joint: 'wrist_r', with: 'wrist_l' }, params: { shape: 'sz', width, camber, length } });
const parallelBar = (anchor, { width = 50, handle = 14, depth = 7, id = 'bar' } = {}) =>
  ({ id, kind: 'cable', attachment: 'bar', size: [width + 4, 3, 3], anchor: anchor.slice(), attach: { joint: 'wrist_r', with: 'wrist_l' }, params: { shape: 'parallel', width, handle, depth } });
const half = (pr) => (pr.params && pr.params.shape === 'parallel' ? pr.params.width / 2 + 2 : (pr.size[0] || 50) / 2);
module.exports = { szBar, parallelBar, half };
