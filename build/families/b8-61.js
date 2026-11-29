// Family b8-61 (batch 8): builders for the package's authors. Each builder takes the meta, writes the module and runs
// its own checks (planted contacts, floor, joint limits, body vs gear, measure band). Built on hips.js (module, loop
// report, leg fits), b6-14.js (finish checks, measure fit), gear-benches.js (GHD), g3-benches.js (crossed arms, bench
// helpers) and b7-27.js (keyframes from the meta phase table).
const L = require('../lib');
const { R, V, Q, rig, r1, clone } = L;
const H = require('./hips');
const X = require('./b6-14');
const K7 = require('./b7-27');
const GB = require('./gear-benches');
const G3 = require('./g3-benches');

const dg = (v) => `≈${Math.round(v)}°`;
const { kf, finish } = K7;
const z0 = () => ({ rot: 0, flex: 0, latFlex: 0 });

/* ===================================================================================================================
   GHD (hyperextension_bench variant 'ghd', legs horizontal), arms crossed on the chest.
   - mode 'ext': prone back extension with the hips just past the round pad, soles on the foot plate (planted). oneLeg:
     only the right foot is hooked; the left leg is held lifted a little behind it (FK).
   - mode 'situp': the GHD sit-up. The bench is turned round (rotY 180, foot plate at +X); sitting on the round pad
     facing the foot plate, ankles hooked under the rollers (soles on the plate, planted), knees soft. The trunk lowers
     back to a little below horizontal and sits up past upright.
   Each key turns the trunk about the fixed hip joints (root pitch with the hip flexion) and refits the planted legs.
   The pad position is searched so the thighs (ext) or the buttocks (situp) rest on it without sinking in.
   =================================================================================================================== */
function ghd(meta, opt = {}) {
  const id = meta.exercise.id, SIT = opt.mode === 'situp', ONE = !!opt.oneLeg, STANCE = ONE ? 9 : 11;
  const rotY = SIT ? 180 : 0;
  const hb0 = GB.hyperBench({ x: 0, rotY, params: { variant: 'ghd' } });
  const feet = GB.hyperFeet(hb0, { stance: STANCE });
  const footRot = SIT ? Q.axis([0, 0, 1], 90).map((v) => +v.toFixed(6)) : feet.footRot;
  let contacts = feet.contacts.map((c) => Object.assign(c, { handRot: footRot }, SIT ? { pole: [0.2, 1, c.id === 'leg_r' ? 0.15 : -0.15] } : { pole: [0.1, -1, c.id === 'leg_r' ? 0.15 : -0.15] }));
  if (ONE) contacts = contacts.filter((c) => c.id === 'leg_r');
  const KNEE = SIT ? (opt.knee ?? 26) : 3;
  const P0 = SIT ? 90 : -90;
  let base = { root: { pos: [SIT ? -88 : 92, 95, 0], rot: { pitch: P0 } }, ch: { spine_l5: z0(), spine_t12: z0(), spine_t6: { rot: 0, flex: 2, latFlex: 0 }, neck_c7: { rot: 0, flex: 6 }, head_c1: { rot: 0, flex: 4 },
    sc_r: { protract: 6, elevate: 2 }, sc_l: { protract: 6, elevate: 2 }, hip_r: { flex: SIT ? KNEE * 0.5 : 0, abd: 2, rot: 0 }, hip_l: { flex: SIT ? KNEE * 0.5 : 0, abd: 2, rot: 0 }, knee_r: { flex: KNEE }, knee_l: { flex: KNEE }, ankle_r: { dorsi: 0 }, ankle_l: { dorsi: 0 },
    shoulder_r: { plane: 0, elev: 10, axial: 0 }, shoulder_l: { plane: 0, elev: 10, axial: 0 }, elbow_r: { flex: 10 }, elbow_l: { flex: 10 }, wrist_r: { pron: 0, flex: 0, dev: 0 }, wrist_l: { pron: 0, flex: 0, dev: 0 } } };
  // root so the ankles sit on their foot-plate targets (sit-up: the thighs level, the knees bent up between)
  base = L.solvePose(base, ['root.pos.0', 'root.pos.1', 'ch.hip_r.abd', 'ch.hip_l.abd', 'ch.ankle_r.dorsi', 'ch.ankle_l.dorsi'], [L.obj.at('ankle_r', feet.targets.r, 3), L.obj.at('ankle_l', feet.targets.l, 3)], { iters: 600 }).pose;
  base = L.solvePose(base, ['root.pos.0', 'root.pos.1', 'ch.hip_r.abd', 'ch.hip_l.abd'], [L.obj.at('ankle_r', feet.targets.r, 3), L.obj.at('ankle_l', feet.targets.l, 3)], { iters: 600 }).pose;
  base = G3.crossArms(base); const armErr = base.__err; delete base.__err; delete base.__cost;
  base.ik = ONE ? { leg_r: { target: feet.targets.r, weight: 1, handRot: footRot } } : { leg_r: { target: feet.targets.r, weight: 1 }, leg_l: { target: feet.targets.l, weight: 1 } };
  const Wb = L.fk(base, contacts), HIP = Wb.hip_r.p.slice();
  const FREE = opt.freeLift ?? 14;
  const H0 = base.ch.hip_r.flex;
  function key(h, spine = [0, 0], neck = 0) {
    const q = clone(base);
    q.ch.spine_l5 = { rot: 0, flex: r1(spine[0]), latFlex: 0 }; q.ch.spine_t12 = { rot: 0, flex: r1(spine[1]), latFlex: 0 };
    q.ch.neck_c7 = { rot: 0, flex: r1(6 + neck) };
    q.root.rot.pitch = r1(P0 - h);
    q.ch.hip_r.flex = r1(H0 + h); q.ch.hip_l.flex = r1(H0 + h);
    let s = L.solvePose(q, ['root.pos.0', 'root.pos.1'], [L.obj.at('hip_r', HIP, 3)]).pose;
    for (const sd of ONE ? ['r'] : ['r', 'l']) s = H.fitLeg(s, sd, contacts.find((c) => c.id === `leg_${sd}`), feet.targets[sd], { abd: base.ch[`hip_${sd}`].abd, rot: 0, handRot: footRot });
    if (ONE) { s.ch.hip_l = { flex: r1(s.ch.hip_r.flex - FREE), abd: 0, rot: 0 }; s.ch.knee_l = { flex: 8 }; s.ch.ankle_l = { dorsi: -25 }; }
    G3.copyArm(s, base, 'r'); G3.copyArm(s, base, 'l');
    return s;
  }
  let poses, list;
  if (SIT) {
    // h: trunk from the thigh line; negative = the trunk below horizontal (hip extension)
    const LOW = opt.low ?? -14, TOP = opt.top ?? 96;
    const KEYS = { up: [TOP, [6, 6], 10], m3: [TOP * 0.72, [10, 8], 12], m2: [TOP * 0.45, [12, 10], 14], m1: [TOP * 0.18, [8, 6], 12], flat: [0, [0, 0], 6], low: [LOW, [-6, -4], -4], lowHold: [LOW + 0.5, [-6, -4], -4], upHold: [TOP + 1, [6, 6], 10] };
    poses = {}; for (const [k, [h, sp, nk]] of Object.entries(KEYS)) poses[k] = key(h, sp, nk);
    list = [['up', 'setup', 0], ['up', 'setup', 1], ['m3', 'lower', 0.22], ['m2', 'lower', 0.45], ['m1', 'lower', 0.68], ['flat', 'lower', 0.86], ['low', 'lower', 1], ['lowHold', 'bottom', 1],
      ['flat', 'raise', 0.16], ['m1', 'raise', 0.34], ['m2', 'raise', 0.56], ['m3', 'raise', 0.78], ['up', 'raise', 1], ['upHold', 'top', 0.6], ['up', 'end']];
  } else {
    const HMAX = opt.hmax ?? 70, SP = [10, 10];
    const KEYS = { top: [0, [0, 0], 0], d1: [HMAX * 0.3, [SP[0] * 0.2, SP[1] * 0.2], 0], d2: [HMAX * 0.6, [SP[0] * 0.55, SP[1] * 0.55], 0], d3: [HMAX * 0.85, [SP[0] * 0.85, SP[1] * 0.85], 0], bottom: [HMAX, SP, 0], bottomHold: [HMAX - 1, SP, 0] };
    poses = {}; for (const [k, [h, sp, nk]] of Object.entries(KEYS)) poses[k] = key(h, sp, nk);
    list = [['top', 'setup', 0], ['top', 'lower', 0], ['d1', 'lower', 0.3], ['d2', 'lower', 0.58], ['d3', 'lower', 0.8], ['bottom', 'lower', 1], ['bottomHold', 'bottom', 1], ['d3', 'raise', 0.2], ['d2', 'raise', 0.45], ['d1', 'raise', 0.72], ['top', 'raise', 1], ['top', 'end']];
  }
  // pad search: the round pad (pad2) under the thighs just behind the hips (ext) or under the buttocks (situp)
  const SK = SIT ? /^(?!buttock_|pelvis|quad_|thigh_)/ : /^(?!quad_|thigh_|pelvis|buttock_)/;
  const Ws = Object.values(poses).map((q) => L.fk(q, contacts)), F = hb0.points.F, d = hb0.points.legDir;
  const alongH = V.dot(V.sub(HIP, F), d);
  let best = null;
  const want = SIT ? alongH - 2 : alongH - (opt.padBack ?? 26);
  for (let dd = want - (SIT ? 4 : 3); dd <= want + (SIT ? 4 : 3); dd += 1) {
    const at = (drop) => GB.hyperBench({ x: 0, rotY, params: { variant: 'ghd', padDist: r1(dd), padDrop: r1(drop) } });
    const W0 = SIT ? L.fk(poses.flat, contacts) : Ws[0];
    let lo = 0, hi = 40; for (let i = 0; i < 18; i++) { const mm = (lo + hi) / 2; if (GB.bodyClear(W0, at(mm), { skip: SK, parts: /^pad2$/ }).d < 0.2) lo = mm; else hi = mm; }
    const hb = at(hi), sink = Math.min(...Ws.map((W) => GB.bodyClear(W, hb, { skip: SK, parts: /^pad2$/ }).d));
    const score = Math.min(sink, 0) * 3 - Math.abs(dd - want) * 0.05;
    if (!best || score > best.score) best = { score, hb, sink, dd };
  }
  const hb = best.hb;
  const keyframes = kf(meta, list).filter((k, i, a) => i === 0 || k.t > a[i - 1].t);
  X.wrapPoses(poses);
  const ex = H.module_(meta, contacts, poses, keyframes);
  ex.props = [hb.prop];
  const pr = { body: { d: 1e9 }, pad: { d: 1e9 }, low: 1e9, hipDrift: 0, free: { d: 1e9 } };
  const rep = H.loopReport(ex, { planted: contacts.map((c) => c.id), probe: (W, pz, t) => {
    const b = GB.bodyClear(W, hb, { skip: /^(foot_|toe|calf_|shank_|quad_|thigh_|hand_|thumb_|buttock_|pelvis)/ }); if (b.d < pr.body.d) pr.body = Object.assign(b, { t: +t.toFixed(2) });
    const pd = GB.bodyClear(W, hb, { skip: SK, parts: /^pad2$/ }); if (pd.d < pr.pad.d) pr.pad = Object.assign(pd, { t: +t.toFixed(2) });
    if (ONE) { const fb = GB.bodyClear(W, hb, { skip: /^(?!(foot_l|calf_l|shank_l|quad_l|thigh_l))/ }); if (fb.d < pr.free.d) pr.free = fb; }
    pr.low = Math.min(pr.low, L.shapeMinY(W).y); pr.hipDrift = Math.max(pr.hipDrift, V.len(V.sub(W.hip_r.p, HIP)));
  } });
  const trunkH = (W) => Math.atan2(W.neck_c7.p[1] - W.pelvis.p[1], Math.abs(W.neck_c7.p[0] - W.pelvis.p[0])) / R.DEG;
  const set = H.setKin(ex);
  if (SIT) {
    const Wl = L.fk(poses.low, contacts), Wu = L.fk(poses.up, contacts);
    set('Hip flexion', 'setup', `${dg(poses.up.ch.hip_r.flex)} sitting up`); set('Hip flexion', 'peak', `${dg(poses.low.ch.hip_r.flex)} at the bottom (trunk ${dg(-trunkH(Wl))} below horizontal)`);
    set('Trunk', 'setup', `${dg(trunkH(Wu))} from horizontal (sitting up)`); set('Trunk', 'peak', `${dg(-trunkH(Wl))} below horizontal at the bottom`);
    set('Knees', 'setup', `${dg(poses.up.ch.knee_r.flex)}, ankles hooked under the rollers`); set('Knees', 'peak', 'Unchanged (feet planted)');
    set('Seat', 'setup', 'Buttocks on the round pad, hip joints just behind it'); set('Seat', 'peak', `Hip joints move ≤${r1(pr.hipDrift)} cm`);
    ex.checks.measure = { name: 'hipFlexion', min: Math.floor(Math.max(...Object.values(poses).map((p) => p.ch.hip_r.flex)) - 3), max: Math.ceil(Math.max(...Object.values(poses).map((p) => p.ch.hip_r.flex)) + 3) };
  } else {
    const Wt = L.fk(poses.top, contacts), Wbt = L.fk(poses.bottom, contacts);
    set('Hip flexion', 'setup', `${dg(poses.top.ch.hip_r.flex)} (body horizontal)`); set('Hip flexion', 'peak', `${dg(poses.bottom.ch.hip_r.flex)} at the bottom`);
    set('Trunk', 'setup', `${dg(trunkH(Wt))} from horizontal`); set('Trunk', 'peak', `${dg(-trunkH(Wbt))} below horizontal at the bottom`);
    set('Hip pad', 'setup', 'Upper thighs on the round pad, hip joints just past it'); set('Hip pad', 'peak', `Hip joints move ≤${r1(pr.hipDrift)} cm`);
    if (ONE) { set('Free leg', 'setup', `Left hip ${FREE}° behind the working leg, knee soft`); set('Free leg', 'peak', 'Held through the rep'); }
    ex.checks.measure = { name: 'hipFlexion', min: Math.floor(poses.bottom.ch.hip_r.flex - 3), max: Math.ceil(poses.bottom.ch.hip_r.flex + 3) };
  }
  set('Arms', 'setup', 'Crossed on the chest'); set('Arms', 'peak', 'Fixed to the chest through the rep');
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify({ params: hb.prop.params, armErr, slide: rep.slide, body: pr.body, pad: pr.pad, free: pr.free, low: r1(pr.low), hipDrift: r1(pr.hipDrift), knee: rep.kneeR, measure: ex.checks.measure })}`);
  finish(ex, id, rep, [[armErr < 1, 'arms'], [pr.body.d >= -1, `body into the GHD ${JSON.stringify(pr.body)}`], [pr.pad.d >= -1.5, `sinks into the pad ${JSON.stringify(pr.pad)}`], [pr.low >= 1, 'near the floor'], [pr.hipDrift < 1, 'hips move'], [!ONE || pr.free.d > 0.5, `free leg on the bench ${JSON.stringify(pr.free)}`]]);
  return ex;
}

/* ===================================================================================================================
   Lying neck extension: prone along a flat bench (long pad, so the legs lie on it too), the bench ending at the upper
   chest so the head and neck are free past its end (+X). Hands hold the sides of the pad. The head lowers toward the
   floor (neck flexion) and lifts back up past level (extension), split between the C7 and C1 channels. As
   g3-benches.neckFlexion, face down.
   =================================================================================================================== */
const D = require('./dumbbell');
const M4 = require('./b4-core2');
const T3b = require('./b3-triceps');
const BENCH_H = 45, BENCH_W = 30;
function neckExt(meta, opt = {}) {
  const id = meta.exercise.id;
  let p = { root: { pos: [0, 60, 0], rot: { pitch: -90 } }, ch: { spine_l5: z0(), spine_t12: z0(), spine_t6: z0(), neck_c7: { rot: 0, flex: 0 }, head_c1: { rot: 0, flex: 0 }, sc_r: { protract: 4, elevate: 2 }, sc_l: { protract: 4, elevate: 2 },
    hip_r: { flex: 0, abd: 3, rot: 0 }, hip_l: { flex: 0, abd: 3, rot: 0 }, knee_r: { flex: 4 }, knee_l: { flex: 4 }, ankle_r: { dorsi: -40 }, ankle_l: { dorsi: -40 } } };
  const ids = ['chest', 'ribcage', 'abdomen', 'pelvis', 'quad_r', 'quad_l'];
  p = L.solvePose(p, ['root.pos.1'], [(W) => [(Math.min(...ids.map((sid) => M4.bottomOf(W, sid))) - BENCH_H - 0.2) * 3]]).pose;
  const W0 = L.fk(p), EDGE = r1(W0.shoulder_r.p[0] - (opt.edge ?? 9)); // the pad ends at the upper chest, a little behind the shoulders
  const toeX = Math.min(W0.toe_r.p[0], W0.ankle_r.p[0]) - 6;
  const b = { x0: toeX, x1: EDGE };
  const bench = D.bench({ x: b.x1 - 20, seat: 40, height: BENCH_H, width: BENCH_W, angle: 0, back: b.x1 - b.x0 - 40 });
  // hands round the side edges of the pad beside the chest: palms in, fingers down
  const g = [r1(W0.shoulder_r.p[0] - 16), BENCH_H - 2.5, BENCH_W / 2 + 1.8];
  p = G3.armsAt(p, { g, palm: [0, 0, -1], thumb: [1, 0, 0] }, { g: G3.mz(g), palm: [0, 0, 1], thumb: [1, 0, 0] }); const armErr = p.__err; delete p.__err; delete p.__cost;
  const NF = opt.flex ?? 44, NE = opt.ext ?? -34;
  const key = (tot) => { const q = clone(p); q.ch.neck_c7 = { rot: 0, flex: r1(tot * 0.6) }; q.ch.head_c1 = { rot: 0, flex: r1(Math.max(-28, Math.min(28, tot * 0.4))) }; return q; };
  const FS = [0, 0.25, 0.5, 0.75, 1], names = FS.map((f, i) => `k${i}`), poses = {};
  FS.forEach((f, i) => { poses[names[i]] = key(NF + (NE - NF) * f); });
  const kfl = G3.kfDownUp(meta, names, FS, { down: 'raise', bottom: 'top', up: 'lower' }).map(([pose, t]) => ({ t, pose }));
  const ex = H.module_(meta, [], poses, kfl);
  ex.props = [bench.prop];
  const box = { center: [(b.x0 + b.x1) / 2, 0, 0], size: [b.x1 - b.x0, BENCH_H, BENCH_W] }, pr = { head: 1e9, body: [1e9, -1e9], floor: 1e9 };
  const rep = H.loopReport(ex, { probe: (W) => {
    const ob = T3b.bodyOverBox(W, box, /^(?!head$|jaw$|neck$|hair$)/); pr.head = Math.min(pr.head, ob.d);
    const tr = Math.min(...['chest', 'ribcage', 'pelvis'].map((sid) => M4.bottomOf(W, sid))) - BENCH_H; pr.body = [Math.min(pr.body[0], tr), Math.max(pr.body[1], tr)];
    pr.floor = Math.min(pr.floor, L.shapeMinY(W).y);
  } });
  const set = H.setKin(ex);
  set('Neck extension', 'setup', `${dg(NF)} of flexion (head lowered toward the floor)`); set('Neck extension', 'peak', `${dg(-NE)} of extension (head lifted past level)`);
  set('Head support', 'setup', 'Head and neck past the end of the bench, chest on the pad'); set('Head support', 'peak', 'Only the head and neck move');
  G3.setMeasure(ex, 'trunkFlexion');
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify({ armErr, edge: EDGE, headBench: r1(pr.head), body: pr.body.map(r1), floor: r1(pr.floor) })}`);
  finish(ex, id, rep, [[armErr < 1, 'hands off the bench'], [pr.head > -0.5, `head into the bench ${r1(pr.head)}`], [pr.body[0] > -1 && pr.body[0] < 1.5, `body not on the pad ${pr.body}`], [pr.floor > 1, 'head near the floor']]);
  return ex;
}

/* ===================================================================================================================
   Prone flutter kick with the hands under the head: lying face down (b6-16 proneLie), both palms flat on the mat under
   the forehead, fingers pointing in, elbows out to the sides on the mat (planted arm contacts); the forehead rests on the
   backs of the hands. Both straight legs lift a few cm and flutter in small alternating beats (hip extension), then
   lower (b7-27 proneLegs 'swim' timing).
   =================================================================================================================== */
function proneHandsUnderHead() {
  const HB = require('./b6-16');
  let lie = HB.proneLie({ neck: -10 });
  const W0 = L.fk(lie), HD = W0.head_c1.p;
  const rotR = Q.mul(Q.axis([0, 1, 0], 90), L.handContact('r').handRot).map((v) => +v.toFixed(6)), rotL = Q.mul(Q.axis([0, 1, 0], -90), L.handContact('l').handRot).map((v) => +v.toFixed(6));
  const contacts = [Object.assign(L.handContact('r'), { label: 'Right hand (under the forehead)', pole: [0, 1, 1], handRot: rotR }), Object.assign(L.handContact('l'), { label: 'Left hand (under the forehead)', pole: [0, 1, -1], handRot: rotL })];
  const WX = r1(HD[0] + 6), WZ = 15;
  const tgt = { r: [WX, 2.6, WZ], l: [WX, 2.6, -WZ] };
  const GUESS = [{ shoulder_r: { plane: 60, elev: 100, axial: 60 }, elbow_r: { flex: 120 }, wrist_r: { pron: 0, flex: 0, dev: 0 } }, { shoulder_r: { plane: 40, elev: 90, axial: 90 }, elbow_r: { flex: 110 }, wrist_r: { pron: 0, flex: 0, dev: 0 } }];
  const mir = (g) => Object.fromEntries(Object.entries(g).map(([k, v]) => [k.replace(/_r$/, '_l'), v]));
  let q = clone(lie);
  q.ch.sc_r = { protract: 6, elevate: 6 }; q.ch.sc_l = { protract: 6, elevate: 6 };
  for (const sd of ['r', 'l']) { q = H.fitArm(q, sd, contacts.find((c) => c.id === `arm_${sd}`), tgt[sd], sd === 'r' ? GUESS : GUESS.map(mir)); delete q.__cost; }
  q.ik = { arm_r: { target: tgt.r, weight: 1 }, arm_l: { target: tgt.l, weight: 1 } };
  // head: the forehead rests on the backs of the hands
  const handTop = (W) => Math.max(...['hand_r', 'hand_l'].map((sid) => { const g = R.shapeWorld(W, rig.shapes.find((x) => x.id === sid)); return g.kind === 'capsule' ? Math.max(g.a[1] + g.r[0], g.b[1] + g.r[1]) : g.c[1] + Math.hypot(g.axes[0][1], g.axes[1][1], g.axes[2][1]); }));
  const Wq = L.fk(q, contacts), top = handTop(Wq);
  const headLow = (W) => H.bottomOf(W, 'head');
  q = L.solvePose(q, ['ch.neck_c7.flex', 'ch.head_c1.flex'], [(W) => [(headLow(W) - top - 0.3) * 3], (W, p) => [(p.ch.head_c1.flex - p.ch.neck_c7.flex * 0.5) * 0.05]]).pose;
  for (const j of ['neck_c7', 'head_c1']) q.ch[j].flex = r1(q.ch[j].flex);
  return { pose: q, contacts, handTop: top };
}
function proneFlutterHands(meta) {
  const id = meta.exercise.id, B = proneHandsUnderHead(), base = B.pose, H0 = base.ch.hip_r.flex, K0 = base.ch.knee_r.flex, A0 = base.ch.ankle_r.dorsi;
  const legSet = (p, sd, hip, knee, dorsi) => { p.ch[`hip_${sd}`] = { flex: r1(hip), abd: p.ch[`hip_${sd}`].abd, rot: 0 }; p.ch[`knee_${sd}`] = { flex: r1(knee) }; p.ch[`ankle_${sd}`] = { dorsi: r1(dorsi) }; return p; };
  const at = (hr, hl) => { const p = clone(base); legSet(p, 'r', hr, hr < H0 - 0.5 ? 1 : K0, A0); legSet(p, 'l', hl, hl < H0 - 0.5 ? 1 : K0, A0); return p; };
  const HOV = H0 - 6, AMP = 4;
  const poses = { rest: at(H0, H0), hover: at(HOV, HOV), a: at(HOV - AMP, HOV + AMP), b: at(HOV + AMP, HOV - AMP) };
  const list = [['rest', 'setup', 0], ['rest', 'setup', 1], ['hover', 'lift', 1]];
  const n = 16; for (let i = 1; i <= n; i++) list.push([i === n ? 'hover' : (i % 2 ? 'a' : 'b'), 'kick', i / n]);
  list.push(['rest', 'lower', 1], ['rest', 'end']);
  const keyframes = kf(meta, list);
  X.wrapPoses(poses);
  const ex = H.module_(meta, B.contacts, poses, keyframes); ex.props = [K7.MAT(10, 200)];
  let footMax = -1e9, pelvisMove = 0; const Wr = L.fk(poses.rest, B.contacts);
  const rep = H.loopReport(ex, { planted: ['arm_r', 'arm_l'], probe: (W) => { footMax = Math.max(footMax, W.ankle_r.p[1] - Wr.ankle_r.p[1]); pelvisMove = Math.max(pelvisMove, V.len(V.sub(W.pelvis.p, Wr.pelvis.p))); } });
  const set = H.setKin(ex);
  set('Hip extension', 'setup', `Hips ${dg(H0)} (lying), legs hover at ${dg(H0 - HOV)} of extension`); set('Hip extension', 'peak', `Kicks between ${dg(H0 - poses.a.ch.hip_l.flex)} and ${dg(H0 - poses.a.ch.hip_r.flex)} past the lying angle`);
  set('Knee', 'setup', dg(K0)); set('Knee', 'peak', `${dg(poses.a.ch.knee_r.flex)} (straight)`);
  set('Kick amplitude', 'setup', 'Feet together on the mat'); set('Kick amplitude', 'peak', `Ankles up to ${r1(footMax)} cm above the resting position`);
  set('Head and hands', 'setup', 'Forehead resting on the backs of the hands, elbows out on the mat'); set('Head and hands', 'peak', `Unchanged (pelvis moves ${r1(pelvisMove)} cm)`);
  set('Tempo', 'setup', 'Lying 0.8 s, 0.6 s to lift'); set('Tempo', 'peak', '16 beats in 4 s (2 kicks per second each leg)');
  const m = X.fitMeasure(ex, 'hipFlexion', 2);
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify(rep)} footMax ${r1(footMax)} pelvis ${r1(pelvisMove)} measure ${m.toFixed(1)} neck ${base.ch.neck_c7.flex}/${base.ch.head_c1.flex}`);
  finish(ex, id, rep, [[rep.floor > -0.5, 'below the floor']]);
  return ex;
}

/* ===================================================================================================================
   Elbow lift (reverse push-up): supine on a mat, knees bent with the feet flat (core-a lie + plantFeet, planted feet),
   upper arms on the mat out from the sides with the elbows bent 90 degrees and the forearms pointing up. Pressing the
   elbows down lifts the upper back and chest off the mat: each key turns the trunk up about the fixed hip joints (root
   pitch) with some thoracic extension, solved so the shoulders stay one upper-arm length from the fixed elbow points
   (the elbows do not slide); the arms are refitted to the elbow points with the forearms vertical. Pelvis stays down.
   =================================================================================================================== */
function elbowLift(meta, opt = {}) {
  const CA = require('./core-a');
  const id = meta.exercise.id;
  const lie0 = CA.lie({ kneeFlex: 90 });
  const Fp = CA.plantFeet(lie0.pose, 90);
  const contacts = Fp.contacts;
  let base = clone(Fp.pose);
  const W0 = L.fk(base, contacts), HIP = W0.hip_r.p.slice(), P0 = base.root.rot.pitch;
  const S0 = W0.shoulder_r.p, EY = opt.elbowY ?? 4.2, ABD = (opt.abd ?? 80) * R.DEG;
  const hz = Math.sqrt(Math.max(1, L.UA ** 2 - (S0[1] - EY) ** 2));
  const E = { r: [r1(S0[0] + hz * Math.cos(ABD)), EY, r1(S0[2] + hz * Math.sin(ABD))] }; E.l = [E.r[0], EY, -E.r[2]];
  const armFit = (q) => {
    for (const sd of ['r', 'l']) {
      const paths = [`ch.shoulder_${sd}.plane`, `ch.shoulder_${sd}.elev`, `ch.shoulder_${sd}.axial`];
      q.ch[`elbow_${sd}`] = { flex: 90 }; q.ch[`wrist_${sd}`] = { pron: 0, flex: 0, dev: 0 };
      let best = null;
      for (const g of [{ plane: 20, elev: 40, axial: 0 }, { plane: -20, elev: 40, axial: 60 }, { plane: 40, elev: 60, axial: -60 }]) {
        const q0 = clone(q); q0.ch[`shoulder_${sd}`] = clone(g);
        const r = L.solvePose(q0, paths, [L.obj.at(`elbow_${sd}`, E[sd], 4), (W) => { const d = V.norm(V.sub(W[`wrist_${sd}`].p, W[`elbow_${sd}`].p)); return [(d[0]) * 3, (d[1] - 1) * 3, d[2] * 3]; }], { iters: 300 });
        if (!best || r.cost < best.cost) best = r;
      }
      q = best.pose; q.__err = Math.max(q.__err || 0, V.len(V.sub(L.fk(q, contacts)[`elbow_${sd}`].p, E[sd])));
    }
    return q;
  };
  base = armFit(base); const armErr0 = base.__err; delete base.__err;
  const T60 = L.fk(base, contacts).spine_t6.p[1];
  const T12 = base.ch.spine_t12.flex, T6 = base.ch.spine_t6.flex, HT = opt.lift ?? 8;
  function key(h) {
    let q = clone(base);
    // thoracic extension grows with the lift; root pitch about the fixed hips and shoulder-blade retraction (both
    // sides alike) are solved so the shoulders stay one upper-arm length from the elbow points and T6 rises h
    const e = h * (opt.extPerCm ?? 0.8);
    q.ch.spine_t12 = Object.assign({}, q.ch.spine_t12, { flex: r1(T12 - e * 0.6) }); q.ch.spine_t6 = Object.assign({}, q.ch.spine_t6, { flex: r1(T6 - e * 0.4) });
    const tie = (W, p) => [(p.ch.sc_l.protract - p.ch.sc_r.protract) * 2, (p.ch.sc_l.elevate - p.ch.sc_r.elevate) * 2, Math.max(0, -24 - p.ch.sc_r.protract) * 5, p.ch.sc_r.elevate * 0.05];
    const r = L.solvePose(q, ['root.pos.0', 'root.pos.1', 'root.rot.pitch', 'ch.sc_r.protract', 'ch.sc_l.protract', 'ch.sc_r.elevate', 'ch.sc_l.elevate'], [L.obj.at('hip_r', HIP, 4),
      (W) => [(V.len(V.sub(W.shoulder_r.p, E.r)) - L.UA) * 3, (V.len(V.sub(W.shoulder_l.p, E.l)) - L.UA) * 3, (W.spine_t6.p[1] - T60 - h) * 2], tie], { iters: 500 });
    q = r.pose; q.__e = e;
    for (const sd of ['r', 'l']) q.ch[`sc_${sd}`] = { protract: r1(q.ch[`sc_${sd}`].protract), elevate: r1(q.ch[`sc_${sd}`].elevate) };
    if (process.env.DBG2) console.log(h, r1(r.cost * 1000) / 1000, q.root.rot.pitch, JSON.stringify(q.ch.sc_r));
    for (const sd of ['r', 'l']) q = H.fitLeg(q, sd, contacts.find((c) => c.id === `leg_${sd}`), Fp.targets[sd], { abd: base.ch[`hip_${sd}`].abd, rot: base.ch[`hip_${sd}`].rot, handRot: contacts.find((c) => c.id === `leg_${sd}`).handRot });
    // neck: keep the head in line, a little chin tuck as the chest lifts
    q.ch.neck_c7 = { rot: 0, flex: r1(base.ch.neck_c7.flex + h * 0.4) };
    const ee = q.__e; delete q.__e;
    q = armFit(q);
    q.ik = clone(base.ik);
    for (const j of Object.keys(q.root.pos)) q.root.pos[j] = r1(q.root.pos[j]);
    q.root.rot.pitch = r1(q.root.rot.pitch);
    return q;
  }
  const FS = [0, 0.25, 0.5, 0.75, 1], names = FS.map((f, i) => `k${i}`), poses = {};
  let armErr = armErr0;
  FS.forEach((f, i) => { const q = key(HT * f); armErr = Math.max(armErr, q.__err || 0); delete q.__err; poses[names[i]] = q; });
  poses.hold = key(HT + 0.4); armErr = Math.max(armErr, poses.hold.__err || 0); delete poses.hold.__err;
  const kfl = G3.kfDownUp(meta, names, FS, { down: 'lift', bottom: 'top', up: 'lower' }).map(([pose, t]) => ({ t, pose }));
  const ph = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, p]));
  for (const k of kfl) if (k.pose === 'k4' && Math.abs(k.t - ph.top.end) < 1e-3) k.pose = 'hold';
  X.wrapPoses(poses);
  const ex = H.module_(meta, contacts, poses, kfl); ex.props = [K7.MAT(-5, 190)];
  const pr = { elbow: 0, pelvis: [1e9, -1e9] };
  const rep = H.loopReport(ex, { planted: ['leg_r', 'leg_l'], probe: (W) => { for (const sd of ['r', 'l']) pr.elbow = Math.max(pr.elbow, V.len(V.sub(W[`elbow_${sd}`].p, E[sd]))); const b = H.bottomOf(W, 'buttock_r'); pr.pelvis = [Math.min(pr.pelvis[0], b), Math.max(pr.pelvis[1], b)]; } });
  const W4 = L.fk(poses.k4, contacts), Wz = L.fk(poses.k0, contacts);
  const trunkUp = (W) => Math.atan2(W.neck_c7.p[1] - W.pelvis.p[1], Math.abs(W.neck_c7.p[0] - W.pelvis.p[0])) / R.DEG;
  const set = H.setKin(ex);
  set('Upper back lift', 'setup', 'Upper back on the mat'); set('Upper back lift', 'peak', `Upper back (T6) ${r1(W4.spine_t6.p[1] - Wz.spine_t6.p[1])} cm off its resting height; trunk ${dg(trunkUp(W4))} up from the floor (from ${dg(trunkUp(Wz))})`);
  set('Elbows', 'setup', `Bent 90°, upper arms ${opt.abd ?? 80}° out from the sides, forearms up`); set('Elbows', 'peak', `Pressed into the mat; elbow points move ≤${r1(pr.elbow)} cm`);
  set('Thoracic extension', 'setup', `${dg(-(base.ch.spine_t12.flex + base.ch.spine_t6.flex))}`); set('Thoracic extension', 'peak', `${dg(-(poses.k4.ch.spine_t12.flex + poses.k4.ch.spine_t6.flex))} (chest proud)`);
  set('Pelvis', 'setup', 'On the mat, knees bent, feet flat'); set('Pelvis', 'peak', `Stays down (buttock ${r1(pr.pelvis[0])} to ${r1(pr.pelvis[1])} cm)`);
  ex.checks.measure = { name: 'trunkFlexion', min: 0, max: 0 }; G3.setMeasure(ex, 'trunkFlexion');
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify({ E, armErr: r1(armErr), elbowMove: r1(pr.elbow), pelvis: pr.pelvis.map(r1), slide: rep.slide, floor: rep.floor, t12: poses.k4.ch.spine_t12.flex, pitch: [poses.k0.root.rot.pitch, poses.k4.root.rot.pitch], measure: ex.checks.measure })}`);
  finish(ex, id, rep, [[armErr < 1.6, `elbows off their points ${r1(armErr)}`], [pr.elbow < 1.6, `elbows slide ${r1(pr.elbow)}`], [pr.pelvis[1] < 2, 'pelvis lifts'], [rep.floor > -0.5, 'below the floor']]);
  return ex;
}

/* ===================================================================================================================
   Plank with stepping feet, each foot with its own x and z (b7-22 plankWalk / walkSeq, generalised: stances
   [xr, xl, hip, zr, zl]; a step changes one foot in x and / or z).
   =================================================================================================================== */
const PU = require('./push');

function plankWalk2({ handY = 0, handX = 0, handZ = 22, footZ = 9, footTilt = 0, flarePole = [-1, 0.25, 0.75] } = {}) {
  const M = PU.makePush({ handY, handZ, ankleZ: footZ, flarePole, footTilt });
  const PALM = M.PALM, contacts = M.contacts;
  const WR = [handX, r1(handY + PALM), handZ], WL = [handX, r1(handY + PALM), -handZ];
  const legLen = (kf) => { const a = V.len(rig.byId.knee_r.offset), b = V.len(rig.byId.ankle_r.offset); return Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(kf * R.DEG)); };
  const LEG_D = legLen(PU.LEG_KNEE);
  const trunkDir = (W) => V.norm(V.sub(W.neck_c7.p, W.pelvis.p));
  const sag = (a, b) => Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) / R.DEG;
  const W0 = L.fk(M.base), BEND0 = sag(V.sub(W0.hip_l.p, W0.ankle_l.p), trunkDir(W0));
  const ank = (x, s, z = footZ) => [r1(x), M.AR[1], s === 'r' ? z : -z];
  const legOf = (s) => contacts.find((c) => c.id === `leg_${s}`), armOf = (s) => contacts.find((c) => c.id === `arm_${s}`);
  const bendOf = (W) => sag(V.sub(V.scale(V.add(W.hip_l.p, W.hip_r.p), 0.5), V.scale(V.add(W.ankle_l.p, W.ankle_r.p), 0.5)), trunkDir(W)) - BEND0;
  // hip: hip flexion (deg) of the legs as channels (0 = plank line, + = pike); the root is solved so the FK ankles land on
  // their points and the arms reach with armD; then the legs and arms are fitted to the IK targets
  function stance(xr, xl, { zr = footZ, zl = footZ, hip = 0, knee = PU.LEG_KNEE, armD = L.reach(8), sc = { protract: 8, elevate: 0 }, neck = [1, 1], guess = null, nearW = 0, nearSlack = 4 } = {}) {
    const opt2 = { nearW, nearSlack };
    const AR = ank(xr, 'r', zr), AL = ank(xl, 'l', zl);
    const p = clone(M.base);
    p.ch.sc_r = clone(sc); p.ch.sc_l = clone(sc); p.ch.neck_c7 = { rot: 0, flex: neck[0] }; p.ch.head_c1 = { rot: 0, flex: neck[1] };
    const HZ0 = Math.abs(W0.hip_r.p[2]);
    for (const s of ['r', 'l']) { const z = s === 'r' ? zr : zl, abd = Math.asin(Math.max(-1, Math.min(1, (z - HZ0) / LEG_D))) / R.DEG; p.ch[`hip_${s}`] = { flex: hip, abd: r1(abd), rot: 0 }; p.ch[`knee_${s}`] = { flex: knee }; }
    if (guess) { p.root = clone(guess.root); } else { p.root.pos = [p.root.pos[0], p.root.pos[1] + handY * 0.8 + hip * 0.4, 0]; p.root.rot.pitch = p.root.rot.pitch + handY * 0.5 + hip * 0.5; }
    const objs = [(W) => [(W.ankle_r.p[0] - AR[0]) * 3, (W.ankle_r.p[1] - AR[1]) * 3, (W.ankle_l.p[0] - AL[0]) * 3, (W.ankle_l.p[1] - AL[1]) * 3], (W) => [(V.len(V.sub(W.shoulder_r.p, WR)) - armD) * 4], (W, q) => [((q.ch.hip_r.flex + q.ch.hip_l.flex) / 2 - hip) * 0.04]];
    // symmetric solve with both feet at their mean x; a staggered stance gets softer knees (slack) so each leg's IK then
    // reaches its own point
    const xm = (AR[0] + AL[0]) / 2, stag = Math.abs(AR[0] - AL[0]) > 0.5;
    // the shoulders above the hands (not level with them, arms reaching forward): solved first with a guide on the
    // shoulder height, then without it from there
    const up = (W) => [(W.shoulder_r.p[1] - (WR[1] + armD * 0.8)) * 0.5];
    const objs1 = [(W) => [(W.ankle_r.p[0] - xm) * 3, (W.ankle_r.p[1] - AR[1]) * 3], objs[1]];
    let sol = L.solvePose(p, ['root.pos.0', 'root.pos.1', 'root.rot.pitch'], objs1.concat([up]), { iters: 500 });
    sol = L.solvePose(sol.pose, ['root.pos.0', 'root.pos.1', 'root.rot.pitch'], objs1, { iters: 500 });
    if (stag) { // both legs within reach: the leg to the farther point straight (soft knee), the other bends a little
      const r0 = clone(sol.pose.root), far = Math.abs(AR[0]) > Math.abs(AL[0]) ? 'r' : 'l', T = far === 'r' ? AR : AL;
      const near = far === 'r' ? 'l' : 'r', Tn = far === 'r' ? AL : AR;
      const o2 = [(W) => [(V.len(V.sub(W[`hip_${far}`].p, T)) - LEG_D + 0.3) * 4, (V.len(V.sub(W[`hip_${near}`].p, Tn)) - LEG_D + (opt2.nearSlack ?? 4)) * (opt2.nearW ?? 0)], objs[1], (W, q) => [(q.root.rot.pitch - r0.rot.pitch) * 0.3, (q.root.pos[0] - r0.pos[0]) * 0.2, (q.root.rot.yaw || 0) * 0.05, (q.root.rot.roll || 0) * 0.05]];
      const paths = ['root.pos.0', 'root.pos.1', 'root.rot.pitch'].concat(opt2.nearW ? ['root.rot.yaw', 'root.rot.roll'] : []);
      if (opt2.nearW) { sol.pose.root.rot.yaw = 0; sol.pose.root.rot.roll = 0; }
      sol = L.solvePose(sol.pose, paths, o2, { iters: 500 });
    }
    let q = sol.pose; q.__solve = sol.cost;
    q.ik = { arm_r: { target: WR, weight: 1 }, arm_l: { target: WL, weight: 1 }, leg_r: { target: AR, weight: 1, handRot: M.footQ.r }, leg_l: { target: AL, weight: 1, handRot: M.footQ.l } };
    const cost = q.__solve; delete q.__solve;
    for (const s of ['r', 'l']) { q = H.fitLeg(q, s, legOf(s), s === 'r' ? AR : AL, { handRot: M.footQ[s] }); delete q.__cost; q = H.fitArm(q, s, armOf(s), s === 'r' ? WR : WL, [{ [`shoulder_${s}`]: { plane: 90, elev: 80, axial: 0 }, [`elbow_${s}`]: { flex: 8 } }]); delete q.__cost; }
    for (const j of Object.keys(q.ch)) for (const c in q.ch[j]) q.ch[j][c] = r1(L.wrap(q.ch[j][c]));
    q.__solveCost = cost;
    return q;
  }
  // released key between stances a and b for leg s: average body, leg s lifted (channels toward the lifted midpoint)
  function lifted(a, b, s, lift = 7) {
    const p = clone(a);
    p.root.pos = a.root.pos.map((v, i) => r1((v + b.root.pos[i]) / 2)); p.root.rot = { pitch: r1((a.root.rot.pitch + b.root.rot.pitch) / 2), yaw: 0, roll: 0 };
    const o = s === 'r' ? 'l' : 'r';
    const A = a.ik[`leg_${s}`].target, Bt = b.ik[`leg_${s}`].target, mid = [r1((A[0] + Bt[0]) / 2), r1(A[1] + lift), r1((A[2] + Bt[2]) / 2)];
    let q = H.fitLeg(p, s, legOf(s), mid, { handRot: M.footQ[s] }); delete q.__cost;
    q = H.fitLeg(q, o, legOf(o), q.ik[`leg_${o}`].target, { handRot: M.footQ[o] }); delete q.__cost;
    for (const sd of ['r', 'l']) { q = H.fitArm(q, sd, armOf(sd), sd === 'r' ? WR : WL, [{ [`shoulder_${sd}`]: clone(q.ch[`shoulder_${sd}`]), [`elbow_${sd}`]: clone(q.ch[`elbow_${sd}`]) }]); delete q.__cost; }
    for (const j of Object.keys(q.ch)) for (const c in q.ch[j]) q.ch[j][c] = r1(L.wrap(q.ch[j][c]));
    const q1 = clone(q); q1.ik[`leg_${s}`] = Object.assign({}, a.ik[`leg_${s}`], { weight: 0 });
    const q2 = clone(q); q2.ik[`leg_${s}`] = Object.assign({}, b.ik[`leg_${s}`], { weight: 0 });
    return [q1, q2];
  }
  return { M, contacts, WR, WL, stance, lifted, ank, bendOf, footQ: M.footQ, LEG_D };
}
function walkSeq2(P, stances, t0, dt, prefix, opt = {}) {
  const poses = {}, keyframes = [];
  const S = stances.map(([xr, xl, hip, zr, zl], i) => { const q = P.stance(xr, xl, Object.assign({ hip, zr: zr ?? undefined, zl: zl ?? undefined }, opt)); delete q.__solveCost; poses[`${prefix}s${i}`] = q; return q; });
  keyframes.push({ t: +t0.toFixed(3), pose: `${prefix}s0` });
  for (let i = 1; i < S.length; i++) {
    const a = stances[i - 1], b = stances[i], side = a[0] !== b[0] || (a[3] ?? 0) !== (b[3] ?? 0) ? 'r' : 'l', t = t0 + dt * (i - 1);
    const [q1, q2] = P.lifted(S[i - 1], S[i], side);
    poses[`${prefix}u${i}`] = q1; poses[`${prefix}v${i}`] = q2;
    keyframes.push({ t: +(t + dt * 0.45).toFixed(3), pose: `${prefix}u${i}` }, { t: +(t + dt * 0.5).toFixed(3), pose: `${prefix}v${i}` }, { t: +(t + dt).toFixed(3), pose: `${prefix}s${i}` });
  }
  return { poses, keyframes, end: t0 + dt * (S.length - 1) };
}

/* ===================================================================================================================
   Forearm plank with a hip twist (b6-18 forearmPlank: forearms and balls of the feet planted). Each key turns the pelvis
   about the body's long axis (shoulders to the balls of the feet) by `a` degrees, the spine counter-rotating so the
   chest stays nearly square to the floor; the hips drop a little toward the turned side. Arms and legs are refitted to
   their planted targets (prone.js fitAll).
   =================================================================================================================== */
function eulerOf(q) {
  const ex = Q.rot(q, [1, 0, 0]), b = Math.asin(Math.max(-1, Math.min(1, ex[1]))), a = Math.atan2(-ex[2], ex[0]);
  const qi = Q.conj(Q.mul(Q.axis([0, 1, 0], a / R.DEG), Q.axis([0, 0, 1], b / R.DEG))), ey = Q.rot(Q.mul(qi, q), [0, 1, 0]);
  return { yaw: r1(a / R.DEG), pitch: r1(b / R.DEG), roll: r1(Math.atan2(ey[2], ey[1]) / R.DEG) };
}
function plankTwist(meta, opt = {}) {
  const BP = require('./b6-18'), P = require('./prone'), BF = require('./b4-floorpush');
  const id = meta.exercise.id, FP = BP.forearmPlank(), contacts = FP.contacts;
  const top = P.fitAll(clone(FP.plank0), contacts); top.root.rot = Object.assign({ yaw: 0, roll: 0 }, top.root.rot);
  const Wt = L.fk(top, contacts);
  const mid = (a, b) => V.scale(V.add(a, b), 0.5);
  const S = mid(Wt.shoulder_r.p, Wt.shoulder_l.p), Fb = mid(BF.lowPoint(R.shapeWorld(Wt, BF.shapeOf('foot_r'))), BF.lowPoint(R.shapeWorld(Wt, BF.shapeOf('foot_l'))));
  const AX = V.norm(V.sub(Fb, S)), Pp = Wt.pelvis.p, O = V.add(S, V.scale(AX, V.dot(V.sub(Pp, S), AX)));
  const LMAX = V.len(rig.byId.knee_r.offset) + V.len(rig.byId.ankle_r.offset) - 1.2;
  const TW = opt.twist ?? 36, DROP = opt.drop ?? 5;
  function key(a) {
    const qr = Q.axis(AX, a), q = clone(top);
    q.root.pos = V.add(O, Q.rot(qr, V.sub(top.root.pos, O))).map(r1);
    q.root.pos[1] = r1(q.root.pos[1] - DROP * Math.abs(a) / TW);
    Object.assign(q.root.rot, eulerOf(Q.mul(qr, Wt.pelvis.q)));
    const c = -a; // counter-rotation up the spine (signs follow the rig: + rot turns the upper body the same way as the root roll)
    q.ch.spine_l5 = Object.assign({}, q.ch.spine_l5, { rot: r1(Math.max(-6, Math.min(6, c * 0.12))) });
    q.ch.spine_t12 = Object.assign({}, q.ch.spine_t12, { rot: r1(c * 0.45) });
    q.ch.spine_t6 = Object.assign({}, q.ch.spine_t6, { rot: r1(c * 0.43) });
    // keep the shoulder girdle where it was (the spine's twist axis is not the body line): small root shift
    const q2 = clone(q); delete q2.ik;
    const sol = L.solvePose(q2, ['root.pos.0', 'root.pos.1', 'root.pos.2'], [(W) => { const d = V.sub(mid(W.shoulder_r.p, W.shoulder_l.p), S); return [d[0] * 0.5, d[1] * 3, d[2] * 3]; }, (W, pp) => [(pp.root.pos[1] - (q.root.pos[1])) * 0.02], (W) => ['r', 'l'].map((sd) => Math.max(0, V.len(V.sub(W[`hip_${sd}`].p, top.ik[`leg_${sd}`].target)) - LMAX) * 6)], { iters: 200 }).pose;
    q.root.pos = sol.root.pos.map(r1);
    return P.fitAll(q, contacts);
  }
  // sign of the counter-rotation: pick the one that keeps the shoulder line level
  const shTilt = (q) => { const W = L.fk(q, contacts); return Math.abs(W.shoulder_r.p[1] - W.shoulder_l.p[1]); };
  let poses = { top };
  const probe = key(TW);
  const flip = false;
  const keyS = (a) => { const q = key(a); if (flip) { for (const j of ['spine_l5', 'spine_t12', 'spine_t6']) q.ch[j].rot = -q.ch[j].rot; return P.fitAll(q, contacts); } return q; };
  // dense keys (every TW / N degrees): the root Euler angles sit near the pitch gimbal, so keys must be close together
  const N = 8, list = [['top', 'setup', 0], ['top', 'setup', 1]];
  for (const [sd, sg] of [['R', 1], ['L', -1]]) {
    for (let i = 1; i <= N; i++) { poses[`${sd}${i}`] = keyS(sg * TW * i / N); list.push([`${sd}${i}`, `twist${sd}`, i / N]); }
    poses[`${sd}h`] = keyS(sg * TW * 1.03); list.push([`${sd}h`, `hold${sd}`, 0.6]);
    for (let i = N - 1; i >= 1; i--) list.push([`${sd}${i}`, sd === 'R' ? 'back1' : 'back2', (N - i) / N]);
    list.push(['top', sd === 'R' ? 'back1' : 'back2', 1]);
  }
  list.push(['top', 'end']);
  const keyframes = kf(meta, list);
  for (const p of Object.values(poses)) p.root.rot = Object.assign({ yaw: 0, roll: 0 }, p.root.rot);
  X.wrapPoses(poses);
  const ex = H.module_(meta, contacts, poses, keyframes); ex.props = [K7.MAT(-10, 200)];
  const rep = H.loopReport(ex, { planted: ['arm_r', 'arm_l', 'leg_r', 'leg_l'] });
  const W2 = L.fk(poses[`R${N}`], contacts);
  const hipTilt = (W) => Math.atan2(W.hip_r.p[1] - W.hip_l.p[1], Math.abs(W.hip_r.p[2] - W.hip_l.p[2])) / R.DEG;
  const set = H.setKin(ex);
  set('Hip rotation', 'setup', 'Hips square to the floor'); set('Hip rotation', 'peak', `Pelvis turned about ${TW}° to each side (hip line ${dg(Math.abs(hipTilt(W2)))} from level)`);
  set('Chest', 'setup', 'Square to the floor'); set('Chest', 'peak', `Shoulder line within ${r1(Math.abs(W2.shoulder_r.p[1] - W2.shoulder_l.p[1]))} cm of level; the spine twists`);
  set('Support', 'setup', 'Forearms and balls of the feet'); set('Support', 'peak', `Unchanged (contacts slide ${rep.slide} cm)`);
  ex.checks.measure = { name: 'trunkFlexion', min: 0, max: 0 }; G3.setMeasure(ex, 'trunkFlexion');
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify({ flip, rep, hipTilt: r1(hipTilt(W2)), roots: [poses[`R${N}`].root, poses[`L${N}`].root] })}`);
  finish(ex, id, rep, [[rep.floor > -0.5, 'below the floor']]);
  return ex;
}

/* ===================================================================================================================
   Floor planche push-up: palms flat on the floor (planted arm contacts) with the fingers turned back and out, the body
   straight and level with the feet off the floor. Each key sets the elbow bend; the root (x, y) is solved with the body
   level (pitch fixed) so the shoulders sit one shoulder-to-wrist reach from the wrists and the whole-body centre of mass
   stays over the hands (b5-barkb com); the arms are then fitted to the planted hands.
   =================================================================================================================== */
function planchePush(meta, opt = {}) {
  const HB = require('./b5-barkb');
  const id = meta.exercise.id, HZ = opt.handZ ?? 24, TURN = opt.turn ?? 140;
  const st = L.POSES.standing().pose;
  const base = clone(st); delete base.ik;
  base.root.rot = { pitch: -(90 + (opt.tilt ?? 4)) }; base.root.pos = [0, 40, 0];
  Object.assign(base.ch, { spine_l5: z0(), spine_t12: { rot: 0, flex: 2, latFlex: 0 }, spine_t6: { rot: 0, flex: 4, latFlex: 0 }, neck_c7: { rot: 0, flex: -22 }, head_c1: { rot: 0, flex: -18 },
    hip_r: { flex: 0, abd: 0, rot: 0 }, hip_l: { flex: 0, abd: 0, rot: 0 }, knee_r: { flex: 2 }, knee_l: { flex: 2 }, ankle_r: { dorsi: -40 }, ankle_l: { dorsi: -40 } });
  const rotR = Q.mul(Q.axis([0, 1, 0], -TURN), L.handContact('r').handRot).map((v) => +v.toFixed(6)), rotL = Q.mul(Q.axis([0, 1, 0], TURN), L.handContact('l').handRot).map((v) => +v.toFixed(6));
  const contacts = [Object.assign(L.handContact('r'), { label: 'Right hand (fingers back)', pole: [-1, 0.2, 0.4], handRot: rotR }), Object.assign(L.handContact('l'), { label: 'Left hand (fingers back)', pole: [-1, 0.2, -0.4], handRot: rotL })];
  const WR = [0, 2.6, HZ], WL = [0, 2.6, -HZ];
  function key(flex, prot) {
    let q = clone(base);
    q.ch.sc_r = { protract: prot, elevate: -4 }; q.ch.sc_l = clone(q.ch.sc_r);
    q.ch.shoulder_r = { plane: 10, elev: 30, axial: 0 }; q.ch.shoulder_l = clone(q.ch.shoulder_r);
    const want = L.reach(flex);
    q = L.solvePose(q, ['root.pos.0', 'root.pos.1'], [(W) => [(V.len(V.sub(W.shoulder_r.p, WR)) - want) * 3, (HB.comX(W) - WR[0]) * 2], (W) => [Math.max(0, WR[1] + 8 - W.shoulder_r.p[1]) * 5]], { iters: 400 }).pose;
    q.ik = { arm_r: { target: WR, weight: 1 }, arm_l: { target: WL, weight: 1 } };
    const G = (sd) => [{ [`shoulder_${sd}`]: { plane: 0, elev: 40, axial: 60 }, [`elbow_${sd}`]: { flex }, [`wrist_${sd}`]: { pron: 0, flex: -40, dev: 0 } }, { [`shoulder_${sd}`]: { plane: 20, elev: 30, axial: 90 }, [`elbow_${sd}`]: { flex }, [`wrist_${sd}`]: { pron: 0, flex: -30, dev: 0 } }];
    for (const sd of ['r', 'l']) { q = H.fitArm(q, sd, contacts.find((c) => c.id === `arm_${sd}`), sd === 'r' ? WR : WL, G(sd)); delete q.__cost; }
    q.root.pos = q.root.pos.map(r1);
    return q;
  }
  const FL = opt.flexes ?? [6, 28, 50, 70, 86], PR = [14, 10, 6, 3, 0];
  const names = FL.map((f, i) => `k${i}`), poses = {};
  FL.forEach((f, i) => { poses[names[i]] = key(f, PR[i]); });
  const FS = FL.map((f) => (f - FL[0]) / (FL[FL.length - 1] - FL[0]));
  const kfl = G3.kfDownUp(meta, names, FS, { down: 'lower', bottom: 'bottom', up: 'press' }).map(([pose, t]) => ({ t, pose }));
  X.wrapPoses(poses);
  const ex = H.module_(meta, contacts, poses, kfl); ex.props = [K7.MAT(-10, 200)];
  const pr = { com: 0 };
  const rep = H.loopReport(ex, { planted: ['arm_r', 'arm_l'], probe: (W) => { pr.com = Math.max(pr.com, Math.abs(HB.comX(W) - WR[0])); } });
  const W0 = L.fk(poses.k0, contacts), W4 = L.fk(poses[names[names.length - 1]], contacts);
  const elb = (W) => 180 - V.angle(V.sub(W.shoulder_r.p, W.elbow_r.p), V.sub(W.wrist_r.p, W.elbow_r.p));
  const set = H.setKin(ex);
  set('Elbow flexion', 'setup', `${dg(elb(W0))} (arms straight)`); set('Elbow flexion', 'peak', `${dg(elb(W4))} at the bottom`);
  set('Body line', 'setup', `Straight and level, feet ${r1(Math.min(W0.toe_r.p[1], W0.ankle_r.p[1]))} cm off the floor`); set('Body line', 'peak', `Straight and level, chest ${r1(H.bottomOf(W4, 'chest'))} cm off the floor`);
  set('Shoulder lean', 'setup', `Shoulders ${r1(W0.shoulder_r.p[0] - WR[0])} cm in front of the wrists`); set('Shoulder lean', 'peak', `${r1(W4.shoulder_r.p[0] - WR[0])} cm in front at the bottom; centre of mass kept over the hands (within ${r1(pr.com)} cm)`);
  set('Hands', 'setup', `Palms flat, fingers turned back and out (${TURN}°), wrists ${2 * HZ} cm apart`); set('Hands', 'peak', 'Unchanged (hands planted)');
  ex.checks.measure = { name: 'trunkFlexion', min: 0, max: 0 }; G3.setMeasure(ex, 'trunkFlexion');
  console.log(`${meta.exercise.name}: wrote ${L.write(ex)}\n  ${JSON.stringify({ rep, com: r1(pr.com), roots: names.map((n) => poses[n].root.pos), wrist: poses.k0.ch.wrist_r, wristB: poses[names[4]].ch.wrist_r })}`);
  finish(ex, id, rep, [[rep.floor > -0.5, `below the floor ${JSON.stringify(rep.floorAt)}`], [pr.com < 3, `centre of mass off the hands ${r1(pr.com)}`]]);
  return ex;
}

module.exports = { planchePush, plankTwist, eulerOf, plankWalk2, walkSeq2, elbowLift, proneHandsUnderHead, proneFlutterHands, neckExt, L, R, V, Q, rig, r1, clone, H, X, K7, GB, G3, dg, kf, finish, z0, ghd };
