// b8-17 gear: arm blaster (static, body-mounted). A rigid, slightly curved plate across the front of the trunk at elbow
// height, hung from the neck by two straps; the elbows rest against the back of its wings so the upper arms cannot swing.
// Written as a body-mounted dumbbell prop so no schema change is needed:
//   { kind: 'dumbbell', params: { shape: 'armBlaster', ... }, attach: { joint: 'spine_t12', offset: [0, 0, 0] } }
// Every other dumbbell goes to the dumbbell plug-in registered before this file (src/gear/attach.js), unchanged.
// params (cm, in the spine_t12 joint frame: +X forward, +Y up, +Z to the right):
//   x      plate distance in front of the joint at the middle (default 17)
//   xw     plate distance in front of the joint at the wing tips (default 2): the wings sweep back to the elbows
//   y      plate centre height (default -4)
//   half   half width of the plate (default 25)
//   h      plate height (default 6)
//   strapMid [x, y, z] where each strap crosses the front of the chest (default [17, 22, 11]; z mirrored for the left)
//   strapTop [x, y, z] where each strap goes over the trapezius (default [-2, 31, 8]; z mirrored for the left strap)
{
  const prevDb = GEAR.held.dumbbell;
  const isBlaster = (pr) => !!(pr && pr.params && pr.params.shape === 'armBlaster');
  function blasterMesh(pr, ctx) {
    const U = ctx.U, g = new THREE.Group(); g.name = pr.id;
    const P = Object.assign({ x: 17, xw: 2, y: -4, half: 25, h: 6, t: 0.8, strapMid: [17, 22, 11], strapTop: [-2, 31, 8] }, pr.params);
    const plate = new THREE.MeshStandardMaterial({ color: pr.color ? new THREE.Color(pr.color) : 0x30343b, metalness: 0.55, roughness: 0.4 });
    const strap = new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.85, metalness: 0 });
    const xAt = (z) => P.x - (P.x - P.xw) * (z / P.half) ** 2;
    const N = 14;
    for (let i = 0; i < N; i++) {
      const z0 = -P.half + (2 * P.half * i) / N, z1 = z0 + (2 * P.half) / N, x0 = xAt(z0), x1 = xAt(z1);
      const len = Math.hypot(z1 - z0, x1 - x0);
      const m = new THREE.Mesh(new THREE.BoxGeometry(P.t * U, P.h * U, len * U * 1.02), plate);
      m.position.set(((x0 + x1) / 2) * U, P.y * U, ((z0 + z1) / 2) * U);
      m.rotation.y = Math.atan2(x1 - x0, z1 - z0); // follow the curve
      g.add(m);
    }
    // rolled edges at the wing tips
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.9 * U, 0.9 * U, P.h * U, 12), plate); c.position.set(xAt(P.half) * U, P.y * U, s * P.half * U); g.add(c); }
    // neck straps: from the top edge of the plate over the trapezius
    const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const seg = (pa, pb) => {
      a.set(pa[0] * U, pa[1] * U, pa[2] * U); b.set(pb[0] * U, pb[1] * U, pb[2] * U);
      const d = new THREE.Vector3().subVectors(b, a), len = d.length();
      const m = new THREE.Mesh(new THREE.BoxGeometry(3 * U, 1, 0.35 * U), strap);
      m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(up, d.normalize()); m.scale.set(1, len, 1);
      g.add(m);
    };
    for (const s of [-1, 1]) {
      const p0 = [xAt(11), P.y + P.h / 2, s * 11], p1 = [P.strapMid[0], P.strapMid[1], s * P.strapMid[2]], p2 = [P.strapTop[0], P.strapTop[1], s * P.strapTop[2]];
      seg(p0, p1); seg(p1, p2);
    }
    return g;
  }
  GEAR.heldItem('dumbbell', Object.assign({}, prevDb || {}, {
    mesh: (pr, ctx) => (isBlaster(pr) ? blasterMesh(pr, ctx) : prevDb && prevDb.mesh ? prevDb.mesh(pr, ctx) : dumbbellMesh(pr)),
  }));
}
