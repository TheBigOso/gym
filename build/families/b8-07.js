// Batch 8, package b8-07 (cable arm work): shared helpers for the b8-07 authors. Builds on build/families/b7-05.js
// (M: meta generator, armModule, flyArc, lineChecks, gate, jumps), eq-cable.js (C), b5-cablepull.js (B) and equip.js
// (EQ) without changing them.
//  - oneArm(o): one right-arm cable module (left hand on the hip unless o.post is given) from M.flyArc (o.fly) or
//    M.armModule (o.path), with the tower and a handle on anchor o.A, then the loop checks: floor, planted contacts,
//    channel jumps, the cable line clear of the body, the handle clear of listed body shapes, joint limits, grip error.
//  - finish(id, ex, extra): console summary.
const L = require('../lib');
const { V, r1, clone } = L;
const EQ = require('./equip');
const C = require('./eq-cable');
const B = require('./b5-cablepull');
const M = require('./b7-05');

const HB_IDS = ['chest', 'pecs_r', 'pecs_l', 'deltoid_l', 'jaw', 'head', 'belly', 'pelvis_shape', 'thigh_l', 'quad_l'];
function shapeOk(W, id) { try { EQ.pointShape(W, [0, 0, 0], id); return true; } catch (e) { return false; } }
// o: { id, meta, base, trunkAt, A, fly: { d0, d1, flex, palm: 'lead' | 'back' | fn, drop, elbowSide } | path: armModule
//   opts, guess, N, post, planted, props (extra), attachment, handleProp(A), hbIds, minLine, skipLine }
function oneArm(o) {
  const post = o.post === undefined ? M.leftOnHip : o.post;
  let r;
  if (o.fly) {
    const pl = o.fly.palm || 'lead';
    const palmAt = typeof pl === 'function' ? pl : pl === 'lead' ? (f, k, W, tg) => tg : null;
    r = M.flyArc({ meta: o.meta, base: o.base, trunkAt: o.trunkAt, mirror: false, post, d0: o.fly.d0, d1: o.fly.d1, flex: o.fly.flex ?? 16, guess: o.guess, palmAt, drop: o.fly.drop ?? 2.5, elbowSide: o.fly.elbowSide, N: o.N ?? 10 });
  } else {
    r = M.armModule(Object.assign({ meta: o.meta, base: o.base, trunkAt: o.trunkAt, mirror: false, post, N: o.N ?? 10, guess: o.guess }, o.path));
  }
  const { ex, poses, contacts } = r;
  const A = o.A;
  const handle = o.handleProp ? o.handleProp(A) : { id: 'handle_r', kind: 'cable', attachment: o.attachment || 'handle', anchor: A, attach: { joint: 'wrist_r' } };
  ex.props = [...(o.props || []), EQ.cableTower(A, Object.assign({ id: 'tower' }, o.tower || { offset: [10, -12] })), handle];
  const W0 = L.fk(poses.start, contacts);
  const ids = (o.hbIds || HB_IDS).filter((id) => shapeOk(W0, id));
  let elb = [1e9, -1e9], hb = { d: 1e9 };
  const rep = M.lineChecks(ex, [{ anchor: A, side: 'r', point: o.linePoint, skip: o.skipLine }], { planted: o.planted ?? ['leg_r', 'leg_l'], extra: (W, pz, t) => {
    const e = C.elbowAng(W); elb = [Math.min(elb[0], e), Math.max(elb[1], e)];
    const g = EQ.gripPoint(W, 'r').p;
    for (const sid of ids) { const d = EQ.pointShape(W, g, sid) - (o.hbR ?? 3); if (d < hb.d) hb = { d: +d.toFixed(2), id: sid, t: +t.toFixed(2) }; }
    if (o.extra) o.extra(W, pz, t);
  } });
  const jump = M.jumps(ex);
  M.gate(o.id, rep, { jump, minLine: o.minLine ?? 0.8 });
  C.limits(poses);
  if (M.maxErr(r.err) > (o.maxErr ?? 1.5)) M.fail(o.id, `grip off target ${M.maxErr(r.err)}`);
  if (hb.d < (o.minHb ?? 0)) M.fail(o.id, `handle into the body ${JSON.stringify(hb)}`);
  const We = L.fk(poses.end, contacts);
  return Object.assign(r, { rep, jump, elb, hb, W0, We, A });
}
const finish = (id, ex, info) => console.log(`${id}: wrote ${L.write(ex)}\n  ${JSON.stringify(info)}`);
// free left arm hanging relaxed at the side (for poses where the hand-on-hip solve is awkward)
function leftHang(q) { q.ch.shoulder_l = { plane: 20, elev: 8, axial: 0 }; q.ch.elbow_l = { flex: 10 }; q.ch.wrist_l = { pron: 80, flex: 0, dev: 0 }; return q; }
module.exports = { oneArm, finish, leftHang, HB_IDS, shapeOk };

/* ---------------- bent-over one-arm cable lateral (rear) raise at any hinge angle ---------------- */
// rf45 of build/families/b7-05.js (one-arm, neutral grip) with the hinge angle as a parameter: trunk `trunk` degrees above
// horizontal (flat back, knees soft, planted leg contacts), right hand on the cable from a low pulley on the LEFT (crossing
// under the body in front of the shins), left hand on the left hip or (freeHand: 'knee') resting on the left thigh. The
// arm sweeps from hanging under the shoulder out to the side to about level with the back. Returns flyArc's result.
function bentRaise({ meta, id, trunk = 20, knee = 24, freeHand = 'hip', lift = 0.12 }) {
  const SH = require('./b3-shoulders'), CH = require('./b3-chest'), H = require('./hips');
  const base = SH.hinge({ trunk, knee, stance: 14 });
  const sc0 = base.pose.ch.sc_r;
  const trunkAt = (f, k) => { const p = clone(base.pose); p.ch.sc_r = { protract: r1(10 - 20 * k), elevate: 2 }; p.ch.sc_l = clone(sc0); return p; };
  const W0 = L.fk(trunkAt(0, 0), base.contacts), up = V.norm(V.sub(W0.neck_c7.p, W0.pelvis.p));
  const d0 = [0.06, -1, 0.04], d1 = V.norm(V.add([0, 0, 1], V.scale(up, -lift)));
  const r = M.flyArc({ meta, base, trunkAt, mirror: false, post: M.leftOnHip, d0, d1, flex: 14, guess: { plane: 60, elev: 20, axial: -10, pron: 90, flex: 14 }, drop: 2 });
  const { ex, poses, contacts } = r;
  const S0 = W0.shoulder_r.p;
  const AL = [r1(S0[0] + 4), 16, -60];
  ex.props = [EQ.cableTower(AL, { offset: [0, -12], id: 'towerL' }), { id: 'handle_r', kind: 'cable', attachment: 'handle', anchor: AL, attach: { joint: 'wrist_r' } }];
  let elb = [1e9, -1e9], handLeg = 1e9;
  const rep = M.lineChecks(ex, [{ anchor: AL, side: 'r' }], { planted: ['leg_r', 'leg_l'], extra: (W) => {
    const e = C.elbowAng(W); elb = [Math.min(elb[0], e), Math.max(elb[1], e)];
    for (const sid of ['thigh_r', 'thigh_l', 'shank_r', 'shank_l', 'quad_r', 'quad_l']) { try { handLeg = Math.min(handLeg, EQ.pointShape(W, EQ.gripPoint(W, 'r').p, sid) - 3); } catch (e) { /* shape missing */ } }
  } });
  const jump = M.jumps(ex);
  M.gate(id, rep, { jump });
  C.limits(poses);
  if (M.maxErr(r.err) > 1.5) M.fail(id, `grip off target ${M.maxErr(r.err)}`);
  if (handLeg < 0) M.fail(id, `hand into the legs ${handLeg.toFixed(2)}`);
  const Ws = L.fk(poses.start, contacts), We = L.fk(poses.end, contacts), set = H.setKin(ex), d = M.deg;
  const outAng = (W) => { const u = V.norm(V.sub(W.elbow_r.p, W.shoulder_r.p)); return Math.asin(Math.max(-1, Math.min(1, u[2]))) / L.R.DEG; };
  set('Shoulder horizontal abduction', 'setup', `Arm hanging under the shoulder (upper arm ${d(outAng(Ws))} out to the side)`); set('Shoulder horizontal abduction', 'peak', `Upper arm ${d(outAng(We))} out to the side, about level with the back`);
  set('Elbow flexion', 'setup', `${d(elb[0])}-${d(elb[1]).slice(1)} over the loop`); set('Elbow flexion', 'peak', 'Unchanged');
  set('Trunk', 'setup', `Hinged, trunk ${d(90 - M.trunkDeg(Ws))} above horizontal, knees ${d(H.kneeOf(Ws, 'r'))}`); set('Trunk', 'peak', 'Unchanged (flat back)');
  set('Cable', 'setup', `Low pulley (${AL[1]} cm) on the left; the cable crosses under the body in front of the shins`); set('Cable', 'peak', `Clears the body by at least ${rep.lineMin} cm`);
  set('Tempo', 'setup', 'Pause 0.6 s with the arm hanging'); set('Tempo', 'peak', '1.4 s out, 0.5 s hold, 1.9 s back');
  ex.checks.measure = { name: 'trunkFlexion', min: 90 - trunk - 8, max: 90 - trunk + 8 };
  console.log(`${id}: wrote ${L.write(ex)}\n  err ${M.maxErr(r.err)} ${JSON.stringify(rep)} jump ${JSON.stringify(jump)} elbow ${elb.map(r1)} handLeg ${handLeg.toFixed(2)} trunk ${M.trunkDeg(Ws).toFixed(1)}`);
  return r;
}
module.exports.bentRaise = bentRaise;
