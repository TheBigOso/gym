// Gear (package b8-65): a wrist roller held in both hands. Shares the player's module scope (THREE, GEAR).
// A held 'stick' prop with params.shape 'wrist_roller' (attach.joint 'wrist_r', attach.with 'wrist_l', grip 'handle') is
// drawn here: the item's origin is the midpoint of the two grip points and its +X runs from the left grip toward the right
// grip (src/player.js placeHeld). With no orient hook the item's +Y stays world up, so the rope always hangs straight down.
// pr.params (cm):
//   shape: 'wrist_roller'
//   length: 46 (handle, centred on the grip midpoint), d: 3.6 (handle diameter)
//   rope: 70 (from the handle centre down to the top of the plate), plateD: 25, plateT: 3 (a small weight plate)
// Any other held 'stick' shape is passed to the 'stick' item registered before this file (src/gear/b7-31-stick.js).
{
  const prev = GEAR.held.stick;
  const B865_U = 0.01;
  const b865Mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0, ...o });
  function b865Roller(pr) {
    const p = pr.params || {}, U = B865_U, len = (p.length ?? 46) * U, r = ((p.d ?? 3.6) / 2) * U, rope = (p.rope ?? 70) * U, pd = (p.plateD ?? 25) * U, pt = (p.plateT ?? 3) * U;
    const g = new THREE.Group(); g.name = pr.id;
    const wood = b865Mat(0x9a6b3f, { roughness: 0.5 }), steel = b865Mat(0x9aa1ab, { metalness: 0.6, roughness: 0.35 }), cord = b865Mat(0x2b2f36, { roughness: 0.9 }), iron = b865Mat(0x30343b, { metalness: 0.3, roughness: 0.55 });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 20), wood); handle.rotation.z = Math.PI / 2; g.add(handle);
    for (const s of [-1, 1]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.2, r * 1.2, 0.02, 20), steel); cap.rotation.z = Math.PI / 2; cap.position.x = s * (len / 2 - 0.01); g.add(cap); }
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.25, r * 1.25, 0.05, 16), cord); wrap.rotation.z = Math.PI / 2; g.add(wrap); // rope wound on the middle
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, rope, 8), cord); line.position.y = -rope / 2; g.add(line);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.004, 8, 16), steel); hook.position.y = -rope - 0.01; g.add(hook);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(pd / 2, pd / 2, pt, 32), iron); plate.rotation.x = Math.PI / 2; plate.position.y = -rope - 0.02 - pd / 2; g.add(plate);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, pt * 1.3, 16), steel); hub.rotation.x = Math.PI / 2; hub.position.copy(plate.position); g.add(hub);
    return g;
  }
  GEAR.heldItem('stick', {
    mesh(pr, ctx) {
      if (pr.params && pr.params.shape === 'wrist_roller') return b865Roller(pr);
      if (prev) return prev.mesh(pr, ctx);
      const g = new THREE.Group(); g.name = pr.id; return g;
    },
  });
}
