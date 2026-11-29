// b8-43: meta for the two head-supported alternating rear lateral raises (neutral grip / overhand grip).
const B = require('./b8-43');
function rearMeta({ id, name, url, grip, aliases }) {
  const neutral = grip === 'neutral';
  return B.meta({
    id, name, url, aliases,
    bodyPart: 'Shoulders (rear deltoid)', secondary: ['Upper back (rhomboids, middle trapezius)', 'Rotator cuff (infraspinatus)'], equipment: ['Dumbbell', 'Adjustable bench (head support)'],
    difficulty: 'Beginner', mechanics: 'Isolation (horizontal abduction)', plane: 'Transverse', laterality: 'Bilateral (alternating)', side: 'bilateral',
    muscles: { target: ['post_deltoid*'], synergist: ['rhomboids_midtrap*', 'infraspinatus*', 'lat_deltoid*'], stabilizer: ['spinal_extensors*', 'hamstrings*', 'glute_max*', 'core'] },
    notes: { 'post_deltoid*': `Main mover of the sweep out to the side${neutral ? '; a neutral grip gave similar or higher posterior deltoid activity than a pronated one (Schoenfeld 2013).' : '; with the overhand grip the arm is turned in, which favours the posterior deltoid less than a neutral grip (Schoenfeld 2013).'}`,
      'rhomboids_midtrap*': 'Pull the shoulder blade back at the top of the sweep.', 'infraspinatus*': 'Rotator cuff: active through horizontal abduction (Reinold 2007).', 'lat_deltoid*': 'Helps lift the arm out to the side.',
      'spinal_extensors*': 'Hold the flat-back hinge; the head support takes some load off the neck and back.', 'hamstrings*': 'Hold the hip hinge (isometric).', 'glute_max*': 'Hold the hip hinge (isometric).', core: 'Keeps the trunk from twisting toward the working arm.' },
    breathing: ['Breathe out as each arm sweeps up, breathe in as it lowers.', 'About 1.3 s up, short squeeze, about 1.7 s down per arm'],
    rx: ['3', '10-15 per arm', 'Controlled, about 1.5 s up, 2 s down', '1-2 times a week', 'Add reps, then weight'],
    phases: [['setup', 'Hinge, forehead on the pad', 0, 0.7, 'inhale', 0.25, `Stand facing a steep incline bench, hinge forward with a flat back and rest your forehead on the top of the pad. Dumbbells hang under the shoulders, ${neutral ? 'palms facing each other' : 'palms facing back (overhand)'}.`],
      ['raiseR', 'Right arm out', 0.7, 2.0, 'exhale', 1, 'Sweep the right arm out to the side, elbow soft, until it is level with the back.'],
      ['holdR', 'Squeeze', 2.0, 2.4, 'hold', 0.9, 'Squeeze the back of the shoulder; forehead stays on the pad.'],
      ['lowerR', 'Lower', 2.4, 4.1, 'inhale', 0.45, 'Lower slowly back under the shoulder.'],
      ['raiseL', 'Left arm out', 4.1, 5.4, 'exhale', 1, 'Now the left arm out to the side.'],
      ['holdL', 'Squeeze', 5.4, 5.8, 'hold', 0.9, 'Squeeze; trunk square.'],
      ['lowerL', 'Lower', 5.8, 7.5, 'inhale', 0.45, 'Lower slowly.'],
      ['reset', 'Reset', 7.5, 8.1, 'hold', 0.25, 'Brief pause and repeat.']],
    mistakes: [['Pushing the head into the pad', 'Let the forehead rest lightly; keep the neck long.'], ['Swinging the dumbbell up', 'Lighten the load and lift slowly with a soft, fixed elbow.'], ['Shrugging toward the ears', 'Keep the shoulder down and lead with the elbow.']],
    kin: [['Trunk inclination', 'Flat back, close to horizontal (clinical opinion)'], ['Horizontal abduction', 'Arm from hanging to about level with the back (Schoenfeld 2013)', ['schoenfeld2013']], ['Elbow flexion', 'Soft and fixed (clinical opinion)']],
    sources: ['schoenfeld2013', 'reinold2007'],
    safety: { cautions: ['Low back discomfort in the hinge: use the chest-supported version on an incline bench.'], modify: ['Chest-supported rear raise lying on an incline bench.'], regressions: ['Band pull-apart.', 'Both arms together with lighter dumbbells.'], progressions: ['Pause 2 s at the top.', 'Slower lowering.'] },
    camera: 'threeQuarter', cameraOver: { threeQuarter: { yaw: -35, pitch: 22, label: '3/4' } }, planted: ['leg_r', 'leg_l'],
    guides: [{ id: 'dbPath', kind: 'path', joint: 'wrist_r', from: 0.7, to: 2.0, label: 'Out to the side' }],
  });
}
module.exports = { rearMeta };
