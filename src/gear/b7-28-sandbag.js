// Gear (package b7-28): a sandbag (weighted bag) resting on the body, fixed in a rig joint's frame. Drawn as a moving prop
// so it rides on the athlete (e.g. across the upper back for a good morning) without changing the held-item plug-ins.
// Use { id, kind:'plate', center:[0,0,0], size:[length, diameter, diameter], color?, params:{ shape:'sandbag',
//   joint:'spine_t6', offset:[x,y,z] (bag centre in that joint's frame, cm), axis:[0,0,1] (bag axis in that frame) } }
// with no attach. Moving part (baked in the GLB): bag. Any other 'plate' prop falls back to an earlier plate prop plug-in
// (if one is registered), else a plain box. Registered after every gear file has loaded (microtask), so it chains onto
// whatever 'plate' prop plug-in exists, whatever the file order. Authoring helpers: build/families/b7-28.js (bagAt).
{
  const SB = (pr) => (pr && pr.params) || {};
  const reg = () => {
    const prev = GEAR.props.plate;
    GEAR.prop('plate', {
      build(pr, ctx) {
        const P = SB(pr);
        if (P.shape !== 'sandbag') {
          if (prev) return prev.build(pr, ctx);
          const s = (pr.size || [30, 30, 30]).map((v) => v * ctx.U), m = new THREE.Mesh(new THREE.BoxGeometry(s[0], s[1], s[2]), ctx.mat); m.position.y = s[1] / 2;
          const g = new THREE.Group(); g.add(m); return g;
        }
        const len = ((pr.size && pr.size[0]) || 55) * ctx.U, r = (((pr.size && pr.size[1]) || 22) * ctx.U) / 2;
        const cloth = new THREE.MeshStandardMaterial({ color: pr.color ? new THREE.Color(pr.color) : 0x4a5233, roughness: 0.95 });
        const strap = new THREE.MeshStandardMaterial({ color: 0x1e2124, roughness: 0.8 });
        const g = new THREE.Group(); g.name = pr.id;
        const bag = new THREE.Group(); bag.name = 'bag'; g.add(bag);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len - r * 0.7, 28), cloth); bag.add(body); // axis along local Y
        for (const s of [-1, 1]) {
          const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 14), cloth); cap.scale.set(1, 0.35, 1); cap.position.y = s * (len - r * 0.7) / 2; bag.add(cap);
          const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.01, 0.006, 6, 28), strap); band.rotation.x = Math.PI / 2; band.position.y = s * (len * 0.3); bag.add(band);
          const handle = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 16, Math.PI), strap); handle.position.set(r * 0.55, s * (len * 0.42), 0); handle.rotation.z = -Math.PI / 2; bag.add(handle);
        }
        g.userData.moving = [bag]; g.userData.bag = bag;
        return g;
      },
      update(obj, live) {
        const P = SB(live.pr); if (P.shape !== 'sandbag') { if (prev && prev.update) prev.update(obj, live); return; }
        const bag = obj.userData.bag; if (!bag) return;
        const j = P.joint || 'spine_t6', q = live.q(j), off = P.offset || [0, 0, 0], ax = P.axis || [0, 0, 1];
        // live.pt mirrors positions for a mirrored export; detect it from a joint off the midline and mirror the frame too
        const mir = Math.sign(live.pt('hip_r')[2]) !== Math.sign(live.W.hip_r.p[2]);
        const mz = (p) => (mir ? [p[0], p[1], -p[2]] : p);
        const W0 = live.W[j].p, c = live.V.add(W0, live.Q.rot(q, off)), d = live.Q.rot(q, ax);
        const a = live.toLocal(mz(c), obj), b = live.toLocal(mz(live.V.add(c, d)), obj);
        bag.position.copy(a);
        const dir = b.clone().sub(a).normalize();
        bag.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        // keep the handles (local +X) facing the joint frame's forward direction
        const fw = live.toLocal(mz(live.V.add(c, live.Q.rot(q, [1, 0, 0]))), obj).sub(a);
        const xNow = new THREE.Vector3(1, 0, 0).applyQuaternion(bag.quaternion);
        const fwP = fw.clone().addScaledVector(dir, -fw.dot(dir)).normalize();
        if (fwP.lengthSq() > 1e-6) { const ang = Math.atan2(xNow.clone().cross(fwP).dot(dir), xNow.dot(fwP)); bag.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(dir, ang)); }
      },
    });
  };
  if (typeof queueMicrotask === 'function') queueMicrotask(reg); else Promise.resolve().then(reg);
}
