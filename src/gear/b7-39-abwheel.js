// Gear (package b7-39): ab wheel, a two-hand held item. { kind:'ab_wheel', size:[handleLength, wheelD, wheelWidth],
// attach:{ joint:'wrist_r', with:'wrist_l', grip:'bar' } }: a wheel (diameter size[1], default 18 cm; tread width size[2],
// default 6 cm) on a steel axle with a rubber handle each side (total length size[0], default 34 cm), centred midway
// between the grip points with the axle along the line between the hands. Authors keep the wheel centre at wheel radius
// above the floor (build/author-wheel-rollout-with-wall-support.js). params.style: 'b7-39' forces this mesh if another
// ab_wheel plug-in was registered first; without it, an earlier registration is kept.
{
  const prev = GEAR.held.ab_wheel;
  const AW_U = 0.01;
  const awMat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0, ...o });
  function abWheelMesh(pr) {
    const L_ = ((pr.size && pr.size[0]) || 34) * AW_U, D = ((pr.size && pr.size[1]) || 18) * AW_U, Wd = ((pr.size && pr.size[2]) || 6) * AW_U;
    const g = new THREE.Group(); g.name = pr.id;
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(D / 2, D / 2, Wd, 40), awMat(pr.color ? new THREE.Color(pr.color) : 0x1c1f24, { roughness: 0.85 }));
    tyre.rotation.z = Math.PI / 2; g.add(tyre);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(D * 0.3, D * 0.3, Wd * 1.08, 24), awMat(0xc0392b, { roughness: 0.4 }));
    hub.rotation.z = Math.PI / 2; g.add(hub);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, L_, 12), steelMat()); axle.rotation.z = Math.PI / 2; g.add(axle);
    for (const sg of [1, -1]) {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, (L_ - Wd) / 2 - 0.02, 16), awMat(0x2b2f36, { roughness: 0.9 }));
      h.rotation.z = Math.PI / 2; h.position.x = sg * ((L_ - Wd) / 4 + Wd / 2 + 0.005); g.add(h);
    }
    return g;
  }
  GEAR.heldItem('ab_wheel', {
    mesh: (pr, ctx) => (!prev || (pr.params && pr.params.style === 'b7-39') ? abWheelMesh(pr) : prev.mesh(pr, ctx)),
    ...(prev && prev.orient ? { orient: prev.orient } : {}),
  });
}
