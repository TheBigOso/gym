// Gear (batch 7, package b7-33): a sandbag, a steel mace and a plate held flat-on in front of the body, drawn by wrapping
// the barbell held item (two hands, attach { joint:'wrist_r', with:'wrist_l', grip:'handle' }). The wrapper only takes
// over when the prop's params.shape is one of its own keys; every other barbell goes to the item registered before it (or
// the player's own barbellMesh), so wrappers registered later still chain to this one. Authoring helpers (geometry shared
// with the clearance checks): build/families/b7-33.js (sandbagGeom, maceGeom, plateFaceGeom). Units: pr.size and params
// in cm, meshes in metres. Item frame (src/player.js placeHeld): origin midway between the two grip points, +X toward the
// right hand's grip, +Y up (orthogonalised), +Z = X cross Y.
//
// 1. Sandbag: { kind:'barbell', size:[length, diameter, diameter], params:{ shape:'sandbag_b733', up: 9, back: 4 } }.
//    A soft cylinder along X (default 60 x 28 cm) with two grab handles; its centre sits `up` cm above and `back` cm
//    behind (+Z, toward the body when the hands are in front) the grip midpoint, so it rests on the forearms in a front
//    rack. Default colour olive drab; pr.color overrides.
// 2. Steel mace: { kind:'barbell', size:[length, ballD, ballD], params:{ shape:'mace_b733', below: 22, ballD: 13 } }.
//    The hands are stacked on the handle (the right hand above the left), so +X runs up the handle toward the ball: the
//    handle (2.6 cm) runs from `below` cm past the left hand (-X) to the ball centre at (length - below) cm along +X.
//    The orient hook keeps +Y horizontal (the item's forward), since X is close to vertical.
// 3. Plate held flat-on: { kind:'barbell', size:[D, D, thick], params:{ shape:'plateface_b733', thick: 4 } }. A bumper-
//    style plate (D default 45) in the plane of X and Y (axis along Z), the hands on the rim at 3 and 9 o'clock (grip
//    points D - 3 cm apart), as when the plate is pressed or held overhead with straight arms.
const B733 = { U: 0.01 };
{
  const base = GEAR.held.barbell;
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, metalness: 0, ...o });
  const steel = () => new THREE.MeshStandardMaterial({ color: 0x8a9099, roughness: 0.35, metalness: 0.8 });
  const mine = (pr) => { const s = pr && pr.params && pr.params.shape; return s === 'sandbag_b733' || s === 'mace_b733' || s === 'plateface_b733'; };
  function sandbag(pr) {
    const p = pr.params || {}, U = B733.U, len = ((pr.size && pr.size[0]) || 60) * U, d = ((pr.size && pr.size[1]) || 28) * U, g = new THREE.Group(); g.name = pr.id;
    const c = new THREE.Vector3(0, (p.up ?? 9) * U, (p.back ?? 4) * U);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(d / 2, Math.max(0.01, len - d), 8, 24), mat(pr.color ? new THREE.Color(pr.color) : 0x4b5320, { roughness: 0.95 }));
    body.rotation.z = Math.PI / 2; body.scale.set(1, 1, 0.92); body.position.copy(c); g.add(body);
    for (const sx of [-1, 1]) { // seams near the ends
      const seam = new THREE.Mesh(new THREE.TorusGeometry(d / 2 * 0.98, 0.004, 6, 32), mat(0x2f3414)); seam.rotation.y = Math.PI / 2; seam.position.set(c.x + sx * (len / 2 - d * 0.55), c.y, c.z); g.add(seam);
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 16, Math.PI), mat(0x15171a)); h.position.set(c.x + sx * len * 0.22, c.y + d / 2 - 0.004, c.z); g.add(h);
    }
    return g;
  }
  function mace(pr) {
    const p = pr.params || {}, U = B733.U, len = ((pr.size && pr.size[0]) || 100) * U, below = (p.below ?? 22) * U, ball = ((p.ballD ?? (pr.size && pr.size[1])) || 13) * U, g = new THREE.Group(); g.name = pr.id;
    const x0 = -below, x1 = len - below - ball * 0.3;
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, x1 - x0, 16), steel()); h.rotation.z = Math.PI / 2; h.position.x = (x0 + x1) / 2; g.add(h);
    const knurl = new THREE.Mesh(new THREE.CylinderGeometry(0.0138, 0.0138, 0.3, 16), mat(0x5d636b, { roughness: 0.9, metalness: 0.5 })); knurl.rotation.z = Math.PI / 2; knurl.position.x = x0 + 0.17; g.add(knurl);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), steel()); cap.position.x = x0; g.add(cap);
    const head = new THREE.Mesh(new THREE.SphereGeometry(ball / 2, 28, 20), mat(0x2b2e33, { roughness: 0.5, metalness: 0.6 })); head.position.x = len - below; g.add(head);
    return g;
  }
  function plateFace(pr) {
    const p = pr.params || {}, U = B733.U, D = ((pr.size && pr.size[0]) || 45) * U, w = (p.thick ?? (pr.size && pr.size[2]) ?? 4) * U, g = new THREE.Group(); g.name = pr.id;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(D / 2, D / 2, w, 48), mat(pr.color ? new THREE.Color(pr.color) : 0x24272c, { roughness: 0.85 }));
    disc.rotation.x = Math.PI / 2; g.add(disc);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, w + 0.004, 24), steel()); hub.rotation.x = Math.PI / 2; g.add(hub);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.0255, 0.0255, w + 0.006, 20), mat(0x0d0e10)); hole.rotation.x = Math.PI / 2; g.add(hole);
    return g;
  }
  GEAR.heldItem('barbell', Object.assign({}, base || {}, {
    mesh(pr, ctx) {
      const s = pr && pr.params && pr.params.shape;
      if (s === 'sandbag_b733') return sandbag(pr);
      if (s === 'mace_b733') return mace(pr);
      if (s === 'plateface_b733') return plateFace(pr);
      return base && base.mesh ? base.mesh(pr, ctx) : barbellMesh(pr);
    },
    orient(o) {
      if (mine(o.pr)) {
        if (o.pr.params.shape !== 'mace_b733') return null; // default: +Y up
        const x = o.pR.clone().sub(o.pL).normalize(), y = new o.THREE.Vector3(1, 0, 0).addScaledVector(x, -x.x);
        return y.lengthSq() > 1e-4 ? { y: y.normalize() } : null;
      }
      return base && base.orient ? base.orient(o) : null;
    },
  }));
}
