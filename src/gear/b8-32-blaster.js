// Gear (batch 8, package b8-32): an arm blaster, drawn by wrapping the 'plate' held item. It only takes over when the
// prop's params.shape is 'b8-32-armblaster'; every other plate (and the wrappers registered before it) is drawn as before.
// Use: { kind:'plate', size:[8,4,4], attach:{ joint:'spine_t12', offset:[0,0,0] }, params:{ shape:'b8-32-armblaster',
//   pts, y, h, strap } } (body-mounted on one trunk joint, so it moves with the trunk). Units cm, in the joint's frame
//   (+X forward, +Y up, +Z the figure's right):
//   pts   the plate's right half as a polyline [[x, z], ...] from the midline out to the elbow cup (mirrored for the left
//         half); default a curve in front of the belly ending under the elbows
//   y, h  plate centre height and plate height (default -9, 6)
//   strap the right neck strap as points [[x, y, z], ...] from the plate up over the shoulder to behind the neck (mirrored)
// Authoring helpers: build/families/b8-32.js (blasterProp).
{
  const base = GEAR.held.plate;
  const b8U = 0.01, b8V = (x, y, z) => new THREE.Vector3(x * b8U, y * b8U, z * b8U);
  GEAR.heldItem('plate', Object.assign({}, base, {
    mesh(pr, ctx) {
      const p = (pr && pr.params) || {};
      if (p.shape !== 'b8-32-armblaster') return base.mesh(pr, ctx);
      const g = new THREE.Group(), alu = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.35, metalness: 0.6 });
      const pad = new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.8, metalness: 0 });
      const pts = p.pts || [[18.5, 0], [17.5, 11], [13, 19], [8.5, 24]], y = p.y ?? -9, h = p.h ?? 6, t = 0.6;
      const half = pts.map(([x, z]) => [x, z]), line = [...half.slice(1).reverse().map(([x, z]) => [x, -z]), ...half];
      for (let i = 0; i + 1 < line.length; i++) { // flat aluminium plate segments
        const a = line[i], b = line[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
        const m = new THREE.Mesh(new THREE.BoxGeometry(t * b8U, h * b8U, (len + 0.4) * b8U), alu);
        m.position.set((a[0] + b[0]) / 2 * b8U, y * b8U, (a[1] + b[1]) / 2 * b8U); m.rotation.y = Math.atan2(dx, dz); g.add(m);
      }
      for (const s of [1, -1]) { // padded elbow cups at the ends
        const e = half[half.length - 1], c = new THREE.Mesh(new THREE.BoxGeometry(5 * b8U, 1.2 * b8U, 5 * b8U), pad);
        c.position.set((e[0] - 1.5) * b8U, (y + h / 2) * b8U, s * e[1] * b8U); g.add(c);
      }
      const strap = p.strap || [[18, -6, 8], [15, 14, 10], [8, 29, 7.5], [-4, 33, 0]];
      for (const s of [1, -1]) for (let i = 0; i + 1 < strap.length; i++) {
        const a = b8V(strap[i][0], strap[i][1], s * strap[i][2]), b = b8V(strap[i + 1][0], strap[i + 1][1], s * strap[i + 1][2]);
        const d = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, Math.max(1e-4, d.length()), 6), pad);
        m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(m);
      }
      return g;
    },
    orient(o) { return base.orient ? base.orient(o) : null; },
  }));
}
