// Gear (package b8-53): an asymmetrically weighted bar held in one hand (a short bar loaded at one end, like a
// sledgehammer or a forearm leverage bar). Shares the player's module scope (THREE, U, GEAR).
// Use a one-hand 'dumbbell' prop with params.shape 'asym_bar' and attach { joint: 'wrist_r', grip: 'handle' }.
// The mesh is built along the grip axis (+X = the little-finger side of the hand, as for a one-hand dumbbell, mirrored
// for the left hand): a short stub sticks out past the little finger and the bar runs out past the thumb (-X) to the
// loaded end, where one plate sits across the bar.
// pr.params (cm): shape 'asym_bar'; length 45 (thumb side, grip to the far end); stub 5 (little-finger side);
//   d 2.8 (bar diameter); plateD 18 (plate diameter); plateT 3 (plate thickness); plateAt 4 (plate centre from the far end).
// Any other one-hand dumbbell is passed to the dumbbell item registered before this file (src/gear/attach.js).
{
  const prev = GEAR.held.dumbbell;
  const B853_U = 0.01;
  function b853Rod(x0, x1, r, mat) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, Math.max(1e-4, x1 - x0), 18), mat); m.rotation.z = Math.PI / 2; m.position.x = (x0 + x1) / 2; return m; }
  function b853AsymBar(pr) {
    const p = pr.params || {}, len = (p.length ?? 45) * B853_U, stub = (p.stub ?? 5) * B853_U, r = ((p.d ?? 2.8) / 2) * B853_U;
    const pd = (p.plateD ?? 18) * B853_U, pt = (p.plateT ?? 3) * B853_U, pat = (p.plateAt ?? 4) * B853_U;
    const steel = new THREE.MeshStandardMaterial({ color: 0xb9bec6, roughness: 0.35, metalness: 0.8 });
    const iron = new THREE.MeshStandardMaterial({ color: pr.color ? new THREE.Color(pr.color) : 0x2b2f36, roughness: 0.55, metalness: 0.35 });
    const grip = new THREE.MeshStandardMaterial({ color: 0x23262c, roughness: 0.85 });
    const g = new THREE.Group(); g.name = pr.id;
    g.add(b853Rod(-len, stub, r, steel));
    g.add(b853Rod(-0.06, 0.05, r * 1.25, grip));                                   // knurled grip under the fist
    g.add(b853Rod(-len + pat - pt / 2, -len + pat + pt / 2, pd / 2, iron));         // the plate at the loaded end
    for (const x of [-len + pat - pt / 2 - 0.012, -len + pat + pt / 2 + 0.012]) g.add(b853Rod(x - 0.008, x + 0.008, r * 1.9, steel)); // collars
    return g;
  }
  GEAR.heldItem('dumbbell', {
    mesh(pr, ctx) {
      if (pr.params && pr.params.shape === 'asym_bar' && pr.attach && /^wrist_/.test(pr.attach.joint || '')) return b853AsymBar(pr);
      return prev ? prev.mesh(pr, ctx) : null;
    },
  });
}
