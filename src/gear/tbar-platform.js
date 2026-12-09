// Gear: the standing plate-loaded T-bar row machine, drawn as a style of the lever machine (GEAR.prop('lever_machine')
// with params.style 'tbar_platform'). Every other lever machine is drawn by src/gear/lever.js exactly as before.
// The lever math is the lever machine's own (axis 'z', arms 'split', follow { grip: 'handle' }): both arms share one
// pivot and swing by the same angle, so together they are one rigid T. Only the drawing differs:
//   - a low standing platform under the feet and a hinge bracket at its back end, holding the pivot;
//   - ONE beam (moving, in the 'arm_r' group) from the pivot forward between the legs to a point `rise` cm below the
//     handles, a short upright from there to a crossbar, neutral handles at the crossbar ends (the grip points, P.end
//     and its mirror), and a plate sleeve continuing the beam forward past the handles, loaded with plates at its
//     front end. 'arm_l' is an empty group (rotated like arm_r) so the base update and the GLB bake stay unchanged.
// Units: cm, prop-local (origin at the prop centre on the floor, +X forward, +Y up, +Z the athlete's right).
// params (besides the lever machine keys pivot, end, endRot, endSize, range):
//   style     'tbar_platform'
//   tbar      { rise: 30 (handles above the beam, cm), sleeve: 34 (sleeve length past the upright), plateR: 22,
//               plates: 2, platform: { x0, x1, w, h } (deck from x0 to x1, w wide, h high) }
// Authoring: build/author-lever-t-bar-row-plate-loaded.js (tbarParts there mirrors this geometry for the clearance
// checks).
{
  const isTbar = (pr) => !!(pr && pr.params && pr.params.style === 'tbar_platform');
  const tbParams = (pr) => Object.assign({ axis: 'z', arms: 'split', follow: { grip: 'handle' }, range: [-180, 180], endRot: [0, 0, 0], endSize: [12, 1.6], pads: [], armPads: [] }, pr.params, { type: 'seated_row' });
  const tbBuild = (pr, ctx) => {
    const { THREE, U } = ctx, P = tbParams(pr), T = Object.assign({ rise: 30, sleeve: 34, plateR: 22, plates: 2 }, P.tbar || {}), g = new THREE.Group();
    const frame = ctx.iron(0x2b2f36), st = ctx.steel(), deck = new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.9 });
    const accent = new THREE.MeshStandardMaterial({ color: pr.color ? new THREE.Color(pr.color) : 0xb8342e, roughness: 0.5, metalness: 0.3 });
    const plateM = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.7, metalness: 0.2 });
    const v3 = (p) => new THREE.Vector3(p[0] * U, p[1] * U, p[2] * U);
    const box = (c, s, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(s[0] * U, s[1] * U, s[2] * U), m); b.position.copy(v3(c)); return b; };
    const tube = (a, b, r, m) => { const A = v3(a), B = v3(b), d = B.clone().sub(A), L = Math.max(1e-4, d.length()); const t = new THREE.Mesh(new THREE.CylinderGeometry(r * U, r * U, L, 16), m); t.position.copy(A).addScaledVector(d, 0.5); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.multiplyScalar(1 / L)); return t; };
    const piv = [P.pivot[0], P.pivot[1], 0];
    // platform deck with a rim, the hinge bracket at its back end
    const pf = Object.assign({ x0: piv[0] - 14, x1: 40, w: 84, h: 6 }, T.platform || {});
    g.add(box([(pf.x0 + pf.x1) / 2, pf.h / 2, 0], [pf.x1 - pf.x0, pf.h, pf.w], deck));
    for (const z of [pf.w / 2 - 2, -(pf.w / 2 - 2)]) g.add(box([(pf.x0 + pf.x1) / 2, pf.h + 0.6, z], [pf.x1 - pf.x0, 1.2, 4], frame));
    for (const z of [8, -8]) g.add(box([piv[0], (pf.h + piv[1] + 6) / 2, z], [12, piv[1] + 6 - pf.h, 2], frame));
    g.add(tube([piv[0], piv[1], -10], [piv[0], piv[1], 10], 1.8, st));
    // the moving T (rest pose = lever angle 0)
    const moving = [];
    for (const id of ['arm_r', 'arm_l']) {
      const A = new THREE.Group(); A.name = id; A.userData.arm = id; A.position.copy(v3(piv)); g.add(A); moving.push(A);
      if (id !== 'arm_r') continue;
      const rel = (p) => [p[0] - piv[0], p[1] - piv[1], p[2]];
      const add = (m) => { m.castShadow = true; A.add(m); return m; };
      const C = [P.end[0], P.end[1], 0], Eb = [C[0], C[1] - T.rise, 0];
      const d = [Eb[0] - piv[0], Eb[1] - piv[1]], n = Math.hypot(d[0], d[1]), u = [d[0] / n, d[1] / n, 0];
      const along = (s) => [Eb[0] + u[0] * s, Eb[1] + u[1] * s, 0];
      add(tube(rel(piv), rel(Eb), 3, accent)); add(tube(rel([piv[0], piv[1], -6]), rel([piv[0], piv[1], 6]), 4.2, frame));
      add(tube(rel(Eb), rel(C), 2.4, accent));
      const hz = Math.abs(P.end[2]);
      add(tube(rel([C[0], C[1], -hz]), rel([C[0], C[1], hz]), 1.8, st));
      const [len, r] = P.endSize, rot = (P.endRot || [0, 0, 0]).map((v) => v * Math.PI / 180);
      const rub = new THREE.MeshStandardMaterial({ color: 0x23262c, roughness: 0.85 });
      for (const zz of [hz, -hz]) { const h = new THREE.Group(); h.position.copy(v3(rel([C[0], C[1], zz]))); h.rotation.set(...rot); h.add(tube([0, 0, -len / 2], [0, 0, len / 2], r * 1.25, rub)); A.add(h); }
      // plate sleeve past the upright, plates at its front end, a collar behind them
      add(tube(rel(Eb), rel(along(T.sleeve)), 2.5, st));
      const back = T.sleeve - 3 - T.plates * 4.4;
      add(tube(rel(along(back - 1.5)), rel(along(back)), 4, frame));
      for (let i = 0; i < T.plates; i++) add(tube(rel(along(back + i * 4.4 + 0.3)), rel(along(back + i * 4.4 + 4)), T.plateR, plateM));
    }
    g.userData.moving = moving; g.userData.lever = P;
    return g;
  };
  const wrapProp = (base) => Object.assign({}, base || {}, {
    build(pr, ctx) { return isTbar(pr) ? tbBuild(pr, ctx) : base.build(pr, ctx); },
    update(obj, live) { if (base && base.update) return base.update(obj, live); },
  });
  if (GEAR.props.lever_machine) GEAR.props.lever_machine = wrapProp(GEAR.props.lever_machine);
  const regP = GEAR.prop;
  GEAR.prop = function (kind, def) { return regP.call(this, kind, kind === 'lever_machine' ? wrapProp(def) : def); };
}
