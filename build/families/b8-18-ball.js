// Batch 8 package b8-18: stability-ball bases and checks.
// - tabletop(): supine bridge with the upper back on a ball (feet planted, hips level with the shoulders). Solved as lying on
//   a flat "bench" whose pad is at the ball's top height (b3-chest.js layOnBench), then the bench is replaced by the ball
//   (gear-attach.js stabilityBall) centred under the upper back. rotAbout() tilts the whole body about the upper-back contact
//   (hips sag / rise) with the feet on their contacts.
// - pulloverKey(): the one-dumbbell pullover arm key of author-dumbbell-pullover.js (both palms on the top plate) on any base.
// - ballSweep(): whole-loop check: feet slide, floor, dumbbells vs body, floor and ball, body vs ball, upper-back contact.
const L = require('../lib');
const { R, V, Q, rig, r1, clone } = L;
const C = require('./b3-chest');
const GA = require('./gear-attach');

function tabletop({ D = 55, squash = 0.06, hipX = 10, knee = 90, footZ = 22, yaw = 10, ballDx = -8, headGap = 0.4 } = {}) {
  const Hh = r1(D * (1 - squash));
  const B = C.makeBench(0, { height: Hh });
  let p = C.layOnBench(B, { headLift: 1.5, hipX, pitch: 89, pitchW: 0.8, l5: -6 });
  p.ch.sc_r = clone(C.SC); p.ch.sc_l = clone(C.SC);
  const contacts = C.footContacts(yaw), fx = C.footXForKnee(p, contacts, footZ, knee);
  p = C.plantFeet(p, contacts, fx, footZ);
  const W = L.fk(p, contacts);
  // ball under the upper back: centre below the lowest point of the chest shape (the upper-back contact)
  const cp = C.planePoint(W, 'chest', [0, 1, 0]);
  const ball = GA.stabilityBall({ x: r1(cp[0] + ballDx), z: 0, d: D, squash });
  // head resting back on the ball: neck and head extend until the back of the head just touches it
  if (headGap != null) {
    const hg = (Wx) => Math.min(GA.shapeBallGap(Wx, ball, 'hair'), GA.shapeBallGap(Wx, ball, 'head'));
    const sol = L.solvePose(p, ['ch.neck_c7.flex', 'ch.head_c1.flex'], [(Wx) => [(hg(Wx) - headGap) * 3], (Wx, q) => [(q.ch.neck_c7.flex - q.ch.head_c1.flex) * 0.05, Math.min(0, q.ch.head_c1.flex + 28) * 5, Math.min(0, q.ch.neck_c7.flex + 28) * 5]], { iters: 300, contacts });
    p = sol.pose; p.ch.neck_c7.flex = r1(p.ch.neck_c7.flex); p.ch.head_c1.flex = r1(p.ch.head_c1.flex);
  }
  return { base: p, contacts, foot: [fx, L.ANKLE_H, footZ], ball, B, H: Hh, contact: cp };
}
// tilt the whole body by dPitch degrees about point P (sagittal plane), legs on their contacts
function rotAbout(pose, P, dPitch) {
  const q = clone(pose), a = dPitch * R.DEG, d = V.sub(q.root.pos, P);
  const rz = [d[0] * Math.cos(a) - d[1] * Math.sin(a), d[0] * Math.sin(a) + d[1] * Math.cos(a), d[2]];
  q.root.pos = V.add(P, rz).map(r1); q.root.rot = Object.assign({}, q.root.rot, { pitch: r1(q.root.rot.pitch + dPitch) });
  return q;
}
// one-dumbbell pullover key (author-dumbbell-pullover.js): f = 0 over the chest .. 1 behind the head
const PULL = { grip: 'end', off: [-7, 6.5, 0] };
const HEAD_RE = [/^(?!(head|hair|ear|jaw|nose|brow|eye))/];
function pulloverKey(base, f, prev, { elbow = 10, dip = -14, contacts = [] } = {}) {
  const W0 = L.fk(base, contacts), F = C.trunkFrame(W0), mid = F.mid;
  const dTop = [0, 1, 0], dBot = V.norm(V.sub(F.u, V.scale(F.v, Math.tan(dip * R.DEG))));
  const d = C.slerpV(dTop, dBot, f);
  const p = clone(base); p.ch.sc_r = { protract: r1(C.SC.protract + 6 * (1 - f)), elevate: r1(4 + 32 * f) };
  const prevCh = prev && clone(prev.ch);
  const extra = (W, q) => {
    const db = C.dbAt(W, 'r', PULL.grip, PULL.off), rel = V.sub(db.c, mid), off = V.sub(rel, V.scale(d, V.dot(rel, d)));
    const palm = V.norm(Q.rot(W.wrist_r.q, [1, 0, 0])), a2 = V.norm([db.ax[0], db.ax[1], 0]);
    return [db.c[2] * 3, ...off.map((v) => v * 2), ...V.sub(a2, d).map((v) => v * 15), db.ax[2] * 10, (V.dot(palm, V.scale(F.w, -1)) - 1) * 4, Math.max(0, C.dbBodyPen(W, db, HEAD_RE).depth + 1.5) * 4]
      .concat(prev ? [(q.ch.wrist_r.pron - prevCh.wrist_r.pron) * 0.01, (q.ch.shoulder_r.axial - prevCh.shoulder_r.axial) * 0.01] : []);
  };
  const seeds = prev ? [{ shoulder_r: prevCh.shoulder_r, elbow_r: prevCh.elbow_r, wrist_r: prevCh.wrist_r }] : [{ shoulder_r: { plane: 90, elev: 90, axial: 0 }, elbow_r: { flex: elbow }, wrist_r: { pron: 0, flex: 0, dev: 0 } }, { shoulder_r: { plane: 80, elev: 90, axial: 30 }, elbow_r: { flex: elbow }, wrist_r: { pron: -30, flex: 0, dev: 0 } }, { shoulder_r: { plane: 100, elev: 90, axial: -30 }, elbow_r: { flex: elbow }, wrist_r: { pron: 30, flex: 0, dev: 0 } }];
  const q = C.solveArmDB(p, { c: null, ax: null, grip: PULL.grip, off: PULL.off, elbowFlex: elbow, seeds, extra: (W, qq) => [...extra(W, qq), (qq.ch.shoulder_r.axial || 0) * 0.02, (qq.ch.wrist_r.pron || 0) * 0.02], wristW: 0.03 });
  const cost = q.__cost; const out = C.mirrorArm(C.strip(q)); out.__k = cost; return out;
}
const pullDbProp = () => ({ id: 'dbR', kind: 'dumbbell', size: [32, 12, 12], attach: { joint: 'wrist_r', grip: 'end', offset: PULL.off } });

// ball geometry from a prop (static ball)
const ballOf = (prop) => { const d = prop.size[0], sq = (prop.params && prop.params.squash) || 0; return { c: [prop.center[0], (d / 2) * (1 - sq), prop.center[2]], r: d / 2, rx: (d / 2) * (1 + sq / 2), ry: (d / 2) * (1 - sq) }; };
// grips: [{ side, grip, off, skip }]; rest: shape ids allowed to rest on the ball (their gap is reported separately)
function ballSweep(ex, ball, { grips = [], rest = [], restRe = null, n = 400, probe } = {}) {
  const tl = R.buildTimeline(ex), D = ex.timeline.duration, out = { slide: 0, floor: 1e9, dbFloor: 1e9, dbBody: -1e9, dbBall: 1e9, bodyBall: 1e9, rest: [1e9, -1e9] };
  const planted = (ex.checks && ex.checks.plantedContacts) || [];
  const isRest = (id) => rest.includes(id) || (restRe && restRe.test(id));
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * D, pz = tl.pose(t), W = R.evalPose(rig, pz, ex.contacts);
    for (const id of planted) { const k = pz.ik && pz.ik[id]; if (!k || (k.weight ?? 1) < 0.999) continue; const c = ex.contacts.find((x) => x.id === id); out.slide = Math.max(out.slide, V.len(V.sub(W[c.chain[2]].p, k.target))); }
    const f = L.shapeMinY(W); if (f.y < out.floor) { out.floor = f.y; out.floorAt = [f.id, +t.toFixed(2)]; }
    for (const g of grips) {
      const d = C.dbAt(W, g.side, g.grip || 'handle', g.off || null);
      out.dbFloor = Math.min(out.dbFloor, Math.min(...d.ends.map((e) => e[1])) - d.r);
      const pen = C.dbBodyPen(W, d, g.skip || [new RegExp(`^(hand|thumb|forearm)_${g.side}$`)]); if (pen.depth > out.dbBody) { out.dbBody = pen.depth; out.dbBodyAt = [g.side, pen.id, +t.toFixed(2)]; }
      const bd = Math.min(...C.dbPoints(d).map((p) => GA.ballDist(ball, p))); if (bd < out.dbBall) { out.dbBall = bd; out.dbBallAt = [g.side, +t.toFixed(2)]; }
    }
    let rmin = 1e9;
    for (const s of rig.shapes) {
      const gap = GA.shapeBallGap(W, ball, s.id);
      if (isRest(s.id)) { rmin = Math.min(rmin, gap); continue; }
      if (gap < out.bodyBall) { out.bodyBall = gap; out.bodyBallAt = [s.id, +t.toFixed(2)]; }
    }
    if (rest.length || restRe) out.rest = [Math.min(out.rest[0], rmin), Math.max(out.rest[1], rmin)];
    if (probe) probe(W, pz, t, out);
  }
  for (const k of ['slide', 'floor', 'dbFloor', 'dbBody', 'dbBall', 'bodyBall']) out[k] = +out[k].toFixed(2);
  out.rest = out.rest.map((v) => +v.toFixed(2));
  return out;
}
module.exports = { tabletop, rotAbout, pulloverKey, pullDbProp, PULL, ballOf, ballSweep };
