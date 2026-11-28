// Gear (batch 7, package b7-29): axle bar (strongman "Apollon" axle), drawn by wrapping the barbell held item. The player
// draws a plain barbell itself (barbellMesh in src/player.js); this wrapper only takes over when the prop's params.shape is
// 'axle_b729', so every other barbell is drawn exactly as before (and wrappers registered before or after still chain).
// Prop: { kind:'barbell', attach:{ joint:'wrist_r', with:'wrist_l', grip:'bar' }, params:{ shape:'axle_b729', gripD: 5 } }.
// The axle is a thick (5 cm, 2 in) un-knurled, non-rotating handle over the whole inner shaft (131 cm), with the standard
// sleeves, collars and plates of the barbell. Held like any barbell (two hands, along +X). Units: params in cm.
{
  const base729 = GEAR.held.barbell;
  GEAR.heldItem('barbell', Object.assign({}, base729 || {}, {
    mesh(pr, ctx) {
      const p = (pr && pr.params) || {};
      const g = base729 && base729.mesh ? base729.mesh(pr, ctx) : barbellMesh(pr);
      if (p.shape === 'axle_b729') {
        const m = new THREE.MeshStandardMaterial({ color: 0x9aa1a8, roughness: 0.35, metalness: 0.8 });
        g.add(ctx.cylX(((p.gripD ?? 5) / 2) * ctx.U, 1.29, m, 28));
      }
      return g;
    },
  }));
}
