// Gear (package b8-10): a one-hand kettlebell that turns over the hand during a loop, for kettlebell work that mixes a
// hanging / swinging bell (bell past the knuckles, in line with the arm: grip 'handle') with a racked or overhead bell
// (bell on the back of the forearm: grip 'rack'): swing + snatch, swing + clean + squat + press, cleans from the hang.
// A held kettlebell keeps one grip for the whole loop, so it cannot show both.
// The bell sits at a blend of the two placements, weighted by w = max(elbow term, height term):
//   elbow term  smooth((elbowFlex - 50) / 40)        a bent elbow (rack, clean pull) turns the bell onto the forearm
//   height term smooth((wristY - shoulderY + 5) / 20) a hand above the shoulder (press, snatch lockout) does too
// so the bell hangs in line with a straight arm below shoulder height (swing, hang, float) and rests on the forearm in
// the rack and overhead, turning over the hand in between. Handle along the wrist's Z axis.
// Use { id, kind:'kettlebell', center:[0,0,0], size:[15,21,21], params:{ kbflip:true, side:'r' } } with no attach.
// Hands close on it (closeHands). Moving part (baked in the GLB): bell. Without params.kbflip the kind falls back to the
// earlier kettlebell plug-in. Authoring helper: build/families/b8-10.js flipBellAt (same placement on the rig).
{
  const prev = GEAR.props.kettlebell;
  const P_ = (pr) => (pr && pr.params) || {};
  const smooth = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
  GEAR.prop('kettlebell', {
    closeHands: true,
    build(pr, ctx) {
      if (!P_(pr).kbflip) return prev ? prev.build(pr, ctx) : (() => { const g = new THREE.Group(); g.add(kettlebellMesh(pr)); return g; })();
      const g = new THREE.Group(); g.name = pr.id;
      const bell = kettlebellMesh({ id: 'bell', size: pr.size, color: pr.color }); bell.name = 'bell'; g.add(bell);
      g.userData.moving = [bell];
      return g;
    },
    update(obj, live) {
      const P = P_(live.pr);
      if (!P.kbflip) { if (prev && prev.update) prev.update(obj, live); return; }
      const bell = obj.userData.moving[0], s = P.side || 'r';
      const W = live.W, mir = live.pt('wrist_r')[2] !== W.wrist_r.p[2];
      const mv = (v) => (mir ? [v[0], v[1], -v[2]] : v);
      const S = live.pt(`shoulder_${s}`), E = live.pt(`elbow_${s}`), Wr = live.pt(`wrist_${s}`);
      const flex = 180 - live.V.angle(live.V.sub(S, E), live.V.sub(Wr, E));
      const w = Math.max(smooth((flex - 50) / 40), smooth((Wr[1] - S[1] + 5) / 20));
      const q = live.q(`wrist_${s}`);
      const gH = live.grip(s, 'handle'), gR = live.grip(s, 'rack'), p = gH.map((v, i) => v + (gR[i] - v) * w);
      const X = new THREE.Vector3(...mv(live.Q.rot(q, [0, 0, 1]))).normalize();
      const up = mv(live.Q.rot(q, [0, 1, 0])), pa = mv(live.Q.rot(q, [1, 0, 0])); // handle-grip bell up = -fingers = +Y; rack bell up = palm = +X
      const Y = new THREE.Vector3(up[0] + (pa[0] - up[0]) * w, up[1] + (pa[1] - up[1]) * w, up[2] + (pa[2] - up[2]) * w);
      Y.addScaledVector(X, -Y.dot(X)); if (Y.lengthSq() < 1e-6) Y.set(0, 1, 0); Y.normalize();
      const Z = new THREE.Vector3().crossVectors(X, Y);
      bell.position.copy(live.toLocal(p, obj));
      bell.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    },
  });
}
