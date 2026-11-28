// Cable Standing Crossover (GymVisual #18956, movement reference only; the page could not be read): standing midway
// between two cable towers with the pulleys set HIGH (above head height), one D-handle in each hand, staggered-free hip
// width stance (planted leg contacts), knees soft, trunk leaning forward a little. From the arms open wide and up toward
// the pulleys (stretch across the chest), the hands sweep down and in on an arc with a fixed soft elbow bend until they
// meet in front of the lower belly, squeeze, then open back up under control. Differs from author-cable-standing-fly.js
// (pulleys just above the shoulders, hands meeting at chest height) by the high pulleys and the high-to-low arc that
// biases the lower (sternal) chest. Bilateral (right arm solved, left mirrored). Family b5-cablepush.js standFlyModule.
const L = require('./lib');
const { V, r1 } = L;
const H = require('./families/hips');
const EQ = require('./families/equip');
const C = require('./families/eq-cable');
const CH = require('./families/b3-chest');
const P = require('./families/b5-cablepush');
const M = require('./families/b7-05');

const ID = 'cable-standing-crossover';
const meta = M.meta({
  id: ID, name: 'Cable Standing Crossover', url: 'https://gymvisual.com/videos/18956-cable-standing-crossover-male.html',
  aliases: ['High cable crossover', 'High-to-low cable fly', 'Standing cable crossover (high pulleys)'], bodyPart: 'Chest (lower pectoralis major)', secondary: ['Front of the shoulders', 'Serratus anterior'], equipment: ['Cable crossover (two high pulleys)', 'D-handle x2'],
  mechanics: 'Isolation (shoulder horizontal adduction and extension)', plane: 'Multiplanar', side: 'bilateral', cam: 'threeQuarter',
  muscles: { target: ['pec_r', 'pec_l'], synergist: ['ant_deltoid_r', 'ant_deltoid_l', 'lats_r', 'lats_l', 'serratus_r', 'serratus_l'], stabilizer: ['triceps_r', 'triceps_l', 'biceps_r', 'biceps_l', 'forearm_flexors_r', 'forearm_flexors_l', 'core'], lengthened: ['pec_r', 'pec_l', 'ant_deltoid_r', 'ant_deltoid_l'] },
  notes: { pec_r: 'Adducts the arm down and across; the high-to-low line favours the sternal fibres (clinical opinion; Welsch 2005 for fly-type activation).', pec_l: 'Adducts the arm down and across; the high-to-low line favours the sternal fibres (clinical opinion; Welsch 2005).', ant_deltoid_r: 'Assists horizontal adduction (Welsch 2005).', ant_deltoid_l: 'Assists horizontal adduction (Welsch 2005).', lats_r: 'Help draw the arm down from overhead (clinical opinion).', lats_l: 'Help draw the arm down from overhead (clinical opinion).', serratus_r: 'Wraps the shoulder blade forward as the hands meet (clinical opinion).', serratus_l: 'Wraps the shoulder blade forward as the hands meet (clinical opinion).', triceps_r: 'Hold the soft elbow (clinical opinion).', triceps_l: 'Hold the soft elbow (clinical opinion).', biceps_r: 'Hold the soft elbow (clinical opinion).', biceps_l: 'Hold the soft elbow (clinical opinion).', forearm_flexors_r: 'Grip the handle (clinical opinion).', forearm_flexors_l: 'Grip the handle (clinical opinion).', core: 'Holds the forward lean steady (clinical opinion).' },
  breathing: { pattern: 'Exhale as the hands sweep down and together, inhale as the arms open.', cadence: 'About 1.5 s down, 0.6 s squeeze, 2 s up' },
  rx: { reps: '10-15', tempo: '2-0-1.5-0.5', progression: 'Add a plate on the stack once 15 controlled reps are easy' },
  phases: [
    { id: 'setup', label: 'Hands together low', end: 0.6, cue: 'Step forward between the high pulleys, a handle in each hand, lean in a little; start with the hands together in front of the hips.', w: 0.6 },
    { id: 'open', label: 'Open up and out', end: 2.6, breath: 'inhale', cue: 'Breathe in and let the arms open wide and up toward the pulleys, elbows soft.', w: 0.4 },
    { id: 'stretch', label: 'Stretch', end: 3.0, cue: 'Feel the stretch across the chest without letting the shoulders roll forward.', w: 0.45 },
    { id: 'close', label: 'Sweep down and in', end: 4.5, breath: 'exhale', cue: 'Breathe out and sweep the hands down and in on a wide arc to meet in front of the lower belly.', w: 1 },
    { id: 'reset', label: 'Squeeze', end: 5.1, cue: 'Squeeze the chest with the hands together; keep the elbows soft.', w: 0.8 },
  ],
  mistakes: [['Pressing instead of sweeping', 'Keep the same soft elbow bend; the arms hug, they do not push.'], ['Standing up straight and pulling with the back', 'Hold the slight forward lean.'], ['Letting the stack yank the arms up', 'Open slowly and stop in a comfortable stretch.'], ['Shrugging as the hands come down', 'Keep the shoulders down.']],
  kin: [['Elbow flexion', 'Soft and fixed, about 15-25 degrees (clinical opinion)', []], ['Arm opening', 'From the hands together in front of the hips to the arms open wide above shoulder height (clinical opinion)', ['welsch2005']], ['Grip', 'Neutral (clinical opinion)', []], ['Cable', 'High pulleys, above head height (standard setup)', []], ['Trunk', 'Slight forward lean, about 10-20 degrees (clinical opinion)', []], ['Tempo', 'Controlled, slower opening (clinical opinion)', []]],
  safety: { cautions: ['Open only into a comfortable stretch; the shoulder is exposed at the wide position.'], modify: ['Shoulder discomfort: smaller arc, lighter stack.'], regressions: ['Cable standing fly (pulleys at shoulder height).'], progressions: ['Heavier stack.', 'Pause in the squeeze.'] },
  act: { pec_r: [0.12, 0.78], pec_l: [0.12, 0.78], ant_deltoid_r: [0.1, 0.42], ant_deltoid_l: [0.1, 0.42], lats_r: [0.05, 0.25], lats_l: [0.05, 0.25], serratus_r: [0.08, 0.3], serratus_l: [0.08, 0.3], triceps_r: [0.08, 0.15], triceps_l: [0.08, 0.15], biceps_r: [0.08, 0.15], biceps_l: [0.08, 0.15], forearm_flexors_r: [0.15, 0.25], forearm_flexors_l: [0.15, 0.25], core: [0.1, 0.2] },
  guides: [{ id: 'handPath', kind: 'path', joint: 'wrist_r', from: 3.0, to: 4.5, label: 'Hands sweep down and in' }],
  checks: { plantedContacts: ['leg_r', 'leg_l'], stillJoints: [] },
});

const ENV = (k, d) => +(process.env[k] ?? d);
const ANCHOR = [ENV('AX', -6), ENV('AY', 200), ENV('AZ', 88)];
const { ex, poses, contacts, costs } = P.standFlyModule(meta, {
  anchorR: ANCHOR, lean: ENV('LEAN', 15), elbow: 20,
  dTop: (F) => V.norm(V.add(V.add(V.scale(F.v, ENV('FWD', 0.62)), V.scale(F.w, -ENV('IN', -0.05))), V.scale(F.u, -ENV('DN', 0.78)))),
  dBot: (F) => CH.upperArmDir(F, ENV('FLARE', 118), ENV('DIP', 6)),
  ax: (F) => V.norm(V.add(F.u, F.v)),
});
const rep = P.checkTwoHandle(ID, ex, ANCHOR);
const Wt = L.fk(poses.top, contacts), Wb = L.fk(poses.bottom, contacts), set = H.setKin(ex), d = M.deg;
const gT = EQ.gripPoint(Wt, 'r').p, gB = EQ.gripPoint(Wb, 'r').p;
const elevOf = (W) => V.angle(V.sub(W.elbow_r.p, W.shoulder_r.p), [0, -1, 0]);
set('Elbow flexion', 'setup', `${d(C.elbowAng(Wt))} (soft, fixed)`); set('Elbow flexion', 'peak', `${d(C.elbowAng(Wb))} in the stretch`);
set('Arm opening', 'setup', `Hands ${r1(2 * gT[2])} cm apart, ${r1(gT[1])} cm high (in front of the hips)`); set('Arm opening', 'peak', `Upper arm ${d(elevOf(Wb))} up from hanging (above shoulder height), hands ${r1(gB[1])} cm high`);
set('Grip', 'setup', 'Neutral: palms facing each other'); set('Grip', 'peak', 'Palms forward and down in the stretch');
set('Cable', 'setup', `Pulleys ${ANCHOR[1]} cm high, ${2 * ANCHOR[2]} cm apart`); set('Cable', 'peak', `Both cables clear of the body by at least ${rep.lineMin} cm`);
set('Trunk', 'setup', `${P.leanText(Wt)}, knees soft`); set('Trunk', 'peak', 'Unchanged');
set('Tempo', 'setup', 'Squeeze 0.6 s with the hands together'); set('Tempo', 'peak', '2 s opening, 0.4 s stretch, 1.5 s closing');
console.log(`${ID}: wrote ${L.write(ex)}\n  costs ${costs} grip top ${gT.map(r1)} bottom ${gB.map(r1)}\n  ${JSON.stringify({ floor: rep.floor, slide: rep.slide, lines: rep.lines, gap: rep.handleGap, hb: rep.handleBody, jump: rep.jump })}`);
