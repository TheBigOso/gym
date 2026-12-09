// Belt squat hip belt fitted to the hips (GYM-242): wraps the 'sled' held item (src/gear/g3lower-sled.js, loaded before
// this file) so a belt (params.item 'belt') with params.loop = [side, fore] draws its strap as an ellipse with those
// centre-line semi-axes in cm (side: toward the hips, fore: front-back) instead of the fixed 17 x 21 cm loop. Move the
// loop onto the hips with attach.offset (pelvis frame) and put the front ring on it with params.ring / ringY. Belts
// without params.loop are unchanged.
{
  const prev = GEAR.held.sled;
  if (prev && !prev.__loopFit) {
    GEAR.heldItem('sled', { ...prev, __loopFit: true,
      mesh(pr, ctx) {
        const o = prev.mesh(pr, ctx), p = pr.params || {};
        if (p.item === 'belt' && Array.isArray(p.loop)) {
          const g = p.mount === 'pelvis' ? o.children[0] : o, strap = g && g.children[0];
          if (strap) strap.scale.set(p.loop[0] / 17, p.loop[1] / 17, 1); // the torus is 17 cm across before scaling (local y = front-back)
        }
        return o;
      } });
  }
}
