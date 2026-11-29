// Gear (batch 8, package b8-07): shaped cable bars. Wraps the cable 'bar' attachment (kind 'cable', attachment 'bar', two
// hands) and only takes over when params.shape is set, so every other cable bar is unchanged.
// Authoring helper: build/families/gear-b8-07.js (szBar / parallelBar props). Units: pr.params in cm, meshes in metres.
// The mesh follows the player's two-hand frame: +X from the left grip point to the right one, +Y up (the default orient:
// world up made square to X), +Z = X x Y (toward the lifter when the bar is in front of them). Grip points at (+-w/2, 0, 0).
//   params.shape 'sz'       : an SZ (EZ) cable bar, W-shaped in the X-Z plane; the hands hold the angled grip sections
//                             whose middles are the grip points. { width: 30 (cm between the grip points), camber: 4 (cm
//                             each grip section bends out of line, front and back), length: 70 }.
//   params.shape 'parallel' : a wide parallel-grip (neutral) bar for rows and pulldowns: two handles along Y through the
//                             grip points, joined by a frame that runs in front of the hands (-Z). { width: 50, handle: 14,
//                             depth: 7 (cm, frame in front of the handles) }.
{
  const base = GEAR.held['cable:bar'];
  const P8 = (pr) => (pr && pr.params) || {}, U8 = 0.01;
  const v8 = (x, y, z) => new THREE.Vector3(x * U8, y * U8, z * U8);
  function seg8(a, b, r, mat, n = 12) {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length(), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, Math.max(1e-4, len), n), mat);
    m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
  }
  GEAR.heldItem('cable:bar', Object.assign({}, base || {}, {
    mesh(pr, ctx) {
      const p = P8(pr);
      if (p.shape !== 'sz' && p.shape !== 'parallel') return base && base.mesh ? base.mesh(pr, ctx) : cableHandleMesh(pr);
      const g = new THREE.Group(), st = steelMat(), rub = new THREE.MeshStandardMaterial({ color: 0x23262c, roughness: 0.8 });
      if (p.shape === 'sz') {
        const hw = (p.width ?? 30) / 2, c = p.camber ?? 4, half = Math.max(hw + 12, (p.length ?? 70) / 2);
        const pts = [[0, 0], [3, 0], [hw - 7, -c], [hw + 7, c], [half, c]];
        for (const s of [1, -1]) {
          const v = pts.map(([x, z]) => v8(s * x, 0, z));
          for (let i = 0; i + 1 < v.length; i++) g.add(seg8(v[i], v[i + 1], 0.0125, st));
          for (let i = 1; i + 1 < v.length; i++) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 10, 8), st); k.position.copy(v[i]); g.add(k); }
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), st); cap.position.copy(v[v.length - 1]); g.add(cap);
        }
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.005, 8, 16), st); ring.rotation.y = Math.PI / 2; ring.position.set(0, 0, -0.02); g.add(ring);
        return g;
      }
      const hw = (p.width ?? 50) / 2, hh = (p.handle ?? 14) / 2, dz = p.depth ?? 7;
      for (const s of [1, -1]) {
        g.add(seg8(v8(s * hw, -hh, 0), v8(s * hw, hh, 0), 0.016, rub));                       // handle (vertical in the frame)
        for (const y of [-hh - 1, hh + 1]) g.add(seg8(v8(s * hw, y, 0), v8(s * hw, y, -dz), 0.011, st, 8));
        g.add(seg8(v8(s * hw, -hh - 1, -dz), v8(s * hw, hh + 1, -dz), 0.012, st, 8));
      }
      for (const y of [-hh - 1, hh + 1]) g.add(seg8(v8(-hw, y, -dz), v8(hw, y, -dz), 0.013, st));  // cross tubes in front
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.005, 8, 16), st); ring.position.set(0, 0, -(dz + 2) * U8); g.add(ring);
      return g;
    },
  }));
}
