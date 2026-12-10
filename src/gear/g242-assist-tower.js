// Gear: the assisted pull-up machine as ONE frame, drawn as a style of the lever machine (GEAR.prop('lever_machine') with
// params.style 'assist_tower'). Every other lever machine is drawn as before (src/gear/lever.js and the other styles).
// GYM-242: the machine had been a free-standing pull-up bar plus a separate stack tower with a long knee pad lever.
//   - a floor base, two front uprights about 0.5 m in front of the athlete with the weight stack between them, top
//     rails from the upright tops back to the pull-up handles (a bar along Z at the hands), a cross axle on two short
//     posts low in front of the knees, and a step on each side;
//   - the knee pad lever ('arm', moving): two side arms (outside the thighs) from the axle back under the shins, a cross
//     tube at their ends, and the knee pad ('kneepad', moving) pinned on it. Each frame the arm turns so the pad sits
//     where the lever's circle meets the underside of the shins (the shins rest on the pad and slide a little along it,
//     as on the real machine) and the pad lies along the shins. The GLB export bakes both moving nodes.
// Units: cm, prop-local (origin at the prop centre on the floor, +X forward, +Y up, +Z the athlete's right).
// params (besides the lever machine keys type 'leg_press', arms 'single', pivot, end):
//   style 'assist_tower'
//   at    { bar: [x, y], half (|z| of the uprights, rails and bar ends), front (x of the uprights), stack: { h, w, d },
//           armZ (|z| of the side arms), pad: [depth, thick, width], off (pad centre below the shin axis, cm),
//           step: { y, x } }
// Authoring: build/author-assisted-pull-up.js (atParts and atPose are shared with the clearance and contact checks).
function atParts(params) {
  const P = params, A = Object.assign({ bar: [0, 218], half: 45, front: 52, stack: { h: 125, w: 26, d: 16 }, armZ: 28, pad: [22, 6, 46], off: 8.5, step: { y: 42, x: 18 } }, P.at || {});
  const piv = [P.pivot[0], P.pivot[1], 0], [bx, by] = A.bar, H = A.half, XF = A.front, XP = piv[0], st = [], mv = [], pad = [];
  st.push({ t: 'tube', id: 'bar', a: [bx, by, -H], b: [bx, by, H], r: 1.6, m: 'steel' });
  for (const z of [H, -H]) {
    st.push({ t: 'tube', id: 'rail', a: [bx - 4, by, z], b: [XF, by, z], r: 2.6, m: 'frame' });
    st.push({ t: 'box', id: 'upright', c: [XF, (by + 8) / 2, z], s: [6, by + 8, 6], m: 'frame' });
    st.push({ t: 'box', id: 'post', c: [XP, (piv[1] + 5) / 2, z], s: [5, piv[1] + 5, 5], m: 'frame' });
    st.push({ t: 'box', id: 'base', c: [(XP - 10 + XF + 12) / 2, 1.5, z], s: [XF + 12 - XP + 10, 3, 6], m: 'frame' });
    const sz = Math.sign(z) * (H - 10);
    st.push({ t: 'box', id: 'step', c: [A.step.x, A.step.y, sz], s: [22, 3, 16], m: 'tread' });
    st.push({ t: 'tube', id: 'stepbrace', a: [A.step.x + 10, A.step.y - 1.5, sz], b: [XP, A.step.y - 14, sz], r: 1.4, m: 'frame' });
    st.push({ t: 'tube', id: 'stepbrace2', a: [XP, A.step.y - 1.5, sz], b: [XP, A.step.y - 1.5, z], r: 1.4, m: 'frame' });
  }
  st.push({ t: 'tube', id: 'topcross', a: [XF, by + 5, -H], b: [XF, by + 5, H], r: 2.6, m: 'frame' });
  for (const x of [XP - 10, XF + 12]) st.push({ t: 'box', id: 'cross', c: [x, 1.5, 0], s: [6, 3, 2 * H + 6], m: 'frame' });
  st.push({ t: 'tube', id: 'axle', a: [XP, piv[1], -H], b: [XP, piv[1], H], r: 2, m: 'steel' });
  // weight stack between the uprights: guide rods, plates, top plate, a cable from the top to the top cross
  const S = A.stack, sx = XF;
  for (const z of [S.w / 2 - 3, -(S.w / 2 - 3)]) st.push({ t: 'tube', id: 'rod', a: [sx, 3, z], b: [sx, S.h, z], r: 1, m: 'steel' });
  st.push({ t: 'box', id: 'plates', c: [sx, 3 + 22, 0], s: [S.d, 44, S.w], m: 'plate' });
  st.push({ t: 'box', id: 'stacktop', c: [sx, 3 + 46, 0], s: [S.d - 2, 3, S.w - 6], m: 'accent' });
  st.push({ t: 'box', id: 'stackcap', c: [sx, S.h + 2, 0], s: [S.d + 4, 4, S.w + 8], m: 'frame' });
  st.push({ t: 'box', id: 'stackfoot', c: [sx, 1.5, 0], s: [S.d + 4, 3, S.w + 8], m: 'frame' });
  st.push({ t: 'tube', id: 'stackcol', a: [sx, S.h + 4, 0], b: [sx, by + 5, 0], r: 2.2, m: 'frame' });
  // the knee pad lever at rest (lever angle 0), arm-relative points in prop-local cm
  const e = P.end, z = A.armZ;
  for (const s of [1, -1]) mv.push({ t: 'tube', id: s > 0 ? 'arm_r' : 'arm_l', a: [piv[0], piv[1], s * z], b: [e[0], e[1], s * z], r: 2.6, m: 'accent' });
  mv.push({ t: 'tube', id: 'hub', a: [piv[0], piv[1], -z - 3], b: [piv[0], piv[1], z + 3], r: 3.6, m: 'frame' });
  mv.push({ t: 'tube', id: 'pin', a: [e[0], e[1], -z - 2], b: [e[0], e[1], z + 2], r: 2, m: 'steel' });
  // knee pad, local to its own node (centre at the pin; +X along the shins, +Y up)
  pad.push({ t: 'box', id: 'kneepad', c: [0, 0, 0], s: A.pad, m: 'uph' });
  pad.push({ t: 'box', id: 'padbase', c: [0, -A.pad[1] / 2 - 1, 0], s: [A.pad[0] - 4, 2, A.pad[2] - 4], m: 'frame' });
  return { st, mv, pad, piv, A };
}
// lever angle and knee pad placement from the knees and ankles (prop-local cm): the pad centre is where the lever's
// circle meets the line A.off cm below the shin axis (midline of both shins), on the knees' side of the pivot
function atPose(params, kr, ar, kl, al) {
  const P = params, G = atParts(P), A = G.A, piv = G.piv, e = P.end;
  const K = [(kr[0] + kl[0]) / 2, (kr[1] + kl[1]) / 2], N = [(ar[0] + al[0]) / 2, (ar[1] + al[1]) / 2];
  let d = [N[0] - K[0], N[1] - K[1]]; const n0 = Math.hypot(d[0], d[1]); d = [d[0] / n0, d[1] / n0];
  const dn = d[0] > 0 ? [d[1], -d[0]] : [-d[1], d[0]]; const down = dn[1] < 0 ? dn : [-dn[0], -dn[1]];
  const Q = [K[0] + down[0] * A.off, K[1] + down[1] * A.off]; // a point on the pad-centre line
  const r = Math.hypot(e[0] - piv[0], e[1] - piv[1]), f = [Q[0] - piv[0], Q[1] - piv[1]];
  const b = f[0] * d[0] + f[1] * d[1], c = f[0] * f[0] + f[1] * f[1] - r * r, disc = Math.max(0, b * b - c);
  const ts = [-b - Math.sqrt(disc), -b + Math.sqrt(disc)].map((t) => [Q[0] + d[0] * t, Q[1] + d[1] * t]);
  const C = ts.reduce((p, q) => (q[0] < p[0] ? q : p)); // the crossing behind the pivot (under the shins)
  const ang = Math.atan2(C[1] - piv[1], C[0] - piv[0]) - Math.atan2(e[1] - piv[1], e[0] - piv[0]);
  const padRot = Math.atan2(-d[1], -d[0]); // pad +X points from the ankles to the knees (forward)
  return { deg: (((ang * 180) / Math.PI + 540) % 360) - 180, pad: [C[0], C[1], 0], padRot, miss: Math.sqrt(Math.max(0, -(b * b - c))) };
}
if (typeof GEAR !== 'undefined') {
  const isAt = (pr) => !!(pr && pr.params && pr.params.style === 'assist_tower');
  const atBuild = (pr, ctx) => {
    const { THREE, U } = ctx, P = pr.params, G = atParts(P), g = new THREE.Group();
    const M = {
      frame: ctx.iron(0x2b2f36), steel: ctx.steel(), uph: new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.75 }), tread: new THREE.MeshStandardMaterial({ color: 0x3a3f48, roughness: 0.9 }),
      accent: new THREE.MeshStandardMaterial({ color: pr.color ? new THREE.Color(pr.color) : 0xb8342e, roughness: 0.5, metalness: 0.3 }),
      plate: new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.7, metalness: 0.2 }),
    };
    const v3 = (p) => new THREE.Vector3(p[0] * U, p[1] * U, p[2] * U);
    const tube = (a, b, r, m) => { const A = v3(a), B = v3(b), d = B.clone().sub(A), L = Math.max(1e-4, d.length()); const t = new THREE.Mesh(new THREE.CylinderGeometry(r * U, r * U, L, 16), m); t.position.copy(A).addScaledVector(d, 0.5); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.multiplyScalar(1 / L)); return t; };
    const make = (it, rel) => {
      if (it.t === 'tube') return tube(rel(it.a), rel(it.b), it.r, M[it.m]);
      const b = new THREE.Mesh(new THREE.BoxGeometry(it.s[0] * U, it.s[1] * U, it.s[2] * U), M[it.m]); b.position.copy(v3(rel(it.c))); return b;
    };
    for (const it of G.st) g.add(make(it, (p) => p));
    const arm = new THREE.Group(); arm.name = 'arm'; arm.userData.arm = 'arm'; arm.position.copy(v3(G.piv)); g.add(arm);
    const rel = (p) => [p[0] - G.piv[0], p[1] - G.piv[1], p[2]];
    for (const it of G.mv) { const m = make(it, rel); m.castShadow = true; arm.add(m); }
    const pad = new THREE.Group(); pad.name = 'kneepad'; pad.position.copy(v3(P.end)); g.add(pad);
    for (const it of G.pad) { const m = make(it, (p) => p); m.castShadow = true; pad.add(m); }
    g.userData.moving = [arm, pad]; g.userData.lever = P; g.userData.assist = { arm, pad };
    return g;
  };
  const atUpdate = (obj, live) => {
    const P = obj.userData.lever, U = live.U, { arm, pad } = obj.userData.assist;
    const loc = (j) => { const v = live.toLocal(live.pt(j), obj); return [v.x / U, v.y / U, v.z / U]; };
    const o = atPose(P, loc('knee_r'), loc('ankle_r'), loc('knee_l'), loc('ankle_l'));
    arm.rotation.set(0, 0, (o.deg * Math.PI) / 180);
    pad.position.set(o.pad[0] * U, o.pad[1] * U, 0); pad.rotation.set(0, 0, o.padRot);
  };
  const wrapProp = (base) => Object.assign({}, base || {}, {
    build(pr, ctx) { return isAt(pr) ? atBuild(pr, ctx) : base.build(pr, ctx); },
    update(obj, live) { if (obj.userData.assist) return atUpdate(obj, live); if (base && base.update) return base.update(obj, live); },
  });
  if (GEAR.props.lever_machine) GEAR.props.lever_machine = wrapProp(GEAR.props.lever_machine);
  const regP = GEAR.prop;
  GEAR.prop = function (kind, def) { return regP.call(this, kind, kind === 'lever_machine' ? wrapProp(def) : def); };
}
if (typeof module !== 'undefined' && module.exports) module.exports = { atParts, atPose };
