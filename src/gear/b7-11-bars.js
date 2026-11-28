// Gear (batch 7, package b7-11): two barbell variants, drawn by wrapping the barbell held item. The player draws a plain
// barbell itself (barbellMesh in src/player.js); this wrapper only takes over when the prop's params.shape is one of its own
// keys, so every other barbell is drawn exactly as before (and another wrapper registered later still chains to this one).
// Authoring helpers: build/families/gear-b7-11.js. Units: pr.size and pr.params in cm, meshes in metres.
//
// 1. Fat (thick-handled) bar: { kind:'barbell', attach:{ joint:'wrist_r', with:'wrist_l', grip:'bar' }, params:{
//    shape:'fat_b711', gripD: 5 (cm, handle diameter over the inner shaft) } }. The regular bar with a thick rubber sleeve
//    over the whole inner shaft (131 cm); held like any barbell (two hands, along +X).
// 2. Safety squat bar, body-mounted on the upper back: { kind:'barbell', attach:{ joint:'spine_t6', offset:[x, y, 0] },
//    params:{ shape:'ssb_b711', plateD: 45, plates: 1 } }. Built in the joint frame (+X forward, +Y up, +Z the figure's
//    right): a padded yoke along Z at the origin (it sits across the upper traps), the sleeves cambered SSB.drop cm down and
//    SSB.fwd cm forward of it, and two handles from the yoke over the shoulders, ending in front of the chest at
//    SSB.handle (the hands' grip points). The geometry constants are shared with the authoring helpers.
const B711 = { U: 0.01, SSB: { yokeHalf: 26, padR: 4.5, drop: 16, fwd: 3, sleeveIn: 34, sleeveOut: 110, plateX: 72, handleRoot: 11, handleMid: [17, 1, 14], handle: [31, -10, 15] } };
{
  const base = GEAR.held.barbell;
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0, ...o });
  const seg = (g, a, b, r, m, n = 14) => {
    const A = new THREE.Vector3(a[0] * B711.U, a[1] * B711.U, a[2] * B711.U), Bv = new THREE.Vector3(b[0] * B711.U, b[1] * B711.U, b[2] * B711.U);
    const dd = new THREE.Vector3().subVectors(Bv, A), len = dd.length(), mm = new THREE.Mesh(new THREE.CylinderGeometry(r * B711.U, r * B711.U, Math.max(1e-4, len), n), m);
    mm.position.copy(A).addScaledVector(dd, 0.5); mm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dd.normalize()); g.add(mm); return mm;
  };
  GEAR.heldItem('barbell', Object.assign({}, base || {}, {
    mesh(pr, ctx) {
      const p = (pr && pr.params) || {};
      if (p.shape === 'fat_b711') {
        const g = base && base.mesh ? base.mesh(pr, ctx) : barbellMesh(pr);
        const sleeve = ctx.cylX(((p.gripD ?? 5) / 2) * B711.U, 1.29, mat(0x1b1d21, { roughness: 0.9 }), 24); g.add(sleeve);
        return g;
      }
      if (p.shape === 'ssb_b711') {
        const S = B711.SSB, g = new THREE.Group(), st = ctx.steel(), pad = mat(0x15171a, { roughness: 0.95 }), iron = ctx.iron(0x2b2f36), D = p.plateD ?? 45, n = p.plates ?? 1;
        seg(g, [0, 0, -S.yokeHalf], [0, 0, S.yokeHalf], 1.6, st);
        seg(g, [0, 0, -S.yokeHalf + 4], [0, 0, S.yokeHalf - 4], S.padR, pad, 20);                     // the yoke pad
        for (const s of [1, -1]) {
          const sl0 = [S.fwd, -S.drop, s * S.sleeveIn];
          seg(g, [0, 0, s * S.yokeHalf], [S.fwd * 0.5, -S.drop * 0.6, s * (S.sleeveIn - 4)], 1.6, st); // camber
          seg(g, [S.fwd * 0.5, -S.drop * 0.6, s * (S.sleeveIn - 4)], sl0, 1.6, st);
          seg(g, sl0, [S.fwd, -S.drop, s * S.sleeveOut], 2.5, st);                                       // sleeve
          seg(g, [S.fwd, -S.drop, s * (S.plateX - 4)], [S.fwd, -S.drop, s * (S.plateX - 1)], 4, st);       // collar
          for (let i = 0; i < n; i++) seg(g, [S.fwd, -S.drop, s * (S.plateX + i * 6)], [S.fwd, -S.drop, s * (S.plateX + i * 6 + 5.5)], D / 2, iron, 32);
          const h0 = [0, 0, s * S.handleRoot], h1 = [S.handleMid[0], S.handleMid[1], s * S.handleMid[2]], h2 = [S.handle[0], S.handle[1], s * S.handle[2]];
          seg(g, h0, h1, 1.5, st); seg(g, h1, h2, 1.5, st);                                                // handle arm
          const e = [h2[0] + (h2[0] - h1[0]) * 0.25, h2[1] + (h2[1] - h1[1]) * 0.25, h2[2]];
          seg(g, [h1[0] + (h2[0] - h1[0]) * 0.45, h1[1] + (h2[1] - h1[1]) * 0.45, h2[2]], e, 1.9, pad);   // rubber grip
        }
        return g;
      }
      return base && base.mesh ? base.mesh(pr, ctx) : barbellMesh(pr);
    },
  }));
}
