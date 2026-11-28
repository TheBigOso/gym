// b7-19: shared builder for the no-equipment seated chair presses (incline / decline): both fists travel on a straight
// line from beside the chest to arms' length along a direction `ang` degrees above (+) or below (-) horizontal, palms
// facing the push direction, elbows starting down and back at about 45 degrees. Each key is an arm solve (b7-19.js
// solveSpec, gear-bars.js armTo) mirrored to the left; the hands converge a little toward shoulder width.
const L = require('../lib');
const { V, r1 } = L;
const Y = require('./b7-19');

function press(meta, { ang, N = 5, reachFlex = 12, inset = 4 }) {
  const base = Y.chairBase();
  const a = ang * Math.PI / 180, dir = [Math.cos(a), Math.sin(a), 0];
  const R0 = Y.gripReach(base.pose, reachFlex, base.contacts);
  const G0 = [16, -19, 2], G1 = V.add(V.scale(dir, R0), [0, 0, -inset]), E0 = [-8, -15, 17];
  const arms = {}, err = [];
  let g = [-20, 50, 40, 125, 90, 0, 0];
  for (let i = 0; i <= N; i++) {
    const f = i / N, gr = V.add(G0, V.scale(V.sub(G1, G0), f));
    const palm = V.norm(V.add(V.scale([1, 0, 0], 1 - f), V.scale(dir, f)));
    const r = Y.solveSpec(base.pose, { gripRel: gr, palm, thumb: [0, 0, -1], elbowRel: f < 0.99 ? V.add(E0, V.scale(V.sub(V.scale(dir, 22), E0), f * f)) : null, wElbow: 0.4 * (1 - f) + 0.05, sc: { protract: r1(-4 + 14 * f), elevate: r1(ang > 0 ? 6 * f : 0) }, guess: g });
    g = r.guess; err.push(r.err); arms[`k${i}`] = Y.unwrapSpec(r.spec, i ? arms[`k${i - 1}`] : null);
  }
  arms.top2 = { ...arms[`k${N}`], sc: { ...arms[`k${N}`].sc, protract: arms[`k${N}`].sc.protract + 1 } };
  const inv = (y) => { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (m * m * (3 - 2 * m) < y) lo = m; else hi = m; } return (lo + hi) / 2; };
  const ph = Y.phaseT(meta), t0 = ph.press.start, t1 = ph.press.end, t2 = ph.hold.end, t3 = ph.lower.end, D = meta.timeline.duration;
  const seq = [[0, 'k0'], [t0, 'k0']];
  for (let i = 1; i <= N; i++) seq.push([t0 + (t1 - t0) * inv(i / N), `k${i}`]);
  seq.push([t2, 'top2']);
  for (let i = N - 1; i >= 0; i--) seq.push([t2 + (t3 - t2) * inv(1 - i / N), `k${i}`]);
  seq.push([D, 'k0']);
  const out = Y.seatedArms(meta, {
    arms, seq,
    kin: (set, W) => {
      const Wa = W('k0'), Wb = W(`k${N}`);
      set('Press angle', 'setup', 'Fists beside the chest'); set('Press angle', 'peak', `Arms ${Math.abs(ang)}° ${ang > 0 ? 'above' : 'below'} horizontal at full reach`);
      set('Elbow', 'setup', `${Y.deg(Y.elbowAng(Wa))}, elbows down and back`); set('Elbow', 'peak', Y.deg(Y.elbowAng(Wb)));
      set('Hand path', 'setup', `Fists ${r1(Wa.wrist_r.p[1] - Wa.shoulder_r.p[1])} cm from shoulder height`); set('Hand path', 'peak', `Straight line out to ${r1(R0)} cm from the shoulder, ${r1(2 * Wb.wrist_r.p[2])} cm apart`);
      set('Tempo', 'setup', `${t0} s`); set('Tempo', 'peak', `${r1(t1 - t0)} s press, ${r1(t2 - t1)} s hold, ${r1(t3 - t2)} s back`);
    },
  });
  console.log('  grip err', Math.max(...err).toFixed(2));
  if (Math.max(...err) > 1) { console.error(`FAIL ${meta.exercise.id}: fists off the press line`); process.exitCode = 1; }
  return out;
}
module.exports = { press };
