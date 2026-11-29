// Batch 8 package b8-30: an SZ (EZ) curl bar as a cable attachment. Wraps the 'cable:bar' held item: a prop
// { kind: 'cable', attachment: 'bar', params: { style: 'b830_sz', width } } is drawn as a short cambered bar
// (size[0] cm long, default 64) whose angled grips pass through the two grip points (params.width cm apart, the author's
// grip width) with the cable clip at the centre; every other cable bar goes to the earlier handler (or the player's
// straight bar). Local frame (two-hand items): x = left -> right grip, y = up; the cambers zigzag in the x-z plane.
{
  const b830Prev = GEAR.held['cable:bar'];
  const b830Seg = (a, b, r, m) => {
    const dv = b.clone().sub(a), L = Math.max(1e-4, dv.length());
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 12), m); c.position.copy(a).addScaledVector(dv, 0.5);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.multiplyScalar(1 / L)); return c;
  };
  GEAR.heldItem('cable:bar', Object.assign({}, b830Prev || {}, {
    mesh(pr, ctx) {
      const p = (pr && pr.params) || {};
      if (p.style !== 'b830_sz') return b830Prev && b830Prev.mesh ? b830Prev.mesh(pr, ctx) : cableHandleMesh(pr);
      const U_ = 0.01, st = steelMat(), g = new THREE.Group(); g.name = pr.id;
      const hw = (p.width ?? 30) / 2, half = Math.max(hw + 12, ((pr.size && pr.size[0]) || 64) / 2), e = 4.5, zc = 2.4;
      const pts = [[0, 0], [Math.max(2, hw - e - 4), 0], [hw - e, zc], [hw + e, -zc], [hw + e + 3, 0], [half, 0]];
      for (const s of [1, -1]) {
        const v = pts.map(([x, z]) => new THREE.Vector3(s * x * U_, 0, z * U_));
        for (let i = 0; i + 1 < v.length; i++) g.add(b830Seg(v[i], v[i + 1], 0.0125, st));
        for (let i = 1; i + 1 < v.length; i++) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 10, 8), st); k.position.copy(v[i]); g.add(k); }
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), st); cap.position.set(s * half * U_, 0, 0); g.add(cap);
      }
      const clip = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 8, 16), st); clip.position.set(0, 0.012, 0); g.add(clip);
      return g;
    },
  }));
}
