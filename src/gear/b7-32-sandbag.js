// Gear (package b7-32): a sandbag that rides on the body, drawn as a moving prop fixed in a rig joint's frame.
// Use { id, kind:'plate', center:[0,0,0], size:[length, diameter, diameter], params:{ shape:'b732_sandbag', joint:'spine_t6',
//   offset:[x,y,z] (bag centre in the joint's frame, cm), axis:[x,y,z] (bag length direction, joint frame), up:[x,y,z]
//   (joint frame; the side the bag's middle bulges toward when draped), drape: 0 (deg; > 0 bends the bag in the middle so
//   both ends droop away from `up`, e.g. a bag draped over one shoulder) } } with no attach.
// The bag is a canvas cylinder with rounded ends, two dark straps and two carry handles. It moves with the joint every
// frame (moving part 'bag', baked in the GLB). Without params.shape 'b732_sandbag' the kind falls back to any earlier
// 'plate' prop plug-in, else a plain plate lying flat on the floor. The hands are placed on the bag by the author
// (build/families/b7-32.js sandbag helpers). No closeHands: it would apply to every 'plate' prop.
{
  const prev = GEAR.props.plate;
  const SBP = (pr) => (pr && pr.params) || {};
  const sbMat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0, ...o });
  // one rounded cylinder along +X from x0 to x1 (metres), radius r
  function sbLog(g, x0, x1, r, mat) {
    const len = Math.max(1e-3, x1 - x0 - 2 * r * 0.6), body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 20), mat);
    body.rotation.z = Math.PI / 2; body.position.x = (x0 + x1) / 2; g.add(body);
    for (const s of [-1, 1]) { const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 12), mat); cap.scale.set(0.6, 1, 1); cap.position.x = (x0 + x1) / 2 + s * len / 2; g.add(cap); }
    return len;
  }
  function sandbagMesh(pr) {
    const P = SBP(pr), U_ = 0.01, L_ = ((pr.size && pr.size[0]) || 60) * U_, R_ = (((pr.size && pr.size[1]) || 28) * U_) / 2;
    const canvas = sbMat(pr.color ? new THREE.Color(pr.color) : 0x6b6a45), strap = sbMat(0x23251f);
    const drape = ((P.drape || 0) * Math.PI) / 180;
    const inner = new THREE.Group(); // built along +X, middle bulging toward +Y
    const half = (sgn) => { // one half of the bag from the middle outward, tilted down by the drape angle
      const h = new THREE.Group(); sbLog(h, -R_ * 0.4, L_ / 2, R_, canvas);
      const band = new THREE.Mesh(new THREE.TorusGeometry(R_ * 1.01, 0.006, 6, 28), strap); band.rotation.y = Math.PI / 2; band.position.x = L_ * 0.28; h.add(band);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 16, Math.PI), strap); handle.position.set(L_ * 0.28, R_ * 0.98, 0); h.add(handle);
      h.rotation.z = sgn > 0 ? -drape : Math.PI + drape; inner.add(h);
    };
    if (drape > 0.01) { half(1); half(-1); }
    else {
      sbLog(inner, -L_ / 2, L_ / 2, R_, canvas);
      for (const s of [-1, 1]) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(R_ * 1.01, 0.006, 6, 28), strap); band.rotation.y = Math.PI / 2; band.position.x = s * L_ * 0.28; inner.add(band);
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 16, Math.PI), strap); handle.position.set(s * L_ * 0.28, R_ * 0.98, 0); inner.add(handle);
      }
    }
    return inner;
  }
  GEAR.prop('plate', {
    build(pr, ctx) {
      const P = SBP(pr);
      if (P.shape !== 'b732_sandbag') {
        if (prev) return prev.build(pr, ctx);
        const g = new THREE.Group(), D = ((pr.size && pr.size[1]) || 45) * ctx.U, w = 0.04;
        const m = new THREE.Mesh(new THREE.CylinderGeometry(D / 2, D / 2, w, 32), ctx.iron(0x2b2d31)); m.position.y = w / 2; g.add(m); return g;
      }
      const g = new THREE.Group(); g.name = pr.id;
      const bag = new THREE.Group(); bag.name = 'bag'; bag.add(sandbagMesh(pr)); g.add(bag);
      g.userData.moving = [bag];
      return g;
    },
    update(obj, live) {
      const P = SBP(live.pr);
      if (P.shape !== 'b732_sandbag') { if (prev && prev.update) prev.update(obj, live); return; }
      const bag = obj.userData.moving[0], W = live.W, j = P.joint || 'spine_t6';
      const mir = live.pt(j)[2] !== W[j].p[2]; // export of a mirrored clip: positions come in mirrored
      const mv = (v) => (mir ? [v[0], v[1], -v[2]] : v);
      const q = live.q(j), J = live.pt(j), off = mv(live.Q.rot(q, P.offset || [0, 0, 0]));
      const pc = J.map((v, i) => v + off[i]);
      const X = new THREE.Vector3(...mv(live.Q.rot(q, P.axis || [0, 0, 1]))).normalize();
      const Y = new THREE.Vector3(...mv(live.Q.rot(q, P.up || [0, 1, 0])));
      Y.addScaledVector(X, -Y.dot(X)); if (Y.lengthSq() < 1e-6) Y.set(0, 1, 0); Y.normalize();
      const Z = new THREE.Vector3().crossVectors(X, Y);
      bag.position.copy(live.toLocal(pc, obj));
      bag.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    },
  });
}
