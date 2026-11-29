// Gear (package b8-39): a kettlebell that changes grip mid-loop, drawn as a moving prop (a held kettlebell keeps one grip
// for the whole loop). params.grip839:
//  'clean'  one hand (params.side 'r'): the bell hangs past the knuckles (handle grip) while the elbow is long and rolls
//           onto the back of the forearm (rack grip) as the elbow bends; blended by the elbow flexion between params.f0
//           and params.f1 degrees (default 60 to 100). For dead cleans and cleans to the rack.
//  'goblet' two hands: the bell hangs past the knuckles of both hands on the handle (swing) while the elbows are long and
//           moves to the goblet (horns) hold against the chest as the elbows bend: handle at the fingertips' midpoint plus
//           params.offset (rig space cm, default [-2, -11, 0]), bell hanging straight down. Same f0 / f1 blend on the mean
//           elbow flexion.
// Use { id, kind:'kettlebell', center:[0,0,0], size:[15,21,21], params:{ grip839:'clean'|'goblet', side:'r', f0, f1, offset } }
// with no attach. Hands close on it. Moving part (baked in the GLB): bell. Without params.grip839 the kind falls back to
// the earlier kettlebell plug-in. Authoring helpers: build/families/b8-39.js (kbGrip, gripBell).
{
  const prev839 = GEAR.props.kettlebell;
  const P839 = (pr) => (pr && pr.params) || {};
  const sm839 = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
  GEAR.prop('kettlebell', {
    closeHands: true,
    build(pr, ctx) {
      const P = P839(pr);
      if (!P.grip839) return prev839.build(pr, ctx);
      const g = new THREE.Group(); g.name = pr.id;
      const bell = kettlebellMesh({ id: 'bell', size: pr.size, color: pr.color }); bell.name = 'bell'; g.add(bell);
      g.userData.moving = [bell];
      return g;
    },
    update(obj, live) {
      const P = P839(live.pr);
      if (!P.grip839) { if (prev839.update) prev839.update(obj, live); return; }
      const bell = obj.userData.moving[0], VV = live.V;
      const W = live.W, mir = live.pt('wrist_r')[2] !== W.wrist_r.p[2];
      const mv = (v) => (mir ? [v[0], v[1], -v[2]] : v);
      const flex = (s) => { const S = live.pt(`shoulder_${s}`), E = live.pt(`elbow_${s}`), Wr = live.pt(`wrist_${s}`); return 180 - VV.angle(VV.sub(S, E), VV.sub(Wr, E)); };
      const rot = (s, v) => mv(live.Q.rot(live.q(`wrist_${s}`), v));
      const f0 = P.f0 ?? 60, f1 = P.f1 ?? 100;
      let p, X, down;
      if (P.grip839 === 'goblet') {
        const w = sm839(((flex('r') + flex('l')) / 2 - f0) / (f1 - f0));
        const gR = live.grip('r'), gL = live.grip('l'), hA = VV.scale(VV.add(gR, gL), 0.5);
        const tR = live.pt('handtip_r'), tL = live.pt('handtip_l'), hG = VV.add(VV.scale(VV.add(tR, tL), 0.5), mv(P.offset || [-2, -11, 0]));
        const xA = VV.norm(VV.sub(gR, gL)), xG0 = VV.sub(tR, tL), xG = VV.norm([xG0[0], 0, xG0[2]]);
        let fA = VV.add(rot('r', [0, -1, 0]), rot('l', [0, -1, 0])); fA = VV.sub(fA, VV.scale(xA, VV.dot(fA, xA)));
        fA = VV.len(fA) > 1e-6 ? VV.norm(fA) : [0, -1, 0];
        p = VV.lerp(hA, hG, w); X = VV.norm(VV.lerp(xA, VV.dot(xA, xG) < 0 ? VV.scale(xG, -1) : xG, w)); down = VV.norm(VV.lerp(fA, [0, -1, 0], w));
      } else {
        const s = P.side || 'r', w = sm839((flex(s) - f0) / (f1 - f0));
        p = live.grip(s, 'handle'); X = VV.norm(rot(s, [0, 0, 1])); down = VV.norm(VV.lerp(rot(s, [0, -1, 0]), rot(s, [-1, 0, 0]), w));
      }
      const Xv = new THREE.Vector3(...X), Y = new THREE.Vector3(-down[0], -down[1], -down[2]);
      Y.addScaledVector(Xv, -Y.dot(Xv)); if (Y.lengthSq() < 1e-6) Y.set(0, 1, 0); Y.normalize();
      const Z = new THREE.Vector3().crossVectors(Xv, Y);
      bell.position.copy(live.toLocal(p, obj));
      bell.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Xv, Y, Z));
    },
  });
}
