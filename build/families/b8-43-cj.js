// b8-43: dumbbell clean and jerk authors: meta (phases from the key times of b8-43-power.cj) and the module.
const L = require('../lib');
const { r1 } = L;
const B = require('./b8-43');
const C = require('./b8-43-power');

function build({ id, name, url, aliases, start, deep = false, jerk, single = false, strongman = false }) {
  const r = C.cj({ start, deep, jerk, single });
  const hand = single ? 'the dumbbell' : 'the dumbbells', sh = single ? 'the right shoulder' : 'the shoulders';
  const ph = Object.fromEntries(r.phases.map((p) => [p[0], p]));
  const catchTxt = deep ? 'catch them low and ride the catch down into a half squat (knees about 70 degrees), then stand' : 'catch it in a quarter squat, then stand';
  const startTxt = start === 'floor' ? `${single ? 'Dumbbell' : 'Dumbbells'} on the floor beside the feet; squat-hinge down with a flat back and grip ${single ? 'it with the right hand' : 'them'}.`
    : `Stand tall with ${single ? 'one dumbbell in the right hand' : 'a dumbbell in each hand'} at the side, then hinge to the hang (just above the knees), flat back.`;
  const jerkTxt = jerk === 'push' ? `Dip the knees, drive up hard onto the balls of the feet and punch ${hand} overhead as you re-bend the knees under straight arms; stand tall.`
    : `Dip, drive up hard and split the feet (right forward, left back on the ball) as you punch ${hand} overhead; recover front foot then back foot.`;
  const muscles = single
    ? { target: ['glute_max*', 'quads*', 'ant_deltoid_r', 'triceps_r'], synergist: ['hamstrings*', 'upper_traps_r', 'lat_deltoid_r', 'calves*'], stabilizer: ['core', 'obliques*', 'spinal_extensors*', 'serratus_r'] }
    : { target: ['glute_max*', 'quads*', 'ant_deltoid*', 'triceps*'], synergist: ['hamstrings*', 'upper_traps*', 'lat_deltoid*', 'calves*'], stabilizer: ['core', 'spinal_extensors*', 'serratus*'] };
  const n = (s) => (single ? s.replace('*', '_r') : s);
  const notes = { 'glute_max*': 'Explosive hip extension in the pull and the jerk drive (Suchomel 2014: power clean variations train triple extension).', 'quads*': 'Extend the knees in the pull, stand up from the catch and drive the jerk.',
    [n('ant_deltoid*')]: 'Drive the dumbbells overhead in the jerk.', [n('triceps*')]: 'Lock the elbows out overhead.', 'hamstrings*': 'Load in the hang or first pull.', [n('upper_traps*')]: 'Shrug in the second pull.',
    [n('lat_deltoid*')]: 'Pull the elbows high and out.', 'calves*': 'Rise onto the balls of the feet in the pull and the drive.', core: 'Braces the trunk under the load overhead.', 'spinal_extensors*': 'Flat back in the hang or first pull.', [n('serratus*')]: 'Upward rotation of the shoulder blade overhead.' };
  if (single) notes['obliques*'] = 'Resist the side bend of a single, off-centre load.';
  const meta = B.meta({
    id, name, url, aliases,
    bodyPart: 'Weightlifting', secondary: ['Hips (glutes)', 'Thighs (quadriceps)', 'Shoulders (deltoids)', 'Upper arms (triceps)'], equipment: [single ? 'Dumbbell (one)' : 'Dumbbell'],
    difficulty: 'Advanced', mechanics: 'Compound (power)', plane: 'Sagittal', laterality: single ? 'Unilateral (switch sides)' : 'Bilateral, symmetric', side: single ? 'right' : 'bilateral',
    muscles, notes,
    breathing: ['Breathe in and brace before the pull, breathe out after the catch; breathe in and brace again before the dip, out at the lockout.', 'Explosive pull and drive, about 1 s catch, controlled lowering'],
    rx: ['3-5', `2-5${single ? ' each arm' : ''}`, 'Explosive, reset every rep', '1-2 times a week', strongman ? 'Heavier dumbbell; strongman events use a thick-handled dumbbell' : 'Heavier dumbbells once the catch and lockout are sharp'],
    phases: [['setup', ph.setup[1], ph.setup[2], ph.setup[3], 'inhale', 0.35, startTxt],
      ['clean', ph.clean[1], ph.clean[2], ph.clean[3], 'exhale', 0.9, `Drive through the floor, extend hips, knees and ankles, pull the elbow${single ? '' : 's'} high and turn under: ${catchTxt} with ${hand} on ${sh}.`],
      ['jerk', ph.jerk[1], ph.jerk[2], ph.jerk[3], 'exhale', 1, jerkTxt],
      ['lower', ph.lower[1], ph.lower[2], ph.lower[3], 'inhale', 0.2, `Lower ${hand} to ${sh}, then to the side${start === 'floor' ? ' and back to the floor with a flat back' : ''}.`]],
    mistakes: [['Pulling with the arms early', 'Let the legs and hips drive; the arms only guide the dumbbell up.'], ['Pressing the jerk out slowly', 'Dip and drive, then punch under the dumbbell and lock out fast.'],
      [jerk === 'push' ? 'Catching the jerk on straight legs' : 'Short split with the front knee past the toes', jerk === 'push' ? 'Re-bend the knees as the arms lock out.' : 'Step the front foot out a full shin length; back knee soft.'], ['Dipping with the chest forward', 'Keep the trunk upright in the dip.']],
    kin: [['Catch', deep ? 'Low catch ridden down to a half squat with the dumbbells on the shoulders (standard coaching)' : 'Quarter-squat catch with the dumbbells on the shoulders (standard coaching)'],
      ['Jerk', jerk === 'push' ? 'Short dip, drive, re-bend to catch with straight arms (standard coaching)' : 'Short dip, drive, split catch with straight arms (standard coaching)'], ['Lockout', 'Straight arms, dumbbells over the shoulders (standard coaching)']],
    sources: ['nsca_clean', 'suchomel2014', ...(jerk === 'split' ? ['liu2024'] : [])],
    safety: { cautions: ['Learn the clean and the jerk separately with light dumbbells first.', 'Miss a jerk forward or let the dumbbell drop to the side, never behind the head.', 'Shoulder or wrist pain overhead: stop at the clean.'],
      modify: [single ? 'Clean only, or push press instead of jerk.' : 'Clean only, or push press instead of jerk.'], regressions: [start === 'floor' ? 'Dumbbell hang power clean.' : 'Dumbbell hang power clean only.', 'Dumbbell push press.'], progressions: ['Heavier dumbbells.', jerk === 'push' ? 'Split jerk.' : 'Heavier dumbbell, faster recovery.'] },
    camera: 'threeQuarter', planted: jerk === 'split' ? ['leg_r', 'leg_l', 'ball_l'] : ['leg_r', 'leg_l'],
    guides: [{ id: 'dbPath', kind: 'path', joint: 'wrist_r', from: ph.clean[2], to: ph.jerk[3], label: 'Clean and jerk path' }],
  });
  const ex = C.H.module_(meta, r.F.contacts, r.poses, r.keyframes);
  ex.props = single ? [C.P.B.heldProp('r')] : [C.P.B.heldProp('r'), C.P.B.heldProp('l')];
  const c = C.check(ex, r.F, single);
  const km = C.kneeMax(r.poses, r.F.contacts);
  ex.checks.measure = { name: 'kneeFlexion', min: Math.floor(km - 3), max: Math.ceil(km + 3) };
  const W = (k) => L.fk(r.poses[k], r.F.contacts), set = C.H.setKin(ex);
  const Wc = W('absorb'), Wt = W('top');
  set('Catch', 'setup', `Knees ≈${Math.round(C.P.kneeOf(Wc, 'r'))}°, trunk ≈${Math.round(C.P.trunkLean(Wc))}° forward`); set('Catch', 'peak', `${single ? 'Dumbbell on the right shoulder' : 'Dumbbells on the shoulders'}, elbows ≈${Math.round(C.P.B.elbowOf(Wc, 'r'))}°`);
  const Wj = W(jerk === 'push' ? 'jsettle' : 'settle');
  set('Jerk', 'setup', `Dip ≈${Math.round(C.P.kneeOf(W('dip'), 'r'))}° knee bend, trunk upright`); set('Jerk', 'peak', jerk === 'push' ? `Re-bend ≈${Math.round(C.P.kneeOf(Wj, 'r'))}° under straight arms` : `Front knee ≈${Math.round(C.P.kneeOf(Wj, 'r'))}°, back knee ≈${Math.round(C.P.kneeOf(Wj, 'l'))}°`);
  set('Lockout', 'setup', `Elbows ≈${Math.round(C.P.B.elbowOf(W('rack'), 'r'))}° in the rack`); set('Lockout', 'peak', `Elbows ≈${Math.round(C.P.B.elbowOf(Wt, 'r'))}° overhead`);
  console.log(`${name}: wrote ${L.write(ex)}\n  ${JSON.stringify({ rep: c.rep, legs: c.lr, jump: c.jump, measure: ex.checks.measure })}`);
  if (c.bad.length) { console.error(`FAIL ${id}: ${c.bad.join('; ')}`); process.exitCode = 1; }
  void r1;
  return ex;
}
module.exports = { build };
