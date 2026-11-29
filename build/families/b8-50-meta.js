// Package b8-50: shared meta pieces for the exercise ball back extension variants (build/families/b8-50.js backExtension).
const F = require('./b8-50');
const { G } = F;
function backExtMeta({ id, name, url, refTitle, aliases, knees, arms, twist = 0, extraCue = '' }) {
  const kneel = knees === 'down', head = arms === 'head';
  const setupCue = `${kneel ? 'Kneel behind the ball, toes tucked, hips and belly on the ball' : 'Hips on the ball, legs long, balls of the feet on the floor'}, ${head ? 'fingertips behind the head, elbows wide' : 'arms reaching forward in line with the trunk'}, back rounded over the ball.`;
  const phases = twist ? [
    { id: 'setup', label: 'Draped over the ball', end: 0.5, cue: setupCue, w: 0.15 },
    { id: 'upR', label: 'Lift and turn right', end: 1.9, breath: 'exhale', cue: 'Breathe out, lift the chest off the ball and turn it to the right as you rise.', w: 1 },
    { id: 'holdR', label: 'Hold', end: 2.3, cue: 'Squeeze the back; hips stay on the ball.', w: 1 },
    { id: 'downR', label: 'Lower', end: 3.7, breath: 'inhale', cue: 'Breathe in, turn back to the middle and lower over the ball.', w: 0.15 },
    { id: 'upL', label: 'Lift and turn left', end: 5.4, breath: 'exhale', cue: 'Breathe out, lift and turn to the left.', w: 1 },
    { id: 'holdL', label: 'Hold', end: 5.8, cue: 'Squeeze; elbows wide.', w: 1 },
    { id: 'downL', label: 'Lower', end: 7.5, breath: 'inhale', cue: 'Breathe in and lower to the middle; repeat.', w: 0.15 },
  ] : [
    { id: 'setup', label: 'Draped over the ball', end: 0.6, cue: setupCue, w: 0.15 },
    { id: 'up', label: 'Extend', end: 2.0, breath: 'exhale', cue: `Breathe out and lift the chest off the ball until the trunk lines up with the ${kneel ? 'thighs' : 'legs'}.${extraCue}`, w: 1 },
    { id: 'hold', label: 'Hold', end: 2.6, cue: 'Squeeze the back and glutes; neck long, eyes down.', w: 1 },
    { id: 'down', label: 'Lower', end: 4.4, breath: 'inhale', cue: 'Breathe in and round back down over the ball.', w: 0.15 },
    { id: 'reset', label: 'Relax', end: 5.0, cue: 'Relax over the ball; repeat.', w: 0.15 },
  ];
  const act = { spinal_extensors_r: [0.12, 0.7], spinal_extensors_l: [0.12, 0.7], glute_max_r: [0.1, 0.45], glute_max_l: [0.1, 0.45], hamstrings_r: [0.08, kneel ? 0.25 : 0.4], hamstrings_l: [0.08, kneel ? 0.25 : 0.4], rhomboids_midtrap_r: [0.05, head ? 0.3 : 0.4], rhomboids_midtrap_l: [0.05, head ? 0.3 : 0.4] };
  if (!head) Object.assign(act, { post_deltoid_r: [0.05, 0.35], post_deltoid_l: [0.05, 0.35] });
  if (twist) Object.assign(act, { obliques_r: [0.08, 0.45], obliques_l: [0.08, 0.45] });
  return F.meta({
    id, name, url, refTitle, aliases, bodyPart: 'Back (spinal erectors)', secondary: ['Glutes', 'Hamstrings', ...(twist ? ['Obliques'] : [])], equipment: ['Stability ball'],
    mechanics: 'Isolation (trunk extension)', plane: twist ? 'Multiplanar' : 'Sagittal', side: 'bilateral', cam: 'side', difficulty: kneel && !twist ? 'Beginner' : 'Intermediate',
    muscles: { target: G.both('spinal_extensors'), synergist: [...G.both('glute_max'), ...G.both('hamstrings'), ...(twist ? G.both('obliques') : [])], stabilizer: [...G.both('rhomboids_midtrap'), ...(head ? [] : G.both('post_deltoid')), 'core'], lengthened: [] },
    notes: { spinal_extensors_r: 'Extend the spine from rounded over the ball to neutral (Escamilla 2016).', spinal_extensors_l: 'Extend the spine from rounded over the ball to neutral (Escamilla 2016).', glute_max_r: 'Extends the hip as the trunk lines up (clinical opinion).', glute_max_l: 'Extends the hip as the trunk lines up (clinical opinion).', ...(twist ? { obliques_r: 'Turn the trunk at the top (clinical opinion).', obliques_l: 'Turn the trunk at the top (clinical opinion).' } : {}) },
    breathing: { pattern: 'Exhale as you lift, inhale as you lower.', cadence: twist ? 'About 1.4 s up and turn, short hold, 1.4 s down' : 'About 1.4 s up, short hold, 1.8 s down' },
    rx: { reps: twist ? '6-10 each side' : '10-15', tempo: '1.5-0.5-2-0' },
    phases,
    mistakes: [['Hyperextending at the top', 'Stop when the trunk lines up with the ' + (kneel ? 'thighs' : 'legs') + '.'], ['Throwing the head back', 'Neck long, eyes on the floor.'], [head ? 'Pulling on the head' : 'Arms dropping', head ? 'Fingertips only; elbows wide.' : 'Keep the arms beside the ears.'], ['Ball rolling', kneel ? 'Knees and toes stay planted.' : 'Feet wide and planted.']],
    kin: [['Trunk', 'From rounded over the ball to in line with the ' + (kneel ? 'thighs' : 'legs') + ' (standard coaching)', []], ['Spine', 'Prone Swiss ball exercises load the trunk extensors (Escamilla 2016)', ['escamilla2016']], ['Base', kneel ? 'Kneeling behind the ball, toes tucked (standard setup)' : 'Legs long on the balls of the feet (standard setup)', []], ['Arms', head ? 'Fingertips behind the head (adds lever)' : 'Reaching forward in line with the trunk (longest lever)', []], ['Tempo', 'Controlled, no swing (clinical opinion)', []]],
    safety: { cautions: ['Use a ball rated for exercise, inflated firm, on a non-slip floor.', 'Stop if the low back pinches at the top.'], modify: ['Smaller range.'], regressions: ['Superman on the floor.'], progressions: [kneel ? 'Exercise ball back extension with knees off ground.' : 'Hold a light plate.'] },
    act, props: [], checks: { plantedContacts: ['leg_r', 'leg_l'] },
  });
}
module.exports = { backExtMeta };
