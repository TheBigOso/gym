// Gear (package b8-36): hanging band technique. A kettlebell hangs from a band looped over the sleeve of a two-hand
// barbell, so it follows the bar and swings freely under it (drawn hanging straight down).
// Use { id, kind:'kettlebell', center:[0,0,0], size:[15,21,21], params:{ hbt:{ side:'r'|'l', out:90, drop:30, color } } }
// with no attach. The sleeve point is `out` cm from the bar centre (the midpoint of the two hands' 'bar' grip points)
// along the bar toward the `side` hand; the band (a strip `drop` cm long, colour `color`) runs straight down from the
// sleeve to the kettlebell handle. Moving parts (baked in the GLB): bell, band. Without params.hbt the kind falls back to
// the kettlebell prop plug-in registered before this file (src/gear/b7-09-kbfree.js), unchanged.
// Authoring helpers: build/families/b8-36.js (hbtProps, hbtPoints).
{
  const prev = GEAR.props.kettlebell;
  GEAR.prop('kettlebell', {
    closeHands: prev ? prev.closeHands : true,
    build(pr, ctx) {
      const P = pr.params && pr.params.hbt;
      if (!P) return prev ? prev.build(pr, ctx) : kettlebellMesh(pr);
      const g = new THREE.Group(); g.name = pr.id;
      const bell = kettlebellMesh({ id: 'bell', size: pr.size, color: pr.color }); bell.name = 'bell'; g.add(bell);
      const len = (P.drop ?? 30) * ctx.U;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.022, len, 0.006), new THREE.MeshStandardMaterial({ color: new THREE.Color(P.color || '#d9534f'), roughness: 0.7 }));
      band.geometry.translate(0, -len / 2, 0); band.name = 'hbt_band'; g.add(band);
      g.userData.moving = [bell, band];
      return g;
    },
    update(obj, live) {
      const P = live.pr && live.pr.params && live.pr.params.hbt;
      if (!P) { if (prev && prev.update) prev.update(obj, live); return; }
      const [bell, band] = obj.userData.moving;
      const gR = live.grip('r', 'bar'), gL = live.grip('l', 'bar');
      const c = gR.map((v, i) => (v + gL[i]) / 2), ax = gR.map((v, i) => v - gL[i]), n = Math.hypot(...ax) || 1;
      const sg = P.side === 'l' ? -1 : 1, out = P.out ?? 90;
      const top = c.map((v, i) => v + (sg * out * ax[i]) / n), hdl = [top[0], top[1] - (P.drop ?? 30), top[2]];
      const X = new THREE.Vector3(ax[0], 0, ax[2]); if (X.lengthSq() < 1e-6) X.set(0, 0, 1); X.normalize();
      const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3().crossVectors(X, Y);
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
      bell.position.copy(live.toLocal(hdl, obj)); bell.quaternion.copy(q);
      band.position.copy(live.toLocal(top, obj)); band.quaternion.copy(q);
    },
  });
}
