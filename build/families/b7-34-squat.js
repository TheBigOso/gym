// b7-34: bodyweight squat variants (arms reaching forward) on the squat family, optionally standing on pads.
// squatOn(id, cfg): cfg = squat.js author cfg overrides + { h (pad height, cm), pads: (stance) => [prop...], depthLabel }.
const L = require('../lib');
const F = require('./squat');
const B = require('./b7-34');
const KEYS = [{ t: 0, pose: 'stand' }, { t: 0.8, pose: 'stand' }, { t: 1.3, pose: 'l25' }, { t: 1.8, pose: 'l50' }, { t: 2.3, pose: 'l75' }, { t: 2.8, pose: 'bottom' },
  { t: 3.0, pose: 'bottomSettle' }, { t: 3.2, pose: 'bottom' }, { t: 3.8, pose: 'rise50' }, { t: 4.4, pose: 'stand' }, { t: 6, pose: 'stand' }];
function squatOn(id, cfg) {
  const meta = require(`../meta/${id}.json`);
  const stance = cfg.stance ?? 18.5, toe = cfg.toe ?? 15;
  const { ex, report: r } = F.author(Object.assign({
    stance, toe, kneeTop: 3, kneeBottom: 112, pitchBottom: -38, backBottom: -20, kneeOut: 1,
    spine: { l5: -3, t12: -2, t6: 1 }, arms: 'forward', lead: 1.5, settle: 0.3,
    depths: { stand: 0, l25: 0.25, l50: 0.5, l75: 0.75, bottom: 1, rise50: 0.5 }, keyframes: KEYS,
  }, cfg), meta);
  const h = cfg.h || 0;
  if (h) B.raise(ex, h);
  ex.props = (meta.props || []).concat(cfg.pads ? cfg.pads(stance, toe) : []);
  const set = B.setKin(ex);
  set('Stance width', 'setup', `${2 * stance} cm (≈${(2 * stance / F.SHOULDER_W).toFixed(1)}x the rig's ${Math.round(F.SHOULDER_W)} cm shoulder width), toes out ${toe}°${h ? `, standing on ${cfg.on} ${h} cm high` : ''}`);
  set('Knee flexion', 'setup', `≈${Math.round(F.kneeOf(r.Wt, 'r'))}°`); set('Knee flexion', 'peak', `≈${r.knee[1]}°${cfg.depthLabel ? ' ' + cfg.depthLabel : ''}`);
  set('Hip flexion', 'setup', `≈${Math.round(r.hipTop)}°`); set('Hip flexion', 'peak', `≈${Math.round(r.hipBottom)}° (joint channel, as in the HUD)`);
  set('Trunk inclination', 'setup', `≈${Math.round(r.trunkTop)}°`); set('Trunk inclination', 'peak', `≈${Math.round(r.trunkBottom)}° forward`);
  set('Tempo', 'setup', 'Stand 0.8 s'); set('Tempo', 'peak', '2.0 s down, 0.4 s pause, 1.2 s up, 1.6 s reset');
  const pk = B.peak(ex);
  delete r.Wb; delete r.Wt;
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify(r)} ${JSON.stringify(pk)}`);
  B.fail(id, [pk.floor < h - 0.5 && 'below the floor or pad top', (pk.peak < ex.checks.measure.min || pk.peak > ex.checks.measure.max) && `measure ${pk.peak} not in ${ex.checks.measure.min}-${ex.checks.measure.max}`, r.dorsi > 34 && 'ankle', r.feet > 0.05 && 'feet move', ...B.limits(ex)]);
  return { ex, r, meta };
}
module.exports = { squatOn, KEYS };
