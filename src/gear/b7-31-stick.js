// Gear (package b7-31): a stick (wooden dowel / PVC pipe) held in both hands. Shares the player's module
// scope (THREE, U, GEAR). Authoring helpers: build/families/b7-31.js (stickProp, stickGeom).
// A 'stick' prop WITHOUT attach stays the static floor stick drawn by src/player.js (agility drills). With attach.joint +
// attach.with (two hands, grip 'handle') it is drawn here: the item's origin is the midpoint of the two grip points and
// its +X runs from the left grip toward the right grip (src/player.js placeHeld), so the shaft passes through both fists.
// pr.params (cm):
//   shape: 'dowel' (default)
//   dowel: { length: 150 (centred on the grip midpoint), d: 2.8 (diameter) }; default colour light wood, pr.color overrides
// Any held 'stick' with another params.shape is passed to a held 'stick' item registered before this file, if any.
{
  const prev = GEAR.held.stick;
  const B731_U = 0.01;
  const b731Mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0, ...o });
  // cylinder of radius r (m) along X from x0 to x1 (m)
  const b731Rod = (x0, x1, r, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, Math.max(1e-4, x1 - x0), 16), mat); m.rotation.z = Math.PI / 2; m.position.x = (x0 + x1) / 2; return m; };
  function b731Dowel(pr) {
    const p = pr.params || {}, len = (p.length ?? 150) * B731_U, r = ((p.d ?? 2.8) / 2) * B731_U, g = new THREE.Group(); g.name = pr.id;
    const mat = b731Mat(pr.color ? new THREE.Color(pr.color) : 0xd8b071, { roughness: 0.55 });
    g.add(b731Rod(-len / 2, len / 2, r, mat));
    const cap = b731Mat(0x3a3f48); for (const s of [-1, 1]) { const c = b731Rod(-0.015, 0.015, r * 1.15, cap); c.position.x = s * (len / 2 - 0.015); g.add(c); }
    return g;
  }
  GEAR.heldItem('stick', {
    mesh(pr, ctx) {
      const s = (pr.params && pr.params.shape) || 'dowel';
      if (s === 'dowel' || !prev) return b731Dowel(pr);
      return prev.mesh(pr, ctx);
    },
  });
}
