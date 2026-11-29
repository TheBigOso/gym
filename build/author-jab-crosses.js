// Jab Crosses (GymVisual #9099; page not readable here, movement from the name and standard coaching): shadow boxing
// one-two. Standing, feet planted about hip width, knees soft, fists up at the chin in a guard, elbows in. Jab: the left
// fist punches straight forward at shoulder height (palm turning down), the left shoulder coming forward with a small
// trunk turn, and snaps back to the guard; cross: the right fist punches straight forward with the trunk turning the
// other way, and returns. Two one-twos per loop. Arms solved per key with b7-31 armKey (right-arm solver; the left arm
// is the mirrored right-arm solution), trunk turn on the thoracic spine channels; feet planted (b3-shoulders standing).
const L = require('./lib');
const { clone } = L;
const B = require('./families/b7-31');
const F = require('./families/b7-22');

const ID = 'jab-crosses';
const meta = F.meta({
  id: ID, name: 'Jab Crosses', url: 'https://gymvisual.com/videos/9099-jab-crosses.html',
  aliases: ['Jab-cross', 'One-two punches', 'Shadow boxing jab and cross'], bodyPart: 'Chest and shoulders', secondary: ['Shoulders (front deltoids, serratus)', 'Triceps', 'Core (obliques)'],
  equipment: ['Body weight'], difficulty: 'Beginner', mechanics: 'Compound (shoulder flexion, elbow extension, trunk rotation)', plane: 'Transverse', side: 'bilateral', cam: 'threeQuarter',
  muscles: { target: F.both('ant_deltoid', 'pec', 'serratus'), synergist: [...F.both('triceps', 'obliques'), 'core'], stabilizer: F.both('rhomboids_midtrap', 'glute_med', 'quads'), lengthened: [] },
  notes: Object.assign(F.notes2({ ant_deltoid: 'Drives the fist forward (clinical opinion).', pec: 'Helps throw the punch across the front (clinical opinion).', serratus: 'Reaches the shoulder blade forward at full extension (clinical opinion).', triceps: 'Straightens the elbow (clinical opinion).', obliques: 'Turn the trunk into each punch (clinical opinion).', rhomboids_midtrap: 'Snap the arm back to the guard (clinical opinion).', glute_med: 'Steady the hips over the feet (clinical opinion).', quads: 'Hold the soft knees (clinical opinion).' }), { core: 'Transfers the turn from the hips to the arm (clinical opinion).' }),
  breathing: { pattern: 'Short sharp breath out on each punch.', cadence: 'About 0.35 s out and 0.35 s back per punch' },
  rx: { sets: '3-5', reps: '30-60 s rounds', tempo: 'Fast and snappy', rest: '30-60 s', load: 'Bodyweight', progression: 'Faster rounds, then light gloves or small dumbbells' },
  phases: [
    { id: 'guard', label: 'Guard', end: 0.6, cue: 'Feet hip width, knees soft, fists up at the chin, elbows in.', w: 0.2 },
    { id: 'jab', label: 'Jab', end: 1.25, breath: 'exhale', cue: 'Punch the left fist straight forward, then snap it back to the chin.', w: 1 },
    { id: 'cross', label: 'Cross', end: 2.0, breath: 'exhale', cue: 'Turn the trunk and punch the right fist straight forward, then back.', w: 1 },
    { id: 'jab2', label: 'Jab', end: 2.65, breath: 'exhale', cue: 'Jab again.', w: 1 },
    { id: 'cross2', label: 'Cross', end: 3.4, breath: 'exhale', cue: 'Cross again.', w: 1 },
    { id: 'reset', label: 'Guard', end: 3.8, cue: 'Hands back up at the chin.', w: 0.2 },
  ],
  mistakes: [['Dropping the other hand', 'Keep the non-punching fist at the chin.'], ['Locking the elbow hard', 'Extend fully but stop short of snapping the elbow straight.'], ['Arms only', 'Turn the trunk into each punch.'], ['Leaning forward', 'Stay tall over the feet.']],
  kin: [['Shoulder elevation', 'Fist at shoulder height at full extension (clinical opinion)', []], ['Elbow flexion', 'Fully bent at the guard, nearly straight on the punch (clinical opinion)', []], ['Trunk rotation', 'Small turn toward the punching side (clinical opinion)', []], ['Tempo', 'Fast out, fast back (clinical opinion)', []]],
  safety: Object.assign({ cautions: ['Elbow pain: do not snap the elbow straight; punch to about 95 percent (clinical opinion).', 'Shoulder pain: slower punches.'] }, { modify: ['Slower punches.'], regressions: ['Alternating straight-arm front raises.'], progressions: ['Hooks and uppercuts added.', 'Light dumbbells.'] }),
  act: F.act2({ ant_deltoid: [0.1, 0.45], pec: [0.05, 0.3], serratus: [0.05, 0.35], triceps: [0.05, 0.35], obliques: [0.1, 0.35], core: [0.1, 0.3], rhomboids_midtrap: [0.1, 0.25], glute_med: [0.1, 0.15], quads: [0.1, 0.15] }),
  cite: [],
  guides: [],
  checks: { plantedContacts: ['leg_r', 'leg_l'] },
});
const base = B.F.standing({ stance: 11, knee: 8 });
const keys = [
  { name: 'guard', ua: [0.45, -1, 0.32], fa: [0.25, 1, -0.4], palm: [0, 0, -1], sc: { protract: 2, elevate: 4 } },
  { name: 'half', ua: [0.95, -0.35, 0.2], fa: [0.85, 0.35, -0.2], palm: [0.3, -0.5, -1], sc: { protract: 8, elevate: 4 } },
  { name: 'punch', dir: [1, 0.06, -0.1], flex: 6, palm: [0, -1, 0], sc: { protract: 14, elevate: 6 } },
];
const { poses: K, err } = B.chain(base.pose, base.contacts, keys, { mirror: false, guess: { plane: 60, elev: 25, axial: 0, flex: 140, pron: 90 } });
const armOf = (p, s) => { const o = {}; for (const j of ['shoulder', 'elbow', 'wrist', 'sc']) o[j] = clone(p.ch[`${j}_r`]); return o; };
// compose: right arm from key a, left arm from (mirrored) key b, trunk turn rot (deg, + turns the left shoulder forward)
const TURN = +(process.env.TURN || 14);
function compose(a, b, rot) {
  const p = clone(K.guard), A = armOf(K[a], 'r'), Bm = armOf(K[b], 'r');
  for (const j in A) p.ch[`${j}_r`] = A[j];
  for (const j in Bm) p.ch[`${j}_l`] = clone(Bm[j]);
  p.ch.spine_t12 = Object.assign({ flex: 0, latFlex: 0 }, p.ch.spine_t12 || {}, { rot: +(rot * 0.5).toFixed(1) });
  p.ch.spine_t6 = Object.assign({ flex: 0, latFlex: 0 }, p.ch.spine_t6 || {}, { rot: +(rot * 0.5).toFixed(1) });
  p.ch.neck_c7 = Object.assign({ flex: 0 }, p.ch.neck_c7 || {}, { rot: +(-rot * 0.4).toFixed(1) });
  p.ch.head_c1 = Object.assign({ flex: 0 }, p.ch.head_c1 || {}, { rot: +(-rot * 0.5).toFixed(1) });
  delete p.__err; return p;
}
const poses = { guard: compose('guard', 'guard', 0), jabH: compose('guard', 'half', TURN * 0.5), jab: compose('guard', 'punch', TURN), crossH: compose('half', 'guard', -TURN * 0.5), cross: compose('punch', 'guard', -TURN) };
const kf = F.kf([['guard', 0], ['guard', 0.6], ['jabH', 0.72], ['jab', 0.85], ['jab', 0.92], ['jabH', 1.06], ['guard', 1.25], ['crossH', 1.4], ['cross', 1.55], ['cross', 1.63], ['crossH', 1.8], ['guard', 2.0],
  ['jabH', 2.12], ['jab', 2.25], ['jab', 2.32], ['jabH', 2.46], ['guard', 2.65], ['crossH', 2.8], ['cross', 2.95], ['cross', 3.03], ['crossH', 3.2], ['guard', 3.4], ['guard', 3.8]]);
const ex = B.H.module_(meta, base.contacts, poses, kf);
const Wg = L.fk(poses.guard, base.contacts), Wc = L.fk(poses.cross, base.contacts), Wj = L.fk(poses.jab, base.contacts);
const set = B.H.setKin(ex);
set('Shoulder elevation', 'setup', 'Fists at the chin, elbows down'); set('Shoulder elevation', 'peak', `Cross ${B.deg(B.humElev(Wc))} (fist ${Math.round(Wc.wrist_r.p[1] - Wc.shoulder_r.p[1])} cm from shoulder height)`);
set('Elbow flexion', 'setup', `${B.deg(B.elbowAng(Wg))} at the guard`); set('Elbow flexion', 'peak', `${B.deg(B.elbowAng(Wc))} on the punch`);
set('Trunk rotation', 'setup', 'Square'); set('Trunk rotation', 'peak', `About ${TURN}° toward the punching side (thoracic)`);
set('Tempo', 'setup', 'Guard 0.6 s'); set('Tempo', 'peak', 'About 0.25 s out, 0.07 s hold, 0.33 s back per punch');
F.setMeasure(ex, 'shoulderLineIncl', 3);
B.finish2(ID, ex, { probe: B.armProbe(), log: { err, jabReach: +(Wj.wrist_l.p[0] - Wj.shoulder_l.p[0]).toFixed(1), crossReach: +(Wc.wrist_r.p[0] - Wc.shoulder_r.p[0]).toFixed(1) } });
