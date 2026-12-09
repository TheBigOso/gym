// Gear (package b8-65): a wrist roller held in both hands. Shares the player's module scope (THREE, GEAR).
// A held 'stick' prop with params.shape 'wrist_roller' (attach.joint 'wrist_r', attach.with 'wrist_l', grip 'handle') is
// drawn here: the item's origin is the midpoint of the two grip points and its +X runs from the left grip toward the right
// grip (src/player.js placeHeld). With no orient hook the item's +Y stays world up, so the rope always hangs straight down.
// pr.params (cm):
//   shape: 'wrist_roller'
//   length: 46 (handle, centred on the grip midpoint), d: 3.6 (handle diameter)
//   rope: 70 (from the handle centre down to the top of the plate), plateD: 25, plateT: 3 (a small weight plate)
//   hang: false draws only the handle (and the wound rope on it); the rope and plate are then a separate moving prop
//   (below) so the plate can climb as the rope winds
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
    if (p.hang === false) return g;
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
// Wrist roller rope and plate that wind up (GYM-242): a static prop { id, kind:'plate', center:[0,0,0], size:[25,25,25],
// params:{ shape:'wrist_roller_rope', grip:'end' (the grip type of the held roller), rope: 70, plateD: 25, plateT: 3,
// wind: [[t s, cm], ...] (rope wound onto the handle by clip time t; the author builds it from the summed handle turn) } }
// with no attach. Each frame the rope hangs straight down from the midpoint of the two grip points and is shorter by the
// wound length, so the plate rises while the wrists turn. Moving parts (baked in the GLB): rope, weight. The clip time comes
// from the timeline: a timeline built for an exercise with this prop records the last time it was sampled (the viewer and
// the GLB export both sample the pose just before they update the props). Any other 'plate' prop falls back to the
// earlier 'plate' plug-in (registered after every gear file has loaded, like b7-28-sandbag.js).
{
  const B865R = { t: 0 };
  const isRope = (pr) => pr && pr.kind === 'plate' && pr.params && pr.params.shape === 'wrist_roller_rope';
  if (typeof RepRig !== 'undefined' && !RepRig.__b865wind) {
    const bt = RepRig.buildTimeline; RepRig.__b865wind = true;
    RepRig.buildTimeline = function (ex) {
      const tl = bt(ex); if (!(ex.props || []).some(isRope)) return tl;
      const pose = tl.pose; tl.pose = (t) => { B865R.t = t; return pose(t); };
      return tl;
    };
  }
  const windAt = (tab, t) => {
    if (!tab || !tab.length) return 0; if (t <= tab[0][0]) return tab[0][1];
    for (let i = 1; i < tab.length; i++) if (t <= tab[i][0]) { const [t0, a] = tab[i - 1], [t1, b] = tab[i]; return a + ((b - a) * (t - t0)) / Math.max(1e-6, t1 - t0); }
    return tab[tab.length - 1][1];
  };
  const reg = () => {
    const prev = GEAR.props.plate;
    GEAR.prop('plate', {
      build(pr, ctx) {
        if (!isRope(pr)) { if (prev) return prev.build(pr, ctx); const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.3), ctx.mat)); return g; }
        const p = pr.params, U = 0.01, pd = (p.plateD ?? 25) * U, pt = (p.plateT ?? 3) * U;
        const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0, ...o });
        const cord = mat(0x2b2f36, { roughness: 0.9 }), steel = mat(0x9aa1ab, { metalness: 0.6, roughness: 0.35 }), iron = mat(0x30343b, { metalness: 0.3, roughness: 0.55 });
        const g = new THREE.Group(); g.name = pr.id;
        const rope = new THREE.Group(); rope.name = 'rope'; rope.add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 8), cord)); g.add(rope); // unit length, scaled in y
        const weight = new THREE.Group(); weight.name = 'weight'; g.add(weight); // origin at the top of the hook
        const hook = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.004, 8, 16), steel); hook.rotation.y = Math.PI / 2; hook.position.y = -0.01; weight.add(hook);
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(pd / 2, pd / 2, pt, 32), iron); plate.rotation.z = Math.PI / 2; plate.position.y = -0.02 - pd / 2; weight.add(plate);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, pt * 1.3, 16), steel); hub.rotation.z = Math.PI / 2; hub.position.copy(plate.position); weight.add(hub);
        g.userData.moving = [rope, weight];
        return g;
      },
      update(obj, live) {
        if (!isRope(live.pr)) { if (prev && prev.update) prev.update(obj, live); return; }
        const p = live.pr.params, gr = p.grip || 'handle', [rope, weight] = obj.userData.moving;
        const a = live.grip('r', gr), b = live.grip('l', gr), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
        const len = Math.max(5, (p.rope ?? 70) - windAt(p.wind, B865R.t));
        const top = live.toLocal(c, obj), bot = live.toLocal([c[0], c[1] - len, c[2]], obj);
        rope.position.copy(top).add(bot).multiplyScalar(0.5); rope.scale.set(1, top.distanceTo(bot), 1);
        weight.position.copy(bot);
      },
    });
  };
  if (typeof queueMicrotask === 'function') queueMicrotask(reg); else Promise.resolve().then(reg);
}
