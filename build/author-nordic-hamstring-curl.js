// Nordic Hamstring Curl (GymVisual #18430; page not readable here, movement from the name and standard coaching):
// kneeling on a floor pad with the ankles hooked under a padded roller (standing in for a partner holding the ankles),
// body upright from the knees to the head, arms crossed on the chest. Lean forward from the knees as slowly as possible
// with the hips extended (knee-hip-shoulder in one line, a slight hip bend near the bottom), hold the lowest controlled
// point, then curl back up to upright with the hamstrings. Unassisted: built by g3-benches.nordic (kneeling pad and roller
// from the gear-pack decline_bench set flat; shins planted, the body line turns about the knees). Bilateral.
const meta = require('./families/b7-18-meta').write('nordic-hamstring-curl');
module.exports = { ex: require('./families/g3-benches').nordic(meta, { bench: 'floor', kmin: 24, assistRow: ['Anchor', 'Ankles hooked under the padded roller at the end of the pad', 'Ankles stay fixed; the body turns about the knees'] }) };
