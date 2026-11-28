// Gear (batch 7, package b7-29): a sandbag lying on the floor, drawn by wrapping the stability_ball prop (the schema has no
// sandbag kind). Only a stability_ball prop whose params.shape is 'sandbag_b729' is drawn as a sandbag; every other
// stability ball goes to the previously registered builder unchanged.
// Prop: { kind:'stability_ball', center:[x, 0, z], size:[length (along Z), height, depth (along X)], params:{ shape:'sandbag_b729' } }.
// The bag is a soft cylinder lying across the body (axis along Z), flattened to `height`, with two carry handles on top.
{
  const base729s = GEAR.props.stability_ball;
  GEAR.prop('stability_ball', Object.assign({}, base729s || {}, {
    build(pr, ctx) {
      const p = (pr && pr.params) || {};
      if (p.shape !== 'sandbag_b729') return base729s.build(pr, ctx);
      const len = ((pr.size && pr.size[0]) || 55) * ctx.U, h = ((pr.size && pr.size[1]) || 22) * ctx.U, d = ((pr.size && pr.size[2]) || 28) * ctx.U;
      const g = new THREE.Group(); g.name = pr.id;
      const cloth = new THREE.MeshStandardMaterial({ color: pr.color ? new THREE.Color(pr.color) : 0x4b5233, roughness: 0.95, metalness: 0 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 32, 1), cloth);
      body.rotation.x = Math.PI / 2; body.scale.set(d, len - d * 0.5, h); body.position.y = h / 2; g.add(body);
      for (const s of [-1, 1]) { const cap = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 16), cloth); cap.scale.set(d, h, d * 0.5); cap.position.set(0, h / 2, s * (len - d * 0.5) / 2); g.add(cap); }
      const strap = new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.8, metalness: 0 });
      for (const s of [-1, 1]) { const hd = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 8, 20, Math.PI), strap); hd.position.set(0, h - 0.004, s * len * 0.22); g.add(hd); }
      return g;
    },
  }));
}
