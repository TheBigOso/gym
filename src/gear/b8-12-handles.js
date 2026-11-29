// Gear (batch 8, package b8-12): a hinged handle yoke on the end of the landmine bar, held in BOTH hands: a Viking press
// yoke (params.handles 'viking_b812': two short neutral handles) or a linebacker yoke ('linebacker_b812': longer handles,
// wider apart). The plain landmine (src/gear/bars.js) is drawn exactly as before; these wrappers only take over when the
// prop's params.handles is one of the two names above. Two props work together:
//   1. the bar and yoke frame (no attach; center = the pivot on the floor):
//      { kind: 'landmine', center: [x, 0, z], size: [34, 8, 34], params: { handles: 'viking_b812', pivotY: 8, width: 50,
//        reach: 222, plates: 1, plateD: 38 } }
//      draws the floor pivot plus a MOVING part 'yoke' (baked in the GLB): every frame it sits at the midpoint of the two
//      hands' grip points, its crossbar along the line between them, the sleeve and the shaft pointing at the pivot (the
//      shaft is `reach` cm long from the yoke centre, so the author keeps the yoke centre that far from the pivot).
//   2. the handles (two-hand held item, closes both hands):
//      { kind: 'landmine', attach: { joint: 'wrist_r', with: 'wrist_l', grip: 'handle' }, params: { handles: 'viking_b812',
//        width: 50 } }
//      two handles along the hands' grip axes. The yoke is hinged: the handles turn about the crossbar to follow the hands
//      while the frame follows the bar, as on a real Viking press attachment.
// No pr.anchor is given, so the landmine's gear line is not drawn. Units: params in cm. Authoring helpers:
// build/families/b8-12.js (yokeProps, yokeState, yokeClear, yokePress).
// Gear files are inlined in file-name order (this one before bars.js), each in its own block: the wrappers are applied
// whenever the landmine items are registered (now or later), and the drawing helpers here are this file's own.
{
  const is812 = (pr) => { const h = pr && pr.params && pr.params.handles; return h === 'viking_b812' || h === 'linebacker_b812'; };
  const dims812 = (p) => { const lb = p.handles === 'linebacker_b812'; return { W: (p.width ?? (lb ? 56 : 50)) * 0.01, hl: (lb ? 20 : 15) * 0.01, off: 0.07, reach: (p.reach ?? 222) * 0.01 }; };
  const seg812 = (a, b, r, mat) => { const d = new THREE.Vector3().subVectors(b, a), len = d.length(), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, Math.max(1e-4, len), 14), mat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const iron812 = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.35 });
  // held: the two handles through the grip points (local X = left grip to right grip, local Y = handle axis)
  const wrapHeld = (base) => Object.assign({}, base || {}, {
    mesh(pr, ctx) {
      if (!is812(pr)) return base.mesh(pr, ctx);
      const d = dims812(pr.params), g = new THREE.Group(), blk = iron812(0x23262c), st = ctx.steel();
      for (const sx of [1, -1]) {
        g.add(seg812(V3(sx * d.W / 2, -d.hl / 2, 0), V3(sx * d.W / 2, d.hl / 2, 0), 0.016, blk));
        for (const sy of [1, -1]) g.add(seg812(V3(sx * d.W / 2, sy * d.hl / 2, 0), V3(sx * d.W / 2, sy * (d.hl / 2 + 0.012), 0), 0.02, st));
      }
      return g;
    },
    orient(o) {
      if (!is812(o.pr)) return base && base.orient ? base.orient(o) : null;
      const { pR, pL, g1, g2, THREE: T } = o, x = new T.Vector3().subVectors(pR, pL).normalize();
      const a1 = new T.Vector3(1, 0, 0).applyQuaternion(g1.q), a2 = new T.Vector3(1, 0, 0).applyQuaternion(g2.q);
      const y = a1.add(a2.multiplyScalar(Math.sign(a1.dot(a2)) || 1)); y.addScaledVector(x, -y.dot(x));
      return y.lengthSq() > 1e-6 ? { y: y.normalize() } : null;
    },
  });
  // prop: floor pivot + the moving yoke frame, sleeve, plate and shaft
  const wrapProp = (base) => Object.assign({}, base || {}, {
    build(pr, ctx) {
      const g = base ? base.build(pr, ctx) : new THREE.Group();
      if (!is812(pr)) return g;
      const p = pr.params, d = dims812(p), iron = ctx.iron(0x30343b), st = ctx.steel();
      const yoke = new THREE.Group(); yoke.name = 'yoke';
      // local frame: X along the crossbar, +Z toward the pivot; the handles (held item) sit at x = +-W/2, z = 0
      for (const sx of [1, -1]) {
        yoke.add(seg812(V3(sx * d.W / 2, 0, 0.022), V3(sx * d.W / 2, 0, d.off), 0.013, iron));    // hinge arm from the handle to the frame
        yoke.add(seg812(V3(sx * (d.W / 2 - 0.02), 0, 0), V3(sx * (d.W / 2 + 0.02), 0, 0), 0.022, iron)); // hinge collar round the handle centre
      }
      yoke.add(seg812(V3(-d.W / 2, 0, d.off), V3(d.W / 2, 0, d.off), 0.015, iron));              // crossbar
      const sl = 0.41;
      yoke.add(seg812(V3(0, 0, d.off - 0.02), V3(0, 0, d.off + 0.06), 0.032, iron));             // sleeve housing
      yoke.add(seg812(V3(0, 0, d.off), V3(0, 0, d.off + sl), 0.025, st));                         // bar sleeve
      yoke.add(seg812(V3(0, 0, d.off + sl), V3(0, 0, d.reach), 0.014, st));                       // shaft to the pivot
      const n = p.plates ?? 1, D = (p.plateD ?? 38) * 0.01, pm = iron812(0x2b2f36);
      for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(D / 2, D / 2, 0.05, 36), pm); m.rotation.x = Math.PI / 2; m.position.set(0, 0, d.off + 0.12 + i * 0.055); yoke.add(m); }
      g.add(yoke); g.userData.moving = [yoke]; g.userData.yoke812 = d;
      return g;
    },
    update(obj, live) {
      if (!is812(live.pr)) { if (base && base.update) base.update(obj, live); return; }
      const yoke = obj.userData.moving[0], pr = live.pr, c0 = pr.center || [0, 0, 0];
      const gr = live.toLocal(live.grip('r'), obj), gl = live.toLocal(live.grip('l'), obj);
      const piv = live.toLocal([c0[0], pr.params.pivotY ?? 8, c0[2]], obj);
      const c = gr.clone().add(gl).multiplyScalar(0.5), x = gr.clone().sub(gl).normalize();
      const z = piv.clone().sub(c); z.addScaledVector(x, -z.dot(x)); z.normalize();
      const y = new THREE.Vector3().crossVectors(z, x);
      yoke.position.copy(c); yoke.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    },
  });
  if (GEAR.held.landmine) GEAR.held.landmine = wrapHeld(GEAR.held.landmine);
  if (GEAR.props.landmine) GEAR.props.landmine = wrapProp(GEAR.props.landmine);
  const regH = GEAR.heldItem, regP = GEAR.prop;
  GEAR.heldItem = function (kind, def) { return regH.call(this, kind, kind === 'landmine' ? wrapHeld(def) : def); };
  GEAR.prop = function (kind, def) { return regP.call(this, kind, kind === 'landmine' ? wrapProp(def) : def); };
}
