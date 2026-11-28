// b7-34 gear: soft balance pads on the 'bosu' prop kind (static). A bosu prop with params.shape set is drawn as a pad;
// any other bosu prop goes to the bosu plug-in registered before this file (src/gear/attach.js), unchanged.
//   params.shape 'pillow'  air pillow / balance cushion: a round (or oval) inflated disc with a nubbed top.
//                          size = [length along X, height, width along Z] in cm (default [34, 6, 34]).
//   params.shape 'disk'    balance disk: the same disc, firmer and flatter, with a raised rim (default [33, 5, 33]).
// The prop's center is the middle of the pad's footprint on the floor; its top is at size[1]. Colour: pr.color or a default.
{
  const prev = GEAR.props.bosu;
  const isPad = (pr) => !!(pr && pr.params && (pr.params.shape === 'pillow' || pr.params.shape === 'disk'));
  function padMesh(pr, ctx) {
    const disk = pr.params.shape === 'disk', U_ = ctx.U;
    const sx = ((pr.size && pr.size[0]) || (disk ? 33 : 34)) * U_, h = ((pr.size && pr.size[1]) || (disk ? 5 : 6)) * U_, sz = ((pr.size && pr.size[2]) || (pr.size && pr.size[0]) || (disk ? 33 : 34)) * U_;
    const col = pr.color ? new THREE.Color(pr.color) : disk ? 0x3b4048 : 0x2f7fc8;
    const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.75, metalness: 0 });
    const g = new THREE.Group(); g.name = pr.id;
    // body: a lathe profile (flat bottom, rounded edge, slightly domed top) of unit radius 0.5 and height 1, scaled
    const pts = [new THREE.Vector2(0, 0)];
    for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8) * Math.PI; pts.push(new THREE.Vector2(0.44 + 0.06 * Math.cos(a), 0.5 + 0.5 * Math.sin(a))); }
    pts.push(new THREE.Vector2(0.2, disk ? 1 : 1.04), new THREE.Vector2(0, disk ? 1 : 1.06));
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), m); body.scale.set(sx, h, sz); g.add(body);
    // nubs on top (pillow) or a raised ring (disk)
    if (!disk) {
      const nub = new THREE.SphereGeometry(0.006, 8, 6), nm = new THREE.MeshStandardMaterial({ color: col.clone ? col.clone().multiplyScalar(0.85) : col, roughness: 0.8 });
      for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) {
        const x = (i / 7.5) * sx, z = (k / 7.5) * sz; if ((x / sx) ** 2 + (z / sz) ** 2 > 0.16) continue;
        const n = new THREE.Mesh(nub, nm); n.position.set(x, h, z); n.scale.y = 0.6; g.add(n);
      }
    } else {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.012, 8, 48), new THREE.MeshStandardMaterial({ color: 0x23262c, roughness: 0.7 }));
      ring.rotation.x = Math.PI / 2; ring.scale.set(sx, sz, 1); ring.position.y = h; g.add(ring);
    }
    return g;
  }
  GEAR.prop('bosu', {
    build: (pr, ctx) => (isPad(pr) || !prev ? padMesh(Object.assign({ params: { shape: 'pillow' } }, pr), ctx) : prev.build(pr, ctx)),
    ...(prev && prev.update ? { update: prev.update } : {}),
  });
}
