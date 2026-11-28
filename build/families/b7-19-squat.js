// b7-19: squat holds with foot rocking (wall sit with alternating heel raises; chair squat with heel / toe rock). The
// pelvis is held still (root fixed); each foot's ankle IK target follows a pivot on the sole: the ball of the foot for a
// heel raise (b4-calvesglutes.js ballPivot) or the back of the heel for a toe raise (same construction, heel point).
const L = require('../lib');
const { R, V, Q, rig, r1, clone } = L;
const H = require('./hips');
const B3 = require('./b3-legs');
const F = require('./b4-calvesglutes');

const footShape = rig.shapes.find((x) => x.id === 'foot_r');
const solY = (lx) => footShape.c[1] - footShape.r[1] * Math.sqrt(Math.max(0, 1 - ((lx - footShape.c[0]) / footShape.r[0]) ** 2));
const HEEL_LX = footShape.c[0] - footShape.r[0] * 0.8, HEEL_LOCAL = [HEEL_LX, solY(HEEL_LX), 0];
// pivot about a sole point for pitch > 0 (heel up, ball pivot) or pitch < 0 (toes up, heel pivot); side-aware z mirror
function rockPivot(ankle0, yaw, side) {
  const mz = (v) => (side === 'r' ? v : [v[0], v[1], -v[2]]);
  const ball = F.B_LOCAL;
  const at = (local, pitch) => { const P = V.add(ankle0, Q.rot(H.footQ(0, yaw), mz(local))); return V.sub(P, Q.rot(H.footQ(pitch, yaw), mz(local))).map((v) => +v.toFixed(3)); };
  return { ankleFor: (pitch) => (pitch >= 0 ? at(ball, pitch) : at(HEEL_LOCAL, pitch)), rotFor: (pitch) => H.qArr(H.footQ(pitch, yaw)),
    drift: (W, s, pitch) => { const loc = pitch >= 0 ? ball : HEEL_LOCAL, P = V.add(ankle0, Q.rot(H.footQ(0, yaw), mz(loc))); return V.len(V.sub(V.add(W[`ankle_${s}`].p, Q.rot(W[`ankle_${s}`].q, mz(loc))), P)); } };
}

// Squat hold: root at hip height `hipY`, pitched forward `lean` deg (trunk lean comes from the root plus spine), feet flat
// `stance` cm from the midline at x = footX. Returns { pose(pitchR, pitchL), contacts, pivots }.
function squatHold({ hipY, footX, rootX = 0, stance = 16, toe = 8, lean = 0, spine = { l5: 0, t12: 0, t6: 0 }, neck = 0, arms = null }) {
  const contacts = ['r', 'l'].map((s) => H.legC(s, { rot: H.footQ(0, s === 'r' ? -toe : toe), pole: [1, 0.15, s === 'r' ? 0.3 : -0.3] }));
  const st = L.POSES.standing({ stance, toeOut: toe }).pose;
  const ank0 = { r: [footX, L.ANKLE_H, stance], l: [footX, L.ANKLE_H, -stance] };
  const piv = { r: rockPivot(ank0.r, -toe, 'r'), l: rockPivot(ank0.l, toe, 'l') };
  function pose(pr = 0, pl = 0) {
    const p = clone(st);
    p.root.pos = [rootX, hipY, 0]; p.root.rot = { pitch: -lean };
    p.ch.spine_l5 = { rot: 0, flex: spine.l5, latFlex: 0 }; p.ch.spine_t12 = { rot: 0, flex: spine.t12, latFlex: 0 }; p.ch.spine_t6 = { rot: 0, flex: spine.t6, latFlex: 0 };
    p.ch.neck_c7 = { rot: 0, flex: neck }; p.ch.head_c1 = { rot: 0, flex: r1(-lean * 0.5 + neck) };
    p.ch.hip_r = { flex: 80, abd: 8, rot: -toe }; p.ch.hip_l = clone(p.ch.hip_r); p.ch.knee_r = { flex: 90 }; p.ch.knee_l = { flex: 90 };
    p.ik = { leg_r: { target: piv.r.ankleFor(pr), weight: 1, handRot: piv.r.rotFor(pr) }, leg_l: { target: piv.l.ankleFor(pl), weight: 1, handRot: piv.l.rotFor(pl) } };
    // the rigid foot rolls: drop / lift the ankle so the sole's lowest point stays on the floor
    for (let it = 0; it < 3; it++) { const W = L.fk(p, contacts); for (const s of ['r', 'l']) { const lo = H.bottomOf(W, `foot_${s}`); p.ik[`leg_${s}`].target[1] = +(p.ik[`leg_${s}`].target[1] - lo).toFixed(3); } }
    let q = H.fitLeg(p, 'r', contacts[0], p.ik.leg_r.target, { handRot: p.ik.leg_r.handRot, rot: -toe, abd: 8 });
    q = H.fitLeg(q, 'l', contacts[1], p.ik.leg_l.target, { handRot: p.ik.leg_l.handRot, rot: -toe, abd: 8 });
    if (arms) q = arms(q); else { q = B3.armsHang(q, { out: 14 }); delete q.__armCost; }
    return q;
  }
  return { pose, contacts, piv };
}
// rearmost x of the trunk / head shapes (wall face)
const B = require('./b5-cablepull');
const rearX = (W, ids = ['buttock_r', 'buttock_l', 'pelvis', 'abdomen', 'ribcage', 'chest', 'traps_r', 'traps_l']) => Math.min(...ids.map((id) => B.extreme(W, id, [-1, 0, 0])[0]));
module.exports = { rockPivot, squatHold, rearX, HEEL_LOCAL };
