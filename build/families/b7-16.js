// Package b7-16 helpers (medicine ball, stability ball, bosu, dumbbell). Builds on build/families/gear-g3attach.js (meta
// generator, rolling ball, medicine ball, rep rhythm) and hips.js (legs fitted to contacts, loop report). Adds:
//   - armGrip / armsBall: each arm solved on its own onto a grip point (asymmetric poses: twists, throws, walking)
//   - standBody: a standing body on two planted feet with hinge, spine flexion, trunk twist and squat depth
//   - seq: keyed postures sampled along segments (eased) and solved in order, one continuous arm branch
//   - standLegY: the g3-attach one-leg stance on a raised surface (bosu dome top)
const L = require('../lib');
const { R, V, Q, rig, r1, clone } = L;
const H = require('./hips');
const EQ = require('./equip');
const G = require('./gear-g3attach');

Object.assign(G.SRC, {
  ikeda2009: 'Ikeda, Miyatsuji, Kawabata, Fuchimoto and Ito 2009, analysis of trunk muscle activity in the side medicine-ball throw (J Strength Cond Res 23(8):2231-2240)|https://pubmed.ncbi.nlm.nih.gov/?term=Miyatsuji+Kawabata+Fuchimoto+and+Ito+analysis+of+trunk',
  stockbrugger2006: 'Stockbrugger and Haennel 2001, validity and reliability of a medicine ball explosive power test (J Strength Cond Res 15(4):431-438)|https://pubmed.ncbi.nlm.nih.gov/?term=validity+and+reliability+of+a+medicine+ball+explosive',
  behm2010: 'Behm, Drinkwater, Willardson and Cowley 2010, the use of instability to train the core musculature (Appl Physiol Nutr Metab 35(1):91-108)|https://pubmed.ncbi.nlm.nih.gov/?term=Drinkwater+Willardson+and+Cowley+the+use+of+instability',
  anderson2005: 'Anderson and Behm 2005, trunk muscle activity increases with unstable squat movements (Can J Appl Physiol 30(1):33-45)|https://pubmed.ncbi.nlm.nih.gov/?term=trunk+muscle+activity+increases+with+unstable+squat+movements',
  lehman2006: 'Lehman, Hoda and Oliver 2005, trunk muscle activity during bridging exercises on and off a Swiss ball (Chiropr Osteopat 13:14)|https://pubmed.ncbi.nlm.nih.gov/?term=Hoda+and+Oliver+trunk+muscle+activity+during+bridging',
  marshall2006: 'Marshall and Murphy 2006, increased deltoid and abdominal muscle activity during Swiss ball bench press (J Strength Cond Res 20(4):745-750)|https://pubmed.ncbi.nlm.nih.gov/?term=increased+deltoid+and+abdominal+muscle+activity+during+Swiss',
  freeman2006: 'Freeman, Karpowicz, Gray and McGill 2006, quantifying muscle patterns and spine load during various forms of the push-up (Med Sci Sports Exerc 38(3):570-577)|https://pubmed.ncbi.nlm.nih.gov/?term=Karpowicz+Gray+and+McGill+quantifying+muscle+patterns+and',
  mcgill2010: 'McGill, McDermott and Fenwick 2009, comparison of different strongman events: trunk muscle activation and lumbar spine motion, load and stiffness (J Strength Cond Res 23(4):1148-1161)|https://pubmed.ncbi.nlm.nih.gov/?term=McDermott+and+Fenwick+comparison+of+different+strongman+events',
});

/* ---------------- one arm onto a grip point ---------------- */
const ARMP = (s) => [`ch.shoulder_${s}.plane`, `ch.shoulder_${s}.elev`, `ch.shoulder_${s}.axial`, `ch.elbow_${s}.flex`, `ch.wrist_${s}.pron`, `ch.wrist_${s}.flex`, `ch.wrist_${s}.dev`];
const KEYS = ['plane', 'elev', 'axial', 'elbow', 'pron', 'flex', 'dev'];
const gOf = (p, s) => ({ plane: p.ch[`shoulder_${s}`].plane, elev: p.ch[`shoulder_${s}`].elev, axial: p.ch[`shoulder_${s}`].axial, elbow: p.ch[`elbow_${s}`].flex, pron: p.ch[`wrist_${s}`].pron, flex: p.ch[`wrist_${s}`].flex, dev: p.ch[`wrist_${s}`].dev });
// grip point of side s at t; the grip axis across `perp` (perp: unit vector, palms on the sides of a ball) or along `along`
function armGrip(p, s, t, { perp = null, along = null, guess, cont = 0.04, grip = 'handle', extra = null, elbow = null } = {}) {
  const q0 = clone(p); const g = guess || { plane: 60, elev: 60, axial: 0, elbow: 30, pron: 0, flex: 0, dev: 0 };
  q0.ch[`shoulder_${s}`] = { plane: g.plane, elev: g.elev, axial: g.axial }; q0.ch[`elbow_${s}`] = { flex: g.elbow }; q0.ch[`wrist_${s}`] = { pron: g.pron, flex: g.flex, dev: g.dev };
  const paths = ARMP(s);
  const lim = (W, q) => paths.map((pth) => { const [, j, c] = pth.split('.'), l = rig.byId[j].limits && rig.byId[j].limits[c], v = L.getPath(q, pth) ?? 0; return l ? (Math.max(0, l[0] + 1 - v) + Math.max(0, v - l[1] + 1)) * 20 : 0; });
  const objs = [(W) => V.sub(EQ.gripPoint(W, s, grip).p, t).map((v) => v * 4),
    (W) => (perp ? [V.dot(EQ.gripPoint(W, s, grip).ax, perp) * 6] : along ? V.cross(EQ.gripPoint(W, s, grip).ax, along).map((v) => v * 6) : []),
    (W, q) => [q.ch[`wrist_${s}`].flex * 0.03, q.ch[`wrist_${s}`].dev * 0.03, q.ch[`shoulder_${s}`].axial * 0.005], lim,
    (W, q) => (cont ? KEYS.slice(0, 5).map((k, i) => (L.getPath(q, paths[i]) - g[k]) * cont) : []), (W, q) => (elbow ? [(q.ch[`elbow_${s}`].flex - elbow[0]) * elbow[1]] : []), ...(extra ? [extra] : [])];
  const sol = L.solvePose(q0, paths, objs, { iters: 500 });
  const out = sol.pose; out.__err = Math.max(out.__err || 0, V.len(V.sub(EQ.gripPoint(L.fk(out), s, grip).p, t)));
  return out;
}
// both hands on the sides of a ball / handle centred at C, hands w apart along `side` (unit, toward the right hand)
function armsBall(p, C, w, { side = [0, 0, 1], gR, gL, cont = 0.04, along = false, grip = 'handle', elbow = null } = {}) {
  const sd = V.norm(side), o = Object.assign(along ? { along: sd } : { perp: sd }, { elbow });
  let q = armGrip(p, 'r', V.add(C, V.scale(sd, w / 2)), Object.assign({ guess: gR, cont, grip }, o));
  q = armGrip(q, 'l', V.sub(C, V.scale(sd, w / 2)), Object.assign({ guess: gL || gR, cont, grip }, o));
  return q;
}

// ball centre on a straight-arm swing: from the shoulder midpoint, `reach` cm at angle `ang` (deg, 0 = straight down,
// 90 = forward, 180 = straight up, > 180 = behind the head) in the sagittal plane (+ optional z)
function swingC(p, ang, reach = 50, az = 0, drop = 0) { const W = L.fk(p), m = V.scale(V.add(W.shoulder_r.p, W.shoulder_l.p), 0.5), a = ang * Math.PI / 180; const d = Q.rot(Q.axis([0, 1, 0], az), [reach * Math.sin(a), -reach * Math.cos(a), 0]); return [m[0] + d[0], m[1] + d[1] - drop, m[2] + d[2]]; }

/* ---------------- standing on two planted feet ---------------- */
// o: { x, y (root height), hinge (deg forward), spine (deg flexion spread over L5/T12/T6), neck, elev (sc), twist (deg,
// + turns the chest to the athlete's left, spread over T12/T6), yaw (pelvis turn, deg, + = left) }
function standBody({ half = 16, toe = 10 } = {}) {
  const contacts = ['r', 'l'].map((s) => H.legC(s, { rot: H.footQ(0, s === 'r' ? -toe : toe), pole: [1, 0.1, s === 'r' ? 0.3 : -0.3] }));
  const st = L.POSES.standing({ stance: half, toeOut: toe }).pose;
  const FOOT = { r: [0, L.ANKLE_H, half], l: [0, L.ANKLE_H, -half] };
  function body(o) {
    const p = clone(st); p.root.pos = [r1(o.x || 0), r1(o.y ?? 90), r1(o.z || 0)]; p.root.rot = { pitch: r1(-(o.hinge || 0)), yaw: r1(o.yaw || 0), roll: r1(o.roll || 0) };
    const sf = o.spine || 0, tw = o.twist || 0, lf = o.lat || 0;
    Object.assign(p.ch, { spine_l5: { rot: r1(-tw * 0.08), flex: r1(sf * 0.4), latFlex: r1(lf * 0.3) }, spine_t12: { rot: r1(-tw * 0.46), flex: r1(sf * 0.35), latFlex: r1(lf * 0.4) }, spine_t6: { rot: r1(-tw * 0.46), flex: r1(sf * 0.25), latFlex: r1(lf * 0.3) } });
    const nk = o.neck || 0, nr = o.neckRot || 0; p.ch.neck_c7 = { rot: r1(-nr * 0.5), flex: r1(nk * 0.5) }; p.ch.head_c1 = { rot: r1(-nr * 0.5), flex: r1(nk * 0.5) };
    p.ik = { leg_r: { target: FOOT.r.slice(), weight: 1 }, leg_l: { target: FOOT.l.slice(), weight: 1 } };
    let q = H.fitLeg(p, 'r', contacts[0], FOOT.r, { rot: -toe }); q = H.fitLeg(q, 'l', contacts[1], FOOT.l, { rot: -toe });
    q.ch.sc_r = { protract: r1(o.prot ?? 6), elevate: r1(o.elev ?? 4) }; q.ch.sc_l = clone(q.ch.sc_r);
    return q;
  }
  return { body, contacts, FOOT, planted: ['leg_r', 'leg_l'] };
}

/* ---------------- keyed postures along segments ---------------- */
const mix = (a, b, f) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const va = a[k] ?? b[k], vb = b[k] ?? va; o[k] = Array.isArray(va) ? V.lerp(va, vb, f) : typeof va === 'number' ? va + (vb - va) * f : va; } return o; };
// plan: [[fromKey, toKey, t0, t1, n]] (n = 0: hold). Returns [[t, params, keyName | null]]
function samples(K, first, hold, plan, end) {
  const out = [[0, K[first], first], [hold, K[first], first]];
  for (const [a, b, t0, t1, n] of plan) {
    if (!n) { out.push([t1, K[a], a]); continue; }
    for (let i = 1; i <= n; i++) out.push([t0 + ((t1 - t0) * i) / n, i === n ? K[b] : mix(K[a], K[b], G.ease(i / n)), i === n ? b : null]);
  }
  if (end != null) out.push([end, K[first], first]);
  return out;
}
// solve each sample with poseFn(params, prevPose) -> pose; repeated keys reuse the pose. Returns { poses, keyframes, err }
function seq(smp, poseFn) {
  const poses = {}, keyframes = []; let idx = 0, err = 0, prev = null;
  for (const [t, o, name] of smp) {
    if (name && poses[name]) { keyframes.push({ t: +t.toFixed(3), pose: name }); prev = poses[name]; continue; }
    const p = poseFn(o, prev); err = Math.max(err, p.__err || 0); delete p.__err; delete p.__cost;
    const nm = name || `k${idx++}`; poses[nm] = p; prev = p; keyframes.push({ t: +t.toFixed(3), pose: nm });
  }
  return { poses, keyframes, err };
}
// standing ball run: each sample's body from S.body(o); ball centre o.C or a straight-arm swing (o.ang, o.reach); the hands'
// line turns with the twist + yaw (o.turn overrides). Returns { poses, keyframes, err } with angles wrapped.
function ballRun(S, smp, { width = 27, gR = { plane: 40, elev: 40, axial: 0, elbow: 95, pron: 0, flex: 0, dev: 0 }, cont = 0.04, along = false, grip = 'handle' } = {}) {
  let g = gR;
  const out = seq(smp, (o) => {
    const turn = o.turn ?? ((o.twist || 0) + (o.yaw || 0));
    const b = S.body(o), C = o.C || swingC(b, o.ang, o.reach || 50, o.az ?? turn), side = Q.rot(Q.axis([0, 1, 0], turn), [0, 0, 1]);
    const a = armsBall(b, C, width, { side, gR: g, cont, along, grip }); g = gOf(a, 'r'); return a;
  });
  wrapAll(out.poses); return out;
}
// wrap every channel angle into (-180, 180] (shoulder elevation runs 0..210 and is left alone)
function wrapAll(poses) { for (const p of Object.values(poses)) for (const j in p.ch) for (const c in p.ch[j]) if (c !== 'elev') p.ch[j][c] = r1(L.wrap(p.ch[j][c])); }

/* ---------------- one-leg stance on a raised surface ---------------- */
// Same as gear-g3attach standLeg (stance on the LEFT leg) with the stance foot's sole at footY (cm) and x; leg(f) gives
// the right leg { hip, knee, ankle }; arms(f, pose) may set the arms; lift = min clearance of the free foot above `floorY`.
function standLegY(opts = {}) {
  const o = Object.assign({ toe: 5, half: 9, shiftZ: -3.5, hinge: 0, kneeL: 5, lift: 1.5, x: 0, footY: 0, floorY: 0, spineFlex: 0, lean: 0 }, opts);
  const contacts = [H.legC('l', { rot: H.footQ(0, o.toe) })];
  const st = L.POSES.standing({ stance: o.half, toeOut: o.toe }).pose;
  const FOOT_L = [o.x, r1(L.ANKLE_H + o.footY), -o.half];
  const fv = (v, f) => (typeof v === 'function' ? v(f) : v);
  function poseAt(f) {
    const p = clone(st), hinge = fv(o.hinge, f), kneeL = fv(o.kneeL, f), sf = fv(o.spineFlex, f);
    p.root.pos = [o.x + fv(o.dx || 0, f), 90 + o.footY, fv(o.shiftZ, f)]; p.root.rot = { pitch: r1(-hinge), roll: r1(-fv(o.lean, f)) };
    Object.assign(p.ch, { spine_l5: { rot: 0, flex: r1(sf * 0.5), latFlex: 0 }, spine_t12: { rot: 0, flex: r1(sf * 0.5), latFlex: 0 }, spine_t6: { rot: 0, flex: 0, latFlex: 0 } });
    const look = Math.min(30, hinge * 0.45 + sf * 0.5); p.ch.neck_c7 = { rot: 0, flex: r1(-look * 0.45) }; p.ch.head_c1 = { rot: 0, flex: r1(-look * 0.55) };
    const lg = o.leg(f);
    p.ch.hip_r = { flex: r1(lg.hip.flex), abd: r1(lg.hip.abd || 0), rot: r1(lg.hip.rot || 0) }; p.ch.knee_r = { flex: r1(lg.knee) }; p.ch.ankle_r = { dorsi: r1(lg.ankle ?? -4) };
    p.ik = { leg_l: { target: FOOT_L.slice(), weight: 1 } };
    let a = 40 + o.footY, b = 100 + o.footY;
    for (let i = 0; i < 50; i++) { const y = (a + b) / 2; p.root.pos[1] = y; if (H.kneeOf(L.fk(p, contacts), 'l') > kneeL) a = y; else b = y; }
    p.root.pos[1] = r1((a + b) / 2);
    if (o.lift != null && H.bottomOf(L.fk(p, contacts), 'foot_r') - o.floorY < o.lift) {
      let k0 = p.ch.knee_r.flex, k1 = k0 + 60;
      for (let i = 0; i < 40; i++) { p.ch.knee_r.flex = (k0 + k1) / 2; if (H.bottomOf(L.fk(p, contacts), 'foot_r') - o.floorY < o.lift) k0 = p.ch.knee_r.flex; else k1 = p.ch.knee_r.flex; }
      p.ch.knee_r.flex = r1(k1 + 0.2);
    }
    let q = H.fitLeg(p, 'l', contacts[0], FOOT_L, { rot: -o.toe });
    if (o.arms) q = o.arms(f, q) || q;
    return q;
  }
  return { poseAt, contacts, planted: ['leg_l'], FOOT_L };
}
// both arms reaching forward (counterbalance): shoulder flexion `elev`, elbows nearly straight, palms facing each other
function armsForward(p, elev, { plane = 85, elbow = 8, out = 0 } = {}) {
  for (const s of ['r', 'l']) { p.ch[`shoulder_${s}`] = { plane: r1(plane - out), elev: r1(elev), axial: 0 }; p.ch[`elbow_${s}`] = { flex: elbow }; p.ch[`wrist_${s}`] = { pron: 0, flex: 0, dev: 0 }; }
  return p;
}
// fingertips touching behind the head, elbows out (prisoner hold): solved for the right arm, mirrored
function handsBehindHead(p) {
  const W = L.fk(p), hd = W.head_c1;
  const tgt = V.add(hd.p, Q.rot(hd.q, [-9, 9, 7])), T = W.neck_c7, elb = V.add(W.shoulder_r.p, Q.rot(T.q, [-4, 8, 22]));
  const q = L.armToTarget(p, tgt, { wrist: { pron: -60, flex: 10, dev: 0 }, axial: 0, axialW: 0.005, guess: [15, 110, 0], extra: (Wx) => V.sub(Wx.elbow_r.p, elb).map((v) => v * 0.8) });
  ['shoulder', 'elbow', 'wrist'].forEach((j) => { q.ch[`${j}_l`] = clone(q.ch[`${j}_r`]); });
  q.ch.sc_r = { protract: -4, elevate: 6 }; q.ch.sc_l = clone(q.ch.sc_r);
  return q;
}

/* ---------------- lying on the back, knees bent, feet planted ---------------- */
// hips.js lieBase (head toward -X, upper back and pelvis on the mat) with both feet flat on the floor (planted contacts)
function supineBase({ footX = 52, half = 13, toe = 4 } = {}) {
  const contacts = ['r', 'l'].map((s) => H.legC(s, { rot: H.footQ(0, s === 'r' ? -toe : toe), pole: [0.3, 1, s === 'r' ? 0.25 : -0.25] }));
  let p = H.lieBase(); p.root.pos[1] = r1(p.root.pos[1] + 0.4); const FOOT = { r: [footX, L.ANKLE_H, half], l: [footX, L.ANKLE_H, -half] };
  p.ik = { leg_r: { target: FOOT.r.slice(), weight: 1 }, leg_l: { target: FOOT.l.slice(), weight: 1 } };
  p = H.fitLeg(p, 'r', contacts[0], FOOT.r, { rot: -toe }); p = H.fitLeg(p, 'l', contacts[1], FOOT.l, { rot: -toe }); delete p.__cost;
  const S = { contacts, planted: ['leg_r', 'leg_l'], pose: p, FOOT,
    body(o) { const q = clone(p); q.ch.sc_r = { protract: r1(o.prot || 0), elevate: r1(o.elev || 0) }; q.ch.sc_l = clone(q.ch.sc_r); return q; } };
  return S;
}

/* ---------------- tall kneeling, knees planted, body rolling forward over them ---------------- */
// b5-misc tallKneel (toes tucked, planted feet). kneelBody(a, hf): thighs `a` degrees forward of vertical, hips flexed
// `hf`, trunk in line with the pelvis (+ spine flexion `sf`); the root is moved so both knee joints stay where they rest.
function kneelBase(opt = {}) {
  const M = require('./b5-misc'); const t = M.tallKneel(opt); const W0 = L.fk(t.pose, t.contacts);
  const K0 = W0.knee_r.p.slice();
  function body(a, hf, sf = 0) {
    let p = clone(t.pose); p.root.rot = { pitch: r1(-(a + hf)) };
    Object.assign(p.ch, { spine_l5: { rot: 0, flex: r1(sf * 0.4), latFlex: 0 }, spine_t12: { rot: 0, flex: r1(sf * 0.35), latFlex: 0 }, spine_t6: { rot: 0, flex: r1(sf * 0.25), latFlex: 0 } });
    const hz = W0.hip_r.p[2], th = Math.sqrt(V.len(rig.byId.knee_r.offset) ** 2 - (K0[2] - hz) ** 2);
    p.root.pos = [r1(K0[0] + th * Math.sin(a * R.DEG)), r1(K0[1] + th * Math.cos(a * R.DEG)), 0];
    const HT = [K0[0] + th * Math.sin(a * R.DEG), K0[1] + th * Math.cos(a * R.DEG)];
    p = L.solvePose(p, ['root.pos.0', 'root.pos.1'], [(W) => [(W.hip_r.p[0] - HT[0]) * 3, (W.hip_r.p[1] - HT[1]) * 3]], { iters: 200 }).pose;
    for (const s of ['r', 'l']) p = H.fitLeg(p, s, t.contacts.find((c) => c.id === `leg_${s}`), p.ik[`leg_${s}`].target);
    delete p.__cost; return p;
  }
  return { t, K0, body, contacts: t.contacts, planted: ['leg_r', 'leg_l'] };
}
// right arm by objectives on the elbow and wrist positions (fn(W) -> residuals), palms facing in (thumbs up), then
// mirrored to the left (pose symmetric about z = 0)
function armByJoints(p, res, guess = { plane: 85, elev: 90, axial: -80, elbow: 90 }, { wrist = { pron: 0, flex: 0, dev: 0 } } = {}) {
  const q0 = clone(p); q0.ch.shoulder_r = { plane: guess.plane, elev: guess.elev, axial: guess.axial }; q0.ch.elbow_r = { flex: guess.elbow }; q0.ch.wrist_r = clone(wrist);
  const paths = ['ch.shoulder_r.plane', 'ch.shoulder_r.elev', 'ch.shoulder_r.axial', 'ch.elbow_r.flex'];
  const lim = (W, q) => paths.map((pth) => { const [, j, c] = pth.split('.'), l = rig.byId[j].limits && rig.byId[j].limits[c], v = L.getPath(q, pth) ?? 0; return l ? (Math.max(0, l[0] + 1 - v) + Math.max(0, v - l[1] + 1)) * 20 : 0; });
  const sol = L.solvePose(q0, paths, [res, lim, (W, q) => [(q.ch.shoulder_r.axial - guess.axial) * 0.01, (q.ch.shoulder_r.plane - guess.plane) * 0.01]], { iters: 400 });
  const out = sol.pose; for (const j of ['shoulder', 'elbow', 'wrist', 'sc']) out.ch[`${j}_l`] = clone(out.ch[`${j}_r`]);
  out.__err = Math.sqrt(sol.cost); return out;
}

/* ---------------- push-up / plank with the hands anywhere ---------------- */
// build/families/push.js makePush (feet anchored on the balls, soft-knee legs) with free hand targets (one hand on a ball,
// hands on a stability ball, one hand lifted). key(WR, WL, objs, { roll, sc, neck, armW }) solves root x / y / pitch /
// trunk twist (thoracic rotation, for a tilted shoulder line) so the legs keep their length, the trunk stays in line with the legs and the extra objectives hold.
function pushAny(opt = {}) {
  const PS = require('./push'); const P = PS.makePush(opt);
  const W0 = L.fk(P.base), trunkDir = (W) => V.norm(V.sub(W.neck_c7.p, W.pelvis.p));
  const sag = (a, b) => Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) / R.DEG;
  const BEND0 = sag(V.sub(W0.hip_l.p, W0.ankle_l.p), trunkDir(W0));
  const ARM_G = (sd) => [{ [`shoulder_${sd}`]: { plane: 90, elev: 78, axial: 0 }, [`elbow_${sd}`]: { flex: 10 }, [`wrist_${sd}`]: { pron: 90, flex: -80, dev: 0 } }, { [`shoulder_${sd}`]: { plane: 70, elev: 70, axial: 20 }, [`elbow_${sd}`]: { flex: 80 }, [`wrist_${sd}`]: { pron: 90, flex: -70, dev: 0 } }];
  function key(WR, WL, objs, { sc = { protract: 6, elevate: 0 }, neck = -3, armW = { r: 1, l: 1 }, seed = null } = {}) {
    const p = clone(seed || P.base); p.ch.sc_r = clone(sc); p.ch.sc_l = clone(sc);
    p.ch.neck_c7 = { rot: 0, flex: r1(neck * 0.45) }; p.ch.head_c1 = { rot: 0, flex: r1(neck * 0.55) };
    ['spine_l5', 'spine_t12', 'spine_t6'].forEach((j) => { p.ch[j] = { rot: 0, flex: 0, latFlex: 0 }; });
    const base = [(W, q) => [(q.ch.spine_t12.rot - q.ch.spine_t6.rot) * 2, (q.ch.spine_l5.rot - q.ch.spine_t6.rot * 0.25) * 2],(W) => [(V.len(V.sub(W.hip_r.p, P.AR)) - P.LEG_D) * 4, (V.len(V.sub(W.hip_l.p, P.AL)) - P.LEG_D) * 4], (W) => [(sag(V.sub(W.hip_l.p, P.AL), trunkDir(W)) - BEND0) * 0.4]];
    const sol = L.solvePose(p, ['root.pos.0', 'root.pos.1', 'root.rot.pitch', 'ch.spine_t12.rot', 'ch.spine_t6.rot', 'ch.spine_l5.rot'], base.concat(objs), { iters: 400 });
    let q = sol.pose;
    q.ik = { leg_r: { target: P.AR, weight: 1 }, leg_l: { target: P.AL, weight: 1 } };
    if (WR) q.ik.arm_r = { target: WR, weight: armW.r ?? 1 }; if (WL) q.ik.arm_l = { target: WL, weight: armW.l ?? 1 };
    for (const sd of ['r', 'l']) q = H.fitLeg(q, sd, P.contacts.find((c) => c.id === `leg_${sd}`), q.ik[`leg_${sd}`].target);
    for (const sd of ['r', 'l']) { const T = sd === 'r' ? WR : WL; if (T && (q.ik[`arm_${sd}`].weight ?? 1) > 0) { q = H.fitArm(q, sd, P.contacts.find((c) => c.id === `arm_${sd}`), T, ARM_G(sd)); delete q.__cost; } }
    q.__cost = sol.cost; return q;
  }
  return Object.assign({}, P, { key, trunkDir });
}

// hips.js fitArm (palm in the planted hand's orientation at `target`) solved from one seed only (the previous key's arm),
// so successive keys stay on one branch
function fitArmFrom(pose, s, contact, target, seedPose) {
  const tmp = clone(pose); tmp.ik = { [contact.id]: { target, weight: 1 } };
  const Wi = L.fk(tmp, [contact]), hq = Wi[`wrist_${s}`].q;
  const paths = [`ch.shoulder_${s}.plane`, `ch.shoulder_${s}.elev`, `ch.shoulder_${s}.axial`, `ch.elbow_${s}.flex`, `ch.wrist_${s}.pron`, `ch.wrist_${s}.flex`, `ch.wrist_${s}.dev`];
  const objs = [L.obj.at(`elbow_${s}`, Wi[`elbow_${s}`].p, 2), L.obj.at(`wrist_${s}`, Wi[`wrist_${s}`].p, 3),
    (W) => [...V.sub(Q.rot(W[`wrist_${s}`].q, [1, 0, 0]), Q.rot(hq, [1, 0, 0])), ...V.sub(Q.rot(W[`wrist_${s}`].q, [0, 1, 0]), Q.rot(hq, [0, 1, 0]))].map((v) => v * 8),
    (W, q) => paths.map((pth) => { const [, j, c] = pth.split('.'), lim = rig.byId[j].limits && rig.byId[j].limits[c], v = L.getPath(q, pth) ?? 0; return lim ? (Math.max(0, lim[0] + 2 - v) + Math.max(0, v - lim[1] + 2)) * 25 : 0; })];
  const q0 = clone(pose); for (const j of [`shoulder_${s}`, `elbow_${s}`, `wrist_${s}`]) q0.ch[j] = clone(seedPose.ch[j]);
  const r = L.solvePose(q0, paths, objs, { iters: 400 }); r.pose.__cost = r.cost; return r.pose;
}

/* ---------------- one leg on a bosu (dome up) ---------------- */
// the left (stance) foot flat on the dome top, sole `sink` cm into the rubber; returns the standLegY rig, the bosu and a
// probe for the free foot / knee clearance above the dome or the floor
function bosuLeg(opts = {}) {
  const GA = require('./gear-attach');
  const half = opts.half ?? 9, B = GA.bosu({ x: opts.bx ?? 2, z: -half });
  const S = standLegY(Object.assign({ footY: r1(B.top - (opts.sink ?? 1)), floorY: B.top, half }, opts));
  const clear = (W) => { let m = 1e9;
    for (const id of ['foot_r']) { const lp = H.lowPoint(W, id), g = GA.bosuGap(B, lp); m = Math.min(m, g == null ? lp[1] : g); }
    const k = W.knee_r.p, gk = GA.bosuGap(B, k); m = Math.min(m, (gk == null ? k[1] : gk) - 5); return m; };
  return Object.assign(S, { bosu: B, clear });
}

/* ---------------- reports ---------------- */
function ballProbe(ballProp, BALL) {
  const o = { width: [1e9, -1e9], low: 1e9, clr: 1e9 };
  o.probe = (W) => { const b = G.medBallAt(W, ballProp); o.width = [Math.min(o.width[0], b.width), Math.max(o.width[1], b.width)]; o.low = Math.min(o.low, b.c[1] - BALL / 2); o.clr = Math.min(o.clr, G.medBallClear(W, ballProp).d); };
  o.fail = (rep, worst) => { let bad = false; const no = (c, m) => { if (c) { console.error('FAIL: ' + m); process.exitCode = 1; bad = true; } };
    no(rep.slide > 0.05, 'planted contacts slide'); no(o.width[1] - o.width[0] > 1.5, `hands leave the ball (${o.width.map((v) => v.toFixed(2))})`); no(o.low < -0.5, 'ball through the floor'); no(worst > 1.2, `arm solve misses (${worst.toFixed(2)})`); no(rep.floor < -0.5, `body below the floor ${JSON.stringify(rep.floorAt)}`); return bad; };
  o.str = () => `width ${o.width.map((v) => v.toFixed(2))} ballLow ${o.low.toFixed(1)} ballBody ${o.clr.toFixed(1)}`;
  return o;
}
const meas = (name, v, pad = 3) => ({ name, min: Math.floor(v - pad), max: Math.ceil(v + pad) });

module.exports = { bosuLeg, fitArmFrom, pushAny, kneelBase, armByJoints, supineBase, ballRun, swingC, armGrip, armsBall, gOf, standBody, mix, samples, seq, wrapAll, standLegY, armsForward, handsBehindHead, ballProbe, meas, G, H, EQ, L };
