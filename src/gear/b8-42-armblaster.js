// Gear (package b8-42): an arm blaster, a rigid curved plate worn across the front of the trunk at elbow height on a strap
// around the neck; the elbows sit against its ends so the upper arms cannot swing during curls. Shares the player's module
// scope (THREE, GEAR). Authoring helper: build/families/gear-b8-42.js (blasterProp).
// It is a body-mounted held 'stick' (kind 'stick', attach.joint a spine joint, no attach.with, params.shape 'arm_blaster'),
// placed at the joint plus attach.offset in that joint's frame and turned with it (src/player.js placeHeld), so it rides
// with the trunk. pr.params (cm, in the attach joint's frame: x forward, y up, z to the right):
//   shape: 'arm_blaster'
//   plate: [[x, y, z], ...]  centre line of the plate (left end to right end), relative to the attach point
//   h: plate height (default 8), t: plate thickness (default 0.8)
//   strap: [[x, y, z], ...]  centre line of the neck strap (from the left end, round the back of the neck, to the right end)
// Any held 'stick' with another params.shape goes to the held 'stick' item registered before this file (src/gear/b7-31-stick.js).
{
  const prev = GEAR.held.stick;
  const B842_U = 0.01;
  const v3 = (p) => new THREE.Vector3(p[0] * B842_U, p[1] * B842_U, p[2] * B842_U);
  function b842Blaster(pr) {
    const p = pr.params || {}, g = new THREE.Group(); g.name = pr.id;
    const h = (p.h ?? 8) * B842_U, t = (p.t ?? 0.8) * B842_U;
    const plateMat = new THREE.MeshStandardMaterial({ color: pr.color ? new THREE.Color(pr.color) : 0x2a2d33, roughness: 0.35, metalness: 0.6 });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.85, metalness: 0 });
    const pts = (p.plate || []).map(v3);
    // plate: one flat box per segment of the centre line, standing upright (height along the joint's y)
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], d = b.clone().sub(a), len = d.length();
      const m = new THREE.Mesh(new THREE.BoxGeometry(len + t, h, t), plateMat);
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.rotation.y = Math.atan2(-d.z, d.x);
      m.castShadow = true; g.add(m);
    }
    // rolled edges at the ends (elbow cups)
    for (const e of [pts[0], pts[pts.length - 1]]) if (e) { const c = new THREE.Mesh(new THREE.CylinderGeometry(t * 1.6, t * 1.6, h, 12), plateMat); c.position.copy(e); g.add(c); }
    // strap: thin round segments
    const sp = (p.strap || []).map(v3);
    for (let i = 0; i + 1 < sp.length; i++) {
      const a = sp[i], b = sp[i + 1], d = b.clone().sub(a), len = Math.max(1e-4, d.length());
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, len, 8), strapMat);
      m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(m);
    }
    return g;
  }
  GEAR.heldItem('stick', {
    mesh(pr, ctx) {
      if (pr.params && pr.params.shape === 'arm_blaster') return b842Blaster(pr);
      if (prev) return prev.mesh(pr, ctx);
      return new THREE.Group();
    },
  });
}
