// b8-52 gear: an ankle weight (a padded cuff with weight pockets, strapped around the lower shank), drawn on the
// 'dumbbell' held-item kind as a body-mounted item. A dumbbell with params.shape 'ankle_weight' is drawn as the cuff;
// every other dumbbell goes to the dumbbell plug-in registered before this file (src/gear/attach.js), unchanged.
// Use { id, kind:'dumbbell', size:[10, 5, 5], attach:{ joint:'ankle_r', offset:[0, 7, 0] }, params:{ shape:'ankle_weight',
//   r: 5.6 (cuff radius, cm), h: 9 (cuff height along the shank, cm) } }. The cuff axis is the joint frame's Y axis (along
// the shank in the ankle frame), centred at the joint plus attach.offset (cm, joint frame). Colour: pr.color or a default.
// Authoring helpers: build/families/gear-b8-52.js (ankleWeight).
{
  const prev = GEAR.held.dumbbell;
  const isAW = (pr) => !!(pr && pr.params && pr.params.shape === 'ankle_weight');
  function ankleWeightMesh(pr) {
    const P = pr.params || {}, r = (P.r ?? 5.6) * U, h = (P.h ?? 9) * U;
    const g = new THREE.Group(); g.name = pr.id;
    const shell = new THREE.MeshStandardMaterial({ color: pr.color ? new THREE.Color(pr.color) : 0x2b3038, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
    const trim = new THREE.MeshStandardMaterial({ color: 0x4a5160, roughness: 0.8, metalness: 0 });
    // cuff: an open cylinder around the shank
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32, 1, true), shell));
    for (const s of [-1, 1]) { const hem = new THREE.Mesh(new THREE.TorusGeometry(r, 0.004, 6, 32), trim); hem.rotation.x = Math.PI / 2; hem.position.y = (s * h) / 2; g.add(hem); }
    // weight pockets: slightly raised pads around the cuff (a gap at the front where the strap closes)
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * 0.25 + (i / 5) * Math.PI * 1.5;
      const pad = new THREE.Mesh(new THREE.BoxGeometry(r * 0.7, h * 0.78, 0.014), shell);
      pad.position.set(Math.cos(a) * (r + 0.006), 0, Math.sin(a) * (r + 0.006)); pad.rotation.y = -a + Math.PI / 2; g.add(pad);
    }
    // closing strap across the front gap
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.012, h * 0.45, r * 1.1), trim); strap.position.set(r + 0.008, 0, 0); g.add(strap);
    return g;
  }
  GEAR.heldItem('dumbbell', Object.assign({}, prev || {}, {
    mesh: (pr, ctx) => (isAW(pr) ? ankleWeightMesh(pr) : prev && prev.mesh ? prev.mesh(pr, ctx) : dumbbellMesh(pr)),
  }));
}
