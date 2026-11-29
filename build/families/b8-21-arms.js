// b8-21: standing / seated dumbbell raises and presses built on b3-shoulders.armKeys and b4-shoulders2.pressKeys.
//  raise(meta, { seated, keys: [{name, plane, elev, axial, flex, pron, palm, sc}], kf: [[t, pose]], rows(set, W) })
//  press(meta, { base: 'stand'|'seat'|'kneel', palm, plane, kf, rows })
const L = require('../lib');
const { V, r1, clone } = L;
const H = require('./hips');
const F = require('./b3-shoulders');
const S = require('./b4-shoulders2');
const K = require('./b4-shoulders3');

const D2R = Math.PI / 180;
const palmDown = (elev, plane) => { const e = elev * D2R, p = plane * D2R; return [-Math.cos(e) * Math.sin(p), -Math.sin(e), -Math.cos(e) * Math.cos(p)]; };
const nrm = V.norm;
const elbowAng = (W) => 180 - V.angle(V.sub(W.shoulder_r.p, W.elbow_r.p), V.sub(W.wrist_r.p, W.elbow_r.p));
const humElev = (W) => V.angle(V.sub(W.elbow_r.p, W.shoulder_r.p), V.sub(W.pelvis.p, W.neck_c7.p));
const planeDeg = (W) => { const u = V.sub(W.elbow_r.p, W.shoulder_r.p); return Math.atan2(u[0], u[2]) * 180 / Math.PI; };

function bases(kind) {
  if (kind === 'seat') { const b = S.benchEnd({ footAhead: -8 }); return { pose: b.pose, contacts: b.contacts, props: [b.bench.prop], box: { center: b.bench.prop.center, size: b.bench.prop.size }, bench: b.bench }; }
  if (kind === 'pad') { const b = F.seated({ angle: 85 }); return { pose: b.pose, contacts: b.contacts, props: [b.bench.prop], box: { center: b.bench.prop.center, size: b.bench.prop.size }, bench: b.bench, pad: b.bench }; }
  if (kind === 'kneel') {
    const b = K.halfKneel({ down: 'r', kneeY: 5.0, toePitch: 88, frontKnee: 90, width: 10, thigh: 4 });
    const Wk = L.fk(b.pose, b.contacts);
    return { pose: b.pose, contacts: b.contacts, props: [{ id: 'mat', kind: 'mat', center: [r1(Wk.knee_r.p[0] - 4), 0, r1(Wk.knee_r.p[2])], size: [34, 3.5, 26] }], info: b.info };
  }
  if (kind === 'tall') {
    const b = require('./b5-misc').tallKneel({});
    const Wk = L.fk(b.pose, b.contacts);
    return { pose: b.pose, contacts: b.contacts, props: [{ id: 'mat', kind: 'mat', center: [r1(Wk.knee_r.p[0] - 4), 0, 0], size: [40, 3.5, 60] }], info: b.info };
  }
  const b = F.standing({ stance: 12, knee: 6 }); return { pose: b.pose, contacts: b.contacts, props: [] };
}

function finish(meta, B, poses, kf, rows, label, scanOpt = {}) {
  const ex = H.module_(meta, B.contacts, poses, kf.map(([t, pose]) => ({ t, pose })));
  ex.props = [...B.props, ...clone(F.DUMBBELLS)];
  const rep = S.scan(ex, { box: B.box, ...scanOpt });
  F.gate(meta.exercise.id, rep, { minClear: B.box ? 0.3 : -0.3 });
  const W = (k) => L.fk(poses[k], B.contacts);
  rows(H.setKin(ex), W, ex);
  console.log(`${label}: wrote ${L.write(ex)}\n  ${JSON.stringify(rep)}`);
  return ex;
}

function raise(meta, o) {
  const B = bases(o.base || 'stand');
  const { poses, err } = F.armKeys(B.pose, o.keys, B.contacts);
  const e = Math.max(...Object.values(err)); if (e > 1.5) { console.error(`FAIL ${meta.exercise.id}: arm solve ${e}`); process.exitCode = 1; }
  if (o.measure) { meta = clone(meta); meta.checks.measure = o.measure(L.fk(B.pose, B.contacts)); }
  if (o.trunk && B.box) { const Wb = L.fk(B.pose, B.contacts); const tf = V.angle(V.sub(Wb.neck_c7.p, Wb.pelvis.p), [0, 1, 0]); meta = clone(meta); meta.checks.measure = { name: 'trunkFlexion', min: Math.max(0, Math.floor(tf - 3)), max: Math.ceil(tf + 3) }; }
  return finish(meta, B, poses, o.kf, o.rows, meta.exercise.name);
}

function press(meta, o) {
  const B = bases(o.base || 'stand');
  if (o.base === 'kneel') { const hh = B.pose; hh.ch.spine_l5 = { rot: 0, flex: 1, latFlex: 0 }; }
  else if (!o.base || o.base === 'stand') B.pose.ch.spine_l5 = { rot: 0, flex: 1, latFlex: 0 };
  const keysF = { bottom: 0, p25: 0.25, p50: 0.5, p75: 0.75, top: 1 };
  const { poses, err } = S.pressKeys(B.pose, keysF, { plane: o.plane ?? 30, elev0: o.elev0 ?? 82, palm: o.palm, dz: o.dz ?? 2, guess: o.guess });
  const e = Math.max(...Object.values(err)); if (e > 1.5) { console.error(`FAIL ${meta.exercise.id}: arm solve ${e}`); process.exitCode = 1; }
  poses.topHold = clone(poses.top); poses.topHold.ch.elbow_r.flex = poses.topHold.ch.elbow_l.flex = r1(poses.top.ch.elbow_r.flex + 2);
  const ph = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, p]));
  const a = ph.press.start, b = ph.top.start, c = ph.top.end, d = ph.reset.start, D = meta.timeline.duration;
  const up = (f) => +(a + (b - a) * f).toFixed(3), dn = (f) => +(c + (d - c) * f).toFixed(3);
  const kf = [[0, 'bottom'], [a, 'bottom'], [up(0.27), 'p25'], [up(0.5), 'p50'], [up(0.73), 'p75'], [b, 'top'], [c, 'topHold'], [dn(0.28), 'p75'], [dn(0.52), 'p50'], [dn(0.75), 'p25'], [d, 'bottom'], [D, 'bottom']];
  return finish(meta, B, poses, kf, (set, W, ex) => o.rows(set, W, ex, B), meta.exercise.name, B.pad ? { backPad: B.pad } : {});
}

module.exports = { raise, press, bases, palmDown, nrm, elbowAng, humElev, planeDeg, D2R };
