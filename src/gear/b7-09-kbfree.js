// Gear (package b7-09): a free kettlebell, drawn as a moving prop instead of a held item, for two cases a held (rigid)
// kettlebell cannot show:
//  1. hang: the bell hangs from the handle under gravity whatever the wrist does (wrist curls: a held bell is fixed past
//     the knuckles and would point up when the wrist extends).
//  3. joint: the bell rests on the body, fixed in a rig joint's frame (params.joint, params.offset = handle centre in that
//     joint's frame, cm): handle along the joint's Z axis, bell hanging along its -Y (a bell on the upper back, held by
//     the horns behind the neck). The hands are placed on the handle by the author.
//  2. pass: the bell changes hands mid-loop (alternating swing, figure-8, slingshot / around-the-body pass). The bell is
//     placed at a blend of the two hands' grip points: the holding hand is the one with the straighter elbow (the free
//     arm is kept bent), blended over `band` degrees of elbow difference, so during a hand-off (both hands on the handle,
//     elbows within `band` of each other) the bell moves from one hand to the other.
// Use { id, kind:'kettlebell', center:[0,0,0], size:[15,21,21], params:{ free:true, hold:'r'|'l'|'pass'|'joint', hang:true|false,
//   band:10 } } with no attach. hold 'r' / 'l': always that hand. hang false: the bell sits past the knuckles of the
//   (blended) hand, as a held kettlebell. Hands close on it (closeHands). Moving part (baked in the GLB): bell.
// Without params.free the kind falls back to any earlier kettlebell prop plug-in, else a plain resting kettlebell.
// Authoring helpers: build/families/b7-09.js (kbFree, freeBellAt).
{
  const prev = GEAR.props.kettlebell;
  const KBF = (pr) => (pr && pr.params) || {};
  const smooth = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
  GEAR.prop('kettlebell', {
    closeHands: true,
    build(pr, ctx) {
      const P = KBF(pr);
      if (!P.free) {
        if (prev) return prev.build(pr, ctx);
        const g = new THREE.Group(); const k = kettlebellMesh(pr); k.position.y = ((pr.size && pr.size[1]) || 21) * ctx.U * 1.02; g.add(k); return g;
      }
      const g = new THREE.Group(); g.name = pr.id;
      const bell = kettlebellMesh({ id: 'bell', size: pr.size, color: pr.color }); bell.name = 'bell'; g.add(bell);
      g.userData.moving = [bell];
      return g;
    },
    update(obj, live) {
      const P = KBF(live.pr);
      if (!P.free) { if (prev && prev.update) prev.update(obj, live); return; }
      const bell = obj.userData.moving[0];
      const W = live.W, mir = live.pt('wrist_r')[2] !== W.wrist_r.p[2]; // export of a mirrored clip: positions mirrored
      const mv = (v) => (mir ? [v[0], v[1], -v[2]] : v);
      const flex = (s) => { const S = live.pt(`shoulder_${s}`), E = live.pt(`elbow_${s}`), Wr = live.pt(`wrist_${s}`); const a = live.V.sub(S, E), b = live.V.sub(Wr, E); return 180 - live.V.angle(a, b); };
      if (P.hold === 'joint') {
        const J = live.pt(P.joint), q = live.q(P.joint), off = live.Q.rot(q, P.offset || [0, 0, 0]);
        const pj = J.map((v, i) => v + mv(off)[i]);
        const X = new THREE.Vector3(...mv(live.Q.rot(q, [0, 0, 1]))).normalize(), Y0 = new THREE.Vector3(...mv(live.Q.rot(q, [0, 1, 0])));
        const Y = Y0.addScaledVector(X, -Y0.dot(X)).normalize(), Z = new THREE.Vector3().crossVectors(X, Y);
        bell.position.copy(live.toLocal(pj, obj)); bell.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
        return;
      }
      let w = P.hold === 'l' ? 0 : 1;
      if (P.hold === 'pass') w = smooth(0.5 + (flex('l') - flex('r')) / (P.band || 10));
      const gR = live.grip('r'), gL = live.grip('l'), p = gR.map((v, i) => gL[i] + (v - gL[i]) * w);
      const axis = (s) => mv(live.Q.rot(live.q(`wrist_${s}`), [0, 0, 1]));
      const fing = (s) => mv(live.Q.rot(live.q(`wrist_${s}`), [0, -1, 0]));
      let aR = axis('r'), aL = axis('l'); if (live.V.dot(aR, aL) < 0) aL = aL.map((v) => -v);
      const X = new THREE.Vector3(...aR.map((v, i) => aL[i] + (v - aL[i]) * w)).normalize();
      let Y;
      if (P.hang !== false) Y = new THREE.Vector3(0, 1, 0);
      else { const f = fing('r').map((v, i) => fing('l')[i] + (v - fing('l')[i]) * w); Y = new THREE.Vector3(-f[0], -f[1], -f[2]); }
      Y.addScaledVector(X, -Y.dot(X)); if (Y.lengthSq() < 1e-6) Y.set(0, 1, 0); Y.normalize();
      const Z = new THREE.Vector3().crossVectors(X, Y);
      bell.position.copy(live.toLocal(p, obj));
      bell.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    },
  });
}
