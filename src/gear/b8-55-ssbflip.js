// Gear (batch 8, package b8-55): the safety squat bar turned around, for the safety bar front squat. Drawn by wrapping the
// barbell held item: only a body-mounted barbell whose params.shape is 'ssbflip_b855' is drawn here, as the b7-11 safety
// squat bar (params.shape 'ssb_b711', src/gear/b7-11-bars.js) rotated 180 degrees about the joint frame's vertical axis, so
// the padded yoke can rest across the front delts with the cambered sleeves and the handles pointing back over the
// shoulders. Every other barbell goes to the previously registered builder unchanged.
// Prop: { kind:'barbell', size:[220, plateD, plateD], plates, attach:{ joint:'spine_t6', offset:[x, y, 0] (yoke centre in the
//   joint frame, cm) }, params:{ shape:'ssbflip_b855', plateD: 45, plates: 1 } }. Authoring helpers: build/families/b8-55.js.
{
  const base855 = GEAR.held.barbell;
  GEAR.heldItem('barbell', Object.assign({}, base855 || {}, {
    mesh(pr, ctx) {
      const p = (pr && pr.params) || {};
      if (p.shape !== 'ssbflip_b855') return base855 && base855.mesh ? base855.mesh(pr, ctx) : barbellMesh(pr);
      const inner = base855.mesh(Object.assign({}, pr, { params: Object.assign({}, p, { shape: 'ssb_b711' }) }), ctx);
      const g = new THREE.Group(); inner.rotation.y = Math.PI; g.add(inner);
      return g;
    },
  }));
}
