// Gear: the chest-supported (lying) T-bar row machine, drawn as a style of the lever machine (GEAR.prop('lever_machine')
// with params.style 'lying_tbar'). Every other lever machine is drawn as before (src/gear/lever.js, tbar-platform.js).
// The lever math is the lever machine's own (axis 'z', arms 'split', follow { grip: 'handle' }): both arms share one
// pivot and swing by the same angle, so together they are one rigid lever. Only the drawing differs (GYM-242):
//   - one frame: a floor base, a hinge bracket near the floor at the foot end, a seat and a 'back' pad (the incline chest
//     pad) on side posts that straddle the beam;
//   - ONE beam (moving, in the 'arm_r' group) from the pivot forward under the seat and the pad to a crossbar `rise` cm
//     below the handles, posts from the crossbar ends up to the two neutral handles (the grip points, P.end and its
//     mirror, outside the pad edges), and past the crossbar a short extension and a plate horn angled `horn` degrees up
//     from the beam with the plates at its outer end, below and in front of the chin. 'arm_l' is an empty group
//     (rotated like arm_r) so the base update and the GLB bake stay unchanged.
// Units: cm, prop-local (origin at the prop centre on the floor, +X forward, +Y up, +Z the athlete's right).
// params (besides the lever machine keys pivot, end, endRot, endSize, range):
//   style  'lying_tbar'
//   ltb    { rise: 34, ext: 10 (beam past the crossbar), horn: 35 (deg up from the beam), hornLen: 30, plateR: 20,
//            plates: 2, seat: { x0, x1, y, w } (seat top from x0 to x1 at height y), pad: { angle, len } (hinged at the
//            seat's front edge), posts: { z, x: [seat post x, pad strut x] } }
// Authoring: build/author-lever-lying-t-bar-row.js (uses ltbParts for the clearance checks, so the drawing and the checks
// share one geometry).
function ltbParts(params) {
  const P = Object.assign({ endRot: [0, 0, 0], endSize: [12, 1.6] }, params);
  const T = Object.assign({ rise: 34, ext: 10, horn: 35, hornLen: 30, plateR: 20, plates: 2 }, P.ltb || {});
  const S = Object.assign({ x0: -40, x1: 0, y: 45, w: 28 }, T.seat || {}), PD = Object.assign({ angle: 40, len: 80 }, T.pad || {});
  const PO = Object.assign({ z: 11, x: [-20, 15] }, T.posts || {});
  const piv = [P.pivot[0], P.pivot[1], 0], a = (PD.angle * Math.PI) / 180, dir = [Math.cos(a), Math.sin(a), 0], up = [-Math.sin(a), Math.cos(a), 0];
  const hinge = [S.x1, S.y, 0], t = 6;
  const padY = (x) => S.y + Math.tan(a) * (x - S.x1) - t / Math.cos(a); // pad underside height at x
  const st = [], mv = [];
  // static frame
  st.push({ t: 'box', id: 'seat', c: [(S.x0 + S.x1) / 2, S.y - t / 2, 0], s: [S.x1 - S.x0, t, S.w], m: 'uph' });
  st.push({ t: 'box', id: 'pad', c: [hinge[0] + dir[0] * PD.len / 2 - up[0] * t / 2, hinge[1] + dir[1] * PD.len / 2 - up[1] * t / 2, 0], s: [PD.len, t, S.w], rotZ: PD.angle, m: 'uph' });
  for (const z of [PO.z, -PO.z]) {
    st.push({ t: 'tube', id: 'seatpost', a: [PO.x[0], 0, z], b: [PO.x[0], S.y - t, z], r: 2.2, m: 'frame' });
    st.push({ t: 'tube', id: 'padstrut', a: [PO.x[1], 0, z], b: [PO.x[1], padY(PO.x[1]), z], r: 2.2, m: 'frame' });
    st.push({ t: 'box', id: 'rail', c: [(PO.x[0] + PO.x[1]) / 2, 1.5, z], s: [PO.x[1] - PO.x[0] + 12, 3, 4], m: 'frame' });
  }
  const xc = PO.x[0] - 6;
  st.push({ t: 'box', id: 'cross', c: [xc, 1.5, 0], s: [4, 3, 2 * PO.z + 4], m: 'frame' });
  st.push({ t: 'box', id: 'spine', c: [(piv[0] - 8 + xc) / 2, 1.5, 0], s: [xc - piv[0] + 8, 3, 6], m: 'frame' });
  for (const z of [8, -8]) st.push({ t: 'box', id: 'bracket', c: [piv[0], (piv[1] + 6) / 2, z], s: [10, piv[1] + 6, 2], m: 'frame' });
  st.push({ t: 'tube', id: 'axle', a: [piv[0], piv[1], -10], b: [piv[0], piv[1], 10], r: 1.8, m: 'steel' });
  // the moving lever at rest (lever angle 0)
  const C = [P.end[0], P.end[1], 0], hz = Math.abs(P.end[2]), Eb = [C[0], C[1] - T.rise, 0];
  const d = [Eb[0] - piv[0], Eb[1] - piv[1]], n = Math.hypot(d[0], d[1]), u = [d[0] / n, d[1] / n, 0];
  const F = [Eb[0] + u[0] * T.ext, Eb[1] + u[1] * T.ext, 0], hr = (T.horn * Math.PI) / 180;
  const h = [u[0] * Math.cos(hr) - u[1] * Math.sin(hr), u[0] * Math.sin(hr) + u[1] * Math.cos(hr), 0];
  const hAt = (s) => [F[0] + h[0] * s, F[1] + h[1] * s, 0];
  mv.push({ t: 'tube', id: 'beam', a: piv, b: F, r: 3, m: 'accent' });
  mv.push({ t: 'tube', id: 'hub', a: [piv[0], piv[1], -6], b: [piv[0], piv[1], 6], r: 4.2, m: 'frame' });
  mv.push({ t: 'tube', id: 'crossbar', a: [Eb[0], Eb[1], -hz], b: [Eb[0], Eb[1], hz], r: 2, m: 'accent' });
  for (const z of [hz, -hz]) mv.push({ t: 'tube', id: z > 0 ? 'post_r' : 'post_l', a: [Eb[0], Eb[1], z], b: [C[0], C[1], z], r: 1.8, m: 'accent' });
  for (const z of [hz, -hz]) mv.push({ t: 'handle', id: z > 0 ? 'handle_r' : 'handle_l', c: [C[0], C[1], z], rot: P.endRot, len: P.endSize[0], r: P.endSize[1] * 1.25 });
  mv.push({ t: 'tube', id: 'horn', a: F, b: hAt(T.hornLen), r: 2.5, m: 'steel' });
  const back = T.hornLen - 3 - T.plates * 4.4;
  mv.push({ t: 'tube', id: 'collar', a: hAt(back - 1.5), b: hAt(back), r: 4, m: 'frame' });
  for (let i = 0; i < T.plates; i++) mv.push({ t: 'tube', id: `plate${i}`, a: hAt(back + i * 4.4 + 0.3), b: hAt(back + i * 4.4 + 4), r: T.plateR, m: 'plate', disc: true });
  return { st, mv, piv, C, Eb, F, h, u, hz, T, plateC: hAt(back + T.plates * 2.2), padY };
}
if (typeof GEAR !== 'undefined') {
  const isLtb = (pr) => !!(pr && pr.params && pr.params.style === 'lying_tbar');
  const ltParams = (pr) => Object.assign({ axis: 'z', arms: 'split', follow: { grip: 'handle' }, range: [-180, 180], endRot: [0, 0, 0], endSize: [12, 1.6], pads: [], armPads: [] }, pr.params, { type: 'seated_row' });
  const ltBuild = (pr, ctx) => {
    const { THREE, U } = ctx, P = ltParams(pr), G = ltbParts(P), g = new THREE.Group();
    const M = {
      frame: ctx.iron(0x2b2f36), steel: ctx.steel(), uph: new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.75 }),
      accent: new THREE.MeshStandardMaterial({ color: pr.color ? new THREE.Color(pr.color) : 0xb8342e, roughness: 0.5, metalness: 0.3 }),
      plate: new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.7, metalness: 0.2 }), rub: new THREE.MeshStandardMaterial({ color: 0x23262c, roughness: 0.85 }),
    };
    const v3 = (p) => new THREE.Vector3(p[0] * U, p[1] * U, p[2] * U);
    const tube = (a, b, r, m) => { const A = v3(a), B = v3(b), d = B.clone().sub(A), L = Math.max(1e-4, d.length()); const t = new THREE.Mesh(new THREE.CylinderGeometry(r * U, r * U, L, 18), m); t.position.copy(A).addScaledVector(d, 0.5); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.multiplyScalar(1 / L)); return t; };
    const make = (it, rel) => {
      if (it.t === 'tube') return tube(rel(it.a), rel(it.b), it.r, M[it.m]);
      if (it.t === 'box') { const b = new THREE.Mesh(new THREE.BoxGeometry(it.s[0] * U, it.s[1] * U, it.s[2] * U), M[it.m]); b.position.copy(v3(rel(it.c))); if (it.rotZ) b.rotation.z = (it.rotZ * Math.PI) / 180; return b; }
      const hg = new THREE.Group(); hg.position.copy(v3(rel(it.c))); hg.rotation.set(...it.rot.map((v) => (v * Math.PI) / 180)); hg.add(tube([0, 0, -it.len / 2], [0, 0, it.len / 2], it.r, M.rub)); return hg;
    };
    for (const it of G.st) g.add(make(it, (p) => p));
    const moving = [];
    for (const id of ['arm_r', 'arm_l']) {
      const A = new THREE.Group(); A.name = id; A.userData.arm = id; A.position.copy(v3(G.piv)); g.add(A); moving.push(A);
      if (id !== 'arm_r') continue;
      const rel = (p) => [p[0] - G.piv[0], p[1] - G.piv[1], p[2]];
      for (const it of G.mv) { const m = make(it, rel); m.castShadow = true; A.add(m); }
    }
    g.userData.moving = moving; g.userData.lever = P;
    return g;
  };
  const wrapProp = (base) => Object.assign({}, base || {}, {
    build(pr, ctx) { return isLtb(pr) ? ltBuild(pr, ctx) : base.build(pr, ctx); },
    update(obj, live) { if (base && base.update) return base.update(obj, live); },
  });
  if (GEAR.props.lever_machine) GEAR.props.lever_machine = wrapProp(GEAR.props.lever_machine);
  const regP = GEAR.prop;
  GEAR.prop = function (kind, def) { return regP.call(this, kind, kind === 'lever_machine' ? wrapProp(def) : def); };
}
if (typeof module !== 'undefined' && module.exports) module.exports = { ltbParts };
