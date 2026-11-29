// Gear (batch 8, package b8-09): "hanging band technique" barbell, drawn by wrapping the barbell held item. Only props
// with params.shape 'hang_b809' change; every other barbell is drawn exactly as before (wrappers chain).
// Prop: { kind:'barbell', attach:{ joint:'wrist_r', with:'wrist_l', grip:'bar' }, plates: 0,
//   params:{ shape:'hang_b809', at: 95, drop: 42, bell: 20, bandColor: '#2f6fb3' } }
// A band is looped over each sleeve `at` cm from the bar centre and hangs `drop` cm straight down (along the bar's -Y,
// which the player keeps close to world down for a two-hand bar) to a kettlebell of `bell` cm diameter hanging in the loop.
// The bells hang rigidly from the bar in this drawing (no swing). Units: params in cm.
{
  const base809 = GEAR.held.barbell;
  GEAR.heldItem('barbell', Object.assign({}, base809 || {}, {
    mesh(pr, ctx) {
      const p = (pr && pr.params) || {};
      const g = base809 && base809.mesh ? base809.mesh(pr, ctx) : barbellMesh(pr);
      if (p.shape === 'hang_b809') {
        const U = ctx.U, at = (p.at ?? 95) * U, drop = (p.drop ?? 42) * U, bell = p.bell ?? 20;
        const band = new THREE.MeshStandardMaterial({ color: new THREE.Color(p.bandColor || '#2f6fb3'), roughness: 0.7 });
        for (const sgn of [-1, 1]) {
          // two strands of the loop, from the top of the sleeve down to the kettlebell handle
          for (const dz of [-0.012, 0.012]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, drop, 8), band); s.position.set(sgn * at, -drop / 2 + 0.02, dz); g.add(s); }
          const kb = kettlebellMesh({ id: `${pr.id}_kb${sgn > 0 ? 'R' : 'L'}`, size: [15, bell, bell] });
          kb.rotation.y = Math.PI / 2; kb.position.set(sgn * at, -drop, 0); g.add(kb);
        }
      }
      return g;
    },
  }));
}
