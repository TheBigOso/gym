// b8-43: head-supported alternating rear lateral raise (standing bent over, forehead on the top of a steep incline bench
// pad). Shared by the neutral-grip and the overhand (pronated) versions.
//  - setup(): hinge base (trunk 17 degrees above horizontal), neck flexed so the forehead rests on the pad; a narrow
//    incline bench (pad about 70 degrees) in front of the athlete, its pad plane through the forehead contact.
//  - keys(grip): right-arm sweep keys about the trunk's long axis (as author-dumbbell-rear-delt-fly.js).
const L = require('../lib');
const { V, r1, clone } = L;
const F = require('./b3-shoulders');
const DB = require('./dumbbell');
const B = require('./b8-43');

const TRUNK = 17;
function setup({ angle = 70, width = 22, seat = 24, back = 52 } = {}) {
  const base = F.hinge({ stance: 13, knee: 24, trunk: TRUNK });
  base.pose.ch.neck_c7 = { rot: 0, flex: 6 }; base.pose.ch.head_c1 = { rot: 0, flex: 8 };
  const W = L.fk(base.pose, base.contacts), a = angle * Math.PI / 180;
  const P = B.extreme(W, 'head', [Math.sin(a), -Math.cos(a), 0]); // forehead point facing the pad
  const t = (45 - P[1]) / Math.sin(a), hingeX = r1(P[0] + t * Math.cos(a));
  // side +1: the pad rises toward +X from the hinge at x + seat / 2; the seat runs back toward the athlete
  const bench = DB.bench({ x: r1(hingeX - seat / 2), z: 0, seat, height: 45, width, angle, back, side: 1 });
  bench.forehead = P;
  return { base, bench, W };
}
// signed distance from a point to the pad surface (normal up and back toward the athlete)
function padGap(bench, p) { const d = bench.padDir, n = [-d[1], d[0], 0]; return V.dot(V.sub(p, bench.hinge), n); }
function keys(base, { grip = 'neutral' } = {}) {
  const PLANE0 = grip === 'neutral' ? 86 : 74, PLANE1 = -4, ELEV0 = 90 - TRUNK - 2 + (grip === 'neutral' ? 0 : 4), ELEV1 = 78;
  const palm = grip === 'neutral' ? [0, 0, -1] : [-1, 0, -0.15];
  const b = F.armKeys(base.pose, [{ name: 'bottom', plane: PLANE0, elev: ELEV0, axial: -PLANE0, flex: 16, pron: grip === 'neutral' ? 0 : 90, palm, sc: { protract: 6, elevate: 0 } }], base.contacts);
  const Bt = b.poses.bottom, AX = Bt.ch.shoulder_r.axial, PRON = Bt.ch.wrist_r.pron, P0 = Bt.ch.shoulder_r.plane, E0 = Bt.ch.shoulder_r.elev;
  const P = { bottom: Bt };
  for (const [name, f] of [['r25', 0.25], ['r50', 0.5], ['r75', 0.75], ['top', 1]]) {
    const p = clone(Bt), k = f * f * (3 - 2 * f) * 0.3 + f * 0.7;
    p.ch.shoulder_r = { plane: r1(P0 + (PLANE1 - P0) * f), elev: r1(E0 + (ELEV1 - E0) * k), axial: AX };
    p.ch.elbow_r = { flex: r1(16 + 4 * f) }; p.ch.wrist_r = { pron: PRON, flex: 0, dev: 0 };
    p.ch.sc_r = { protract: r1(6 - 20 * f), elevate: 0 };
    P[name] = p;
  }
  P.squeeze = clone(P.top); P.squeeze.ch.sc_r.protract = r1(P.top.ch.sc_r.protract - 2);
  return { P, err: b.err };
}
module.exports = { setup, keys, padGap, TRUNK };
// Whole module: alternating (right, then left) with a squeeze at the top of each rep; phases from meta
// (setup, raiseR, holdR, lowerR, raiseL, holdL, lowerL, reset).
function build(meta, grip) {
  const H = require('./hips');
  const S = require('./b4-shoulders2');
  const { base, bench } = setup({ width: 16 });
  const { P } = keys(base, { grip });
  const poses = { both: B.bi(base.pose, P.bottom) };
  for (const k of ['r25', 'r50', 'r75', 'top', 'squeeze']) { poses[`R_${k}`] = B.alt(base.pose, P[k], P.bottom); poses[`L_${k}`] = B.alt(base.pose, P.bottom, P[k]); }
  const T = B.phaseT(meta);
  const rep1 = (sd, a, h, l) => [...B.run(['r25', 'r50', 'r75', 'top'].map((k) => `${sd}_${k}`), T[a].start, T[a].end), [(T[h].start + T[h].end) / 2, `${sd}_squeeze`], [T[h].end, `${sd}_top`],
    ...B.run(['r75', 'r50', 'r25'].map((k) => `${sd}_${k}`).concat(['both']), T[l].start, T[l].end)];
  const keyframes = B.kf([[0, 'both'], [T.setup.end, 'both'], ...rep1('R', 'raiseR', 'holdR', 'lowerR'), ...rep1('L', 'raiseL', 'holdL', 'lowerL'), [meta.timeline.duration, 'both']]);
  // body against the pad: only the head may touch it (hair / crown shapes rest on it); everything else stays clear
  let head = 1e9, body = { d: 1e9 };
  const probe = (ex) => {
    const tl = L.R.buildTimeline(ex), n = [-bench.padDir[1], bench.padDir[0], 0], m = V.scale(n, -1);
    for (let i = 0; i <= 200; i++) {
      const Wt = L.R.evalPose(L.rig, tl.pose((i / 200) * ex.timeline.duration), ex.contacts);
      for (const s of L.rig.shapes) {
        const e = B.extreme(Wt, s.id, m), along = V.dot(V.sub(e, bench.hinge), bench.padDir);
        if (along < 0 || along > bench.prop.backLength) continue;
        const g = padGap(bench, e);
        if (/^(head|hair)$/.test(s.id)) head = Math.min(head, g); else if (g < body.d) body = { d: +g.toFixed(2), id: s.id };
      }
    }
  };
  const Wb = L.fk(poses.both, base.contacts), Wt = L.fk(poses.R_top, base.contacts);
  const trunkUp = (W) => Math.atan2(W.neck_c7.p[1] - W.pelvis.p[1], W.neck_c7.p[0] - W.pelvis.p[0]) * 180 / Math.PI;
  const armFromDown = (W) => V.angle(V.sub(W.elbow_r.p, W.shoulder_r.p), [0, -1, 0]);
  return B.finish(meta, base, poses, keyframes, {
    props: [bench.prop, ...F.DUMBBELLS], pad: bench, box: { center: bench.prop.center, size: bench.prop.size }, measure: 'trunkFlexion', measurePad: 2, probe,
    get fails() { return [[head > -1.5 && head < 1.5, `head not resting on the pad (${head.toFixed(2)})`], [body.d > 0, `body into the pad ${JSON.stringify(body)}`]]; },
    get info() { return { head: +head.toFixed(2), body }; },
    kin: (set) => {
      set('Trunk inclination', 'setup', `≈${Math.round(trunkUp(Wb))}° above horizontal, forehead on the pad`); set('Trunk inclination', 'peak', 'unchanged');
      set('Horizontal abduction', 'setup', `arms hanging (upper arm ≈${Math.round(armFromDown(Wb))}° from vertical)`); set('Horizontal abduction', 'peak', `working upper arm ≈${Math.round(armFromDown(Wt))}° from vertical, about level with the back`);
      set('Elbow flexion', 'setup', `≈${Math.round(S.elbowAng(Wb))}°`); set('Elbow flexion', 'peak', `≈${Math.round(S.elbowAng(Wt))}°`);
    },
  });
}
module.exports.build = build;
