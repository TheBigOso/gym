// Batch 7, package b7-22: shared meta pieces for the parallel-bar dip authors (built by g3-benches.dips).
const F = require('./b7-22');
const DIP = {
  muscles: { target: F.both('triceps'), synergist: F.both('pec', 'ant_deltoid'), stabilizer: [...F.both('lats', 'rhomboids_midtrap', 'forearm_flexors', 'serratus'), 'core'], lengthened: [] },
  notes: F.notes2({ triceps: 'Straightens the elbows; the prime mover of the dip (McKenzie 2022).', pec: 'Lower fibres press the body up (McKenzie 2022).', ant_deltoid: 'Flexes the shoulder out of the bottom (McKenzie 2022).', lats: 'Hold the shoulders down (clinical opinion).', rhomboids_midtrap: 'Keep the shoulder blades set (clinical opinion).', forearm_flexors: 'Grip the bars (clinical opinion).', serratus: 'Steadies the shoulder blades (clinical opinion).', core: 'Keeps the body still (clinical opinion).' }),
  act: F.act2({ triceps: [0.15, 0.85], pec: [0.1, 0.6], ant_deltoid: [0.1, 0.55], lats: [0.15, 0.3], rhomboids_midtrap: [0.1, 0.25], forearm_flexors: [0.3, 0.45], serratus: [0.15, 0.3], core: [0.15, 0.3] }),
  breathing: { pattern: 'Breathe in on the way down, breathe out as you press up.', cadence: 'About 2 s down, 1 s up' },
  phases: (lowerCue, bottomCue, pressCue, setupCue) => [
    { id: 'setup', label: 'Support', end: 0.6, cue: setupCue, w: 0.2 },
    { id: 'lower', label: 'Lower', end: 2.6, breath: 'inhale', cue: lowerCue, w: 0.7 },
    { id: 'bottom', label: 'Bottom', end: 2.9, breath: 'hold', cue: bottomCue, w: 1 },
    { id: 'press', label: 'Press', end: 4.2, breath: 'exhale', cue: pressCue, w: 1 },
    { id: 'reset', label: 'Lockout', end: 5.0, cue: 'Arms straight, shoulders down, ready for the next rep.', w: 0.2 },
  ],
  kin: (leanNorm, depthNorm) => [['Elbow flexion', depthNorm, ['mckenzie2022']], ['Trunk lean', leanNorm, []], ['Upper arm angle to the floor', 'Upper arms about parallel to the floor at the bottom in a standard dip (clinical opinion)', []], ['Body travel', 'Body lowers 20-35 cm (clinical opinion)', []]],
};
module.exports = { DIP };
