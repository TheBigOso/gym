// Gear (package b8-50): a stability ball passed between the hands and the feet (V-up pass), drawn as a moving prop.
// { id, kind:'stability_ball', center:[0,0,0], size:[d,d,d], params:{ b850pass:true, grip:d+3, band:8, feet:0.12 } }
// with no attach. The ball centre is a blend of two holds:
//   hands: the midpoint of the two hands' grip points (as a two-hand medicine ball);
//   feet:  the midpoint of the two lower shins, `feet` of the way from each ankle joint toward its knee.
// The hands hold the ball while their grip points are `grip` cm apart (the ball's width): weight on the hands =
// smoothstep(1 - |grip gap - grip| / band). Hands wider (letting go outward) or narrower (free, overhead) hand the ball
// to the shins, which the author keeps squeezing it whenever the hands are off. Moving part: ball.
// Without params.b850pass the kind falls back to the stability ball registered before this file.
// Authoring helpers: build/families/b8-50.js (passBallAt mirrors this placement in Node).
{
  const prev = GEAR.props.stability_ball;
  const PP = (pr) => (pr && pr.params) || {};
  const smooth = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
  GEAR.prop('stability_ball', {
    build(pr, ctx) {
      const P = PP(pr);
      if (!P.b850pass) return prev.build(pr, ctx);
      const g = new THREE.Group(); g.name = pr.id;
      const D = ((pr.size && pr.size[0]) || 55) * ctx.U;
      const ball = new THREE.Group(); ball.name = 'ball';
      const mat = new THREE.MeshStandardMaterial({ color: pr.color ? new THREE.Color(pr.color) : 0x3d7fd6, roughness: 0.45, metalness: 0 });
      ball.add(new THREE.Mesh(new THREE.SphereGeometry(D / 2, 48, 32), mat));
      for (const rx of [0, Math.PI / 2]) { const s = new THREE.Mesh(new THREE.TorusGeometry(D / 2 + 0.001, 0.0015, 6, 64), new THREE.MeshStandardMaterial({ color: 0x2c5fa8, roughness: 0.8 })); s.rotation.y = rx; ball.add(s); }
      g.add(ball); g.userData.moving = [ball];
      return g;
    },
    update(obj, live) {
      const P = PP(live.pr);
      if (!P.b850pass) { if (prev && prev.update) prev.update(obj, live); return; }
      const ball = obj.userData.moving[0], V = live.V, f = P.feet ?? 0.12;
      const gR = live.grip('r'), gL = live.grip('l'), hc = V.scale(V.add(gR, gL), 0.5);
      const sh = (s) => { const a = live.pt(`ankle_${s}`), k = live.pt(`knee_${s}`); return V.add(a, V.scale(V.sub(k, a), f)); };
      const fR = sh('r'), fL = sh('l'), fc = V.scale(V.add(fR, fL), 0.5);
      const w = 1 - smooth(1 - Math.abs(V.len(V.sub(gR, gL)) - (P.grip ?? 58)) / (P.band || 8));
      const c = V.add(hc, V.scale(V.sub(fc, hc), w));
      ball.position.copy(live.toLocal(c, obj));
    },
  });
}
