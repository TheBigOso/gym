// shrimpRun(meta, O): the shrimp squat of author-shrimp-squat.js (b7-32 singleBack on the single-leg family) with a
// deficit box under the stance foot (O.box, cm) or a pad the back knee lowers onto (O.pad); O.kb stance-knee bottom.
const L = require('../lib');
const { r1 } = L;
const H = require('./hips');
const M = require('./b7-32');
const { makeSingle, com, dorsiOf } = require('./single');
function shrimpRun(meta, O) {
const F = makeSingle({ toe: 6, half: 9 });
const KB = O.kb;
const opts = {
  knee: (g) => 5 + (KB - 5) * g, th: (g) => r1(-12 + 8 * g), kn: (g) => r1(128 + 6 * g), pf: () => 55,
  pitch: (g) => -6 - (O.pb ?? 58) * g, rootX: (g) => -22 * g, spine: (g) => ({ l5: r1(-2 * g), t12: r1(-2 * g), t6: r1(2 * g) }), arms: F.armsForward,
};
const at = (g) => F.pose(M.singleBack(F, opts, g));
const poses = { stand: at(0), r85: at(0.15), d25: at(0.3), d50: at(0.55), d75: at(0.8), bottom: at(1), settle: at(0.985) };
poses.r50 = poses.d50;
const keyframes = [{ t: 0, pose: 'stand' }, { t: 0.8, pose: 'stand' }, { t: 1.35, pose: 'd25' }, { t: 1.85, pose: 'd50' }, { t: 2.35, pose: 'd75' }, { t: 2.8, pose: 'bottom' },
  { t: 2.95, pose: 'settle' }, { t: 3.1, pose: 'bottom' }, { t: 3.75, pose: 'r50' }, { t: 4.25, pose: 'r85' }, { t: 4.5, pose: 'stand' }, { t: 5.6, pose: 'stand' }];
// deficit: the whole body and every IK target rise by the box height (the right foot stands on the box)
if (O.box) for (const p of new Set(Object.values(poses))) { p.root.pos[1] = r1(p.root.pos[1] + O.box); for (const k in p.ik) if (p.ik[k] && p.ik[k].target) p.ik[k].target = [p.ik[k].target[0], r1(p.ik[k].target[1] + O.box), p.ik[k].target[2]]; }
const ex = M.module_(meta, F.contacts, poses, keyframes);
const W0 = F.fk(poses.stand), WB = F.fk(poses.bottom);
const kneeLow = (W) => Math.min(H.bottomOf(W, 'thigh_l'), H.bottomOf(W, 'shank_l'), H.bottomOf(W, 'quad_l'));
let box = null, pad = null;
if (O.box) { const a = W0.ankle_r.p, t = W0.toe_r.p; box = { id: 'box', kind: 'box', center: [r1((a[0] + t[0]) / 2 - 1), 0, r1(a[2] + 1)], size: [36, O.box, 22] }; ex.props = [box]; }
if (O.pad) { const k = WB.knee_l.p; pad = { id: 'pad', kind: 'box', center: [r1(k[0] - 2), 0, r1(k[2])], size: [30, r1(kneeLow(WB) - 0.2), 26] }; ex.props = [pad]; }
const rep = F.report(ex), Wt = F.fk(poses.stand), Wb = F.fk(poses.bottom);
// props vs the body over the loop (the stance foot rests on the box; the knee touches the pad at the bottom only)
const EQ = require('./equip'), T3 = require('./b3-triceps');
let boxHit = { d: 1e9 }, padHit = { d: 1e9 }, kneeMin = 1e9;
{ const tl = L.R.buildTimeline(ex); for (let i = 0; i <= 300; i++) { const t = (i / 300) * ex.timeline.duration, W = L.R.evalPose(L.rig, tl.pose(t), ex.contacts); kneeMin = Math.min(kneeMin, kneeLow(W));
  if (box) { const ob = T3.bodyOverBox(W, box, /^(foot_r|toe_r|calf_r|shank_r)$/); if (ob.d < boxHit.d) boxHit = { d: r1(ob.d), id: ob.id, t: r1(t) }; }
  if (pad) { const ob = T3.bodyOverBox(W, pad, /^(hand_[rl]|thumb_[rl])$/); if (ob.d < padHit.d) padHit = { d: r1(ob.d), id: ob.id, t: r1(t) }; } } }
const kPk = Math.max(rep.kneeR ? rep.kneeR[1] : 0, F.kneeOf(Wb, 'l'));
ex.checks = Object.assign({}, ex.checks, { measure: { name: 'kneeFlexion', min: Math.floor(kPk - 10), max: Math.ceil(kPk + 8) } });
const set = M.setKin(ex);
set('Stance knee', 'setup', `≈${Math.round(F.kneeOf(Wt, 'r'))}°`); set('Stance knee', 'peak', `≈${Math.round(F.kneeOf(Wb, 'r'))}°, back knee ${O.box ? `${r1(kneeMin)} cm above the floor, ${r1(O.box - kneeMin)} cm below the box top` : `resting on the ${r1(pad.size[1])} cm pad`}`);
set('Trunk inclination', 'setup', `≈${Math.round(F.trunkLean(Wt))}°`); set('Trunk inclination', 'peak', `≈${Math.round(F.trunkLean(Wb))}° forward`);
set('Free leg', 'setup', `Knee ≈${Math.round(F.kneeOf(Wt, 'l'))}°, heel up behind`); set('Free leg', 'peak', `Knee ≈${Math.round(F.kneeOf(Wb, 'l'))}°`);
set('Tempo', 'setup', 'Balance 0.8 s'); set('Tempo', 'peak', '2.0 s down, 0.3 s pause, 1.4 s up, 1.1 s reset');
console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify(rep)} dorsiB ${r1(dorsiOf(Wb, 'r'))} kneeMin ${r1(kneeMin)} box ${JSON.stringify(boxHit)} pad ${JSON.stringify(padHit)}`);
if (O.box && (boxHit.d < -0.5 || kneeMin < 1)) { console.error(`FAIL ${meta.exercise.id}: body into the box or knee on the floor`); process.exitCode = 1; }
if (O.pad && padHit.d < -0.8) { console.error(`FAIL ${meta.exercise.id}: knee sinks into the pad`); process.exitCode = 1; }
if (rep.slide > 0.05) { console.error('FAIL: planted foot slides'); process.exitCode = 1; }
  return ex;
}
module.exports = { shrimpRun };
