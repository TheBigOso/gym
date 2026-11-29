// b8-56: shared meta spec and kinematics rows for the two standing door rows (door handles, door frame).
const H = require('./hips');
function spec(o) {
  return {
    id: o.id, name: o.name, url: o.url, aliases: o.aliases,
    bodyPart: 'Back (upper back, lats)', secondary: ['Upper arms (biceps)', 'Forearms (grip)', 'Core'], equipment: o.equipment,
    difficulty: 'Beginner', mechanics: 'Compound (closed-chain horizontal pull)', laterality: 'Bilateral, symmetric', camera: 'threeQuarter',
    cameraOver: { threeQuarter: { yaw: -50, pitch: 14, label: '3/4' }, side: { yaw: 0, pitch: 4, label: 'Side' } },
    muscles: { target: ['lats*', 'rhomboids_midtrap*'], synergist: ['post_deltoid*', 'biceps*', 'forearm_flexors*'], stabilizer: ['core', 'glute_max*', 'spinal_extensors*', 'calves*'] },
    notes: { lats: 'Pull the upper arms back to the sides.', rhomboids_midtrap: 'Squeeze the shoulder blades together at the top (Fenwick 2009 inverted row EMG).', post_deltoid: 'Draws the upper arms back.', biceps: 'Bend the elbows.', forearm_flexors: 'Hold the grip.', core: 'Keeps the body straight from heels to head.', glute_max: 'Keeps the hips from sagging.', spinal_extensors: 'Hold the trunk long.', calves: 'Steady the heels as the body turns about them.' },
    breathing: ['Breathe out as you pull in, breathe in as you lean back.', 'About 1.2 s in, short squeeze, 2 s back'],
    rx: ['3', '10-15', '1.2-0.5-2-0', '2-3 times a week', 'Walk the feet closer to the door (more lean), then slower lowering or one arm'],
    phases: [['setup', 'Lean back', 0, 0.8, 'natural', 0.35, o.setup],
      ['pull', 'Row in', 0.8, 2.0, 'exhale', 0.95, 'Drive the elbows back past the ribs and bring the chest toward the hands; body stays straight.'],
      ['top', 'Squeeze', 2.0, 2.5, 'hold', 1, 'Squeeze the shoulder blades together; shoulders down.'],
      ['lower', 'Lean back', 2.5, 4.5, 'inhale', 0.6, 'Straighten the arms slowly back to the long-arm lean.'],
      ['reset', 'Reset', 4.5, 5.0, 'natural', 0.35, 'Arms long, body straight; go again.']],
    mistakes: [['Hips sagging or piking', 'Keep one straight line from the heels to the head.'], ['Shrugging the shoulders', 'Pull the shoulder blades back and down.'], ['Pulling with the arms only', 'Start each rep by squeezing the shoulder blades, then bend the elbows.'], o.extraMistake],
    kin: [['Body angle', 'Steeper lean = harder; feet closer to the door (Fenwick 2009)', ['fenwick2009']], ['Elbow flexion', 'Arms long at the bottom, about 90 degrees or more at the top (clinical opinion)'], ['Grip', 'Neutral grip on fixed holds (clinical opinion)'], ['Tempo', 'Controlled, about 1 s in and 2 s back (clinical opinion)']],
    sources: ['fenwick2009'], measure: 'rootTravel', planted: ['leg_r', 'leg_l'],
    safety: { cautions: [o.caution], modify: ['Feet further from the door: a more upright, easier lean.'], regressions: ['Band row.', 'Wall-supported row with less lean.'], progressions: ['Inverted row under a table or bar.', 'One-arm door row.'] },
  };
}
function kin(ex, { alphaB, alphaT, Wb, Wt, timing, elbowDeg, grip, peakNote }) {
  const set = H.setKin(ex);
  set('Body angle', 'setup', `≈${Math.round(alphaB)}° above the floor (leaning back), heels down, straight from heels to head`); set('Body angle', 'peak', `≈${Math.round(alphaT)}° at the top (${peakNote})`);
  set('Elbow flexion', 'setup', `≈${elbowDeg(Wb)}° (arms long)`); set('Elbow flexion', 'peak', `≈${elbowDeg(Wt)}° at the top, elbows behind the trunk`);
  set('Grip', 'setup', grip); set('Grip', 'peak', 'Hands fixed on the holds; the body turns about the heels');
  set('Tempo', 'setup', `Lean ${timing.t0} s`); set('Tempo', 'peak', `${(timing.t1 - timing.t0).toFixed(1)} s in, ${(timing.t2 - timing.t1).toFixed(1)} s squeeze, ${(timing.t3 - timing.t2).toFixed(1)} s back`);
}
module.exports = { spec, kin };
