// Family b7-17 (batch 7: rings, suspension straps, medicine ball, hamstring bridges). Shared helpers for the b7-17 authors.
//  - meta(spec): the gear-g3attach meta generator (build/meta/<id>.json) with two additions: muscle shorthand ('lats*' =
//    both sides), default activation levels per muscle class, and sources taken by id from the meta files already in
//    the repo (so every citation is one the library already uses).
//  - fit(ex, name, pad): set checks.measure to a band around the loop peak, computed as test/verify.mjs does.
// Units: cm, world axes (+X forward, +Y up, +Z figure's right).
const fs = require('fs');
const path = require('path');
const L = require('../lib');
const { V, Q, R, r1, clone } = L;
const G3A = require('./gear-g3attach');
const X14 = require('./b6-14');

/* ---------------- meta ---------------- */
let LIB = null;
function libSource(id) {
  if (!LIB) {
    LIB = {};
    const dir = path.join(__dirname, '../meta');
    for (const f of fs.readdirSync(dir)) { try { const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); for (const s of j.exercise.sources || []) if (!LIB[s.id]) LIB[s.id] = s; } catch (e) { /* skip */ } }
  }
  if (!LIB[id]) throw new Error(`b7-17 meta: unknown source ${id}`);
  return LIB[id];
}
const mus = (list = []) => list.flatMap((m) => (m.endsWith('*') ? [`${m.slice(0, -1)}_r`, `${m.slice(0, -1)}_l`] : [m]));
const LEVEL = { target: [0.12, 0.8], synergist: [0.1, 0.5], stabilizer: [0.15, 0.32] };
function meta(s) {
  const m = { target: mus(s.muscles.target), synergist: mus(s.muscles.synergist), stabilizer: mus(s.muscles.stabilizer || []), lengthened: mus(s.muscles.lengthened || []) };
  const act = {};
  for (const cls of ['target', 'synergist', 'stabilizer']) for (const id of m[cls]) if (!act[id]) act[id] = (s.act && (s.act[id] || s.act[id.replace(/_[rl]$/, '')])) || LEVEL[cls];
  const notes = {};
  for (const [k, v] of Object.entries(s.notes || {})) for (const id of mus([k])) notes[id] = v;
  for (const id of [...(s.sources || []), ...s.kin.flatMap((k) => k[2] || [])]) if (!G3A.SRC[id]) { const src = libSource(id); G3A.SRC[id] = `${src.title}|${src.url}`; }
  const out = G3A.meta(Object.assign({}, s, { muscles: m, act, notes, breathing: { pattern: s.breathing[0], cadence: s.breathing[1] } }));
  if (JSON.stringify(out).includes(String.fromCharCode(0xa7))) throw new Error(`${s.id}: section symbol`);
  return out;
}

/* ---------------- checks ---------------- */
const fit = (ex, name, pad = 3) => X14.fitMeasure(ex, name, pad);
const fail = (id, msgs) => { if (msgs.length) { console.error(`FAIL ${id}: ${msgs.join('; ')}`); process.exitCode = 1; } };

/* ---------------- hamstring bridges (author-hamstring-bridge.js set-up) ---------------- */
// Heels planted well past the knees with the toes pulled up (foot pitched 35 degrees toes-up), knees about 45 degrees at the
// top (b6-14 makeBridge). legKey(Bq, top, s, ch, f): the top pose with leg s handed over to FK and blended toward the
// channels ch = { hip, knee, ankle } by f (0 = identical to the planted leg, weight 0).
function hamBridge({ pitch = -35, kneeTop = 45 } = {}) {
  const H = require('./hips'), Bf = require('./b4-floorpush');
  const qR = H.footQ(pitch, 0), rot = (s) => (s === 'r' ? qR : Q.mirrorZ(qR));
  const ankleY = (s) => { const A = [0, 20, s === 'r' ? 10 : -10]; return +(20 - Bf.footMin(A, rot(s), s) + 0.03).toFixed(2); };
  return X14.makeBridge({ kneeTop, footRot: rot, ankleY });
}
const legCh = (p, s) => ({ hip: clone(p.ch[`hip_${s}`]), knee: clone(p.ch[`knee_${s}`]), ankle: clone(p.ch[`ankle_${s}`]) });
function legKey(base, s, ch, f) {
  const a = legCh(base, s), p = clone(base);
  p.ch[`hip_${s}`] = { flex: r1(a.hip.flex + (ch.hip - a.hip.flex) * f), abd: r1(a.hip.abd * (1 - f)), rot: r1(a.hip.rot * (1 - f)) };
  p.ch[`knee_${s}`] = { flex: r1(a.knee.flex + (ch.knee - a.knee.flex) * f) };
  p.ch[`ankle_${s}`] = { dorsi: r1(a.ankle.dorsi + (ch.ankle - a.ankle.dorsi) * f) };
  p.ik[`leg_${s}`].weight = 0;
  return p;
}
// free-foot clearance (lowest point of a released foot) over the loop
function freeFootMin(ex) {
  const H = require('./hips'), tl = R.buildTimeline(ex); let m = 1e9;
  for (let i = 0; i <= 600; i++) { const pz = tl.pose((i / 600) * ex.timeline.duration); for (const s of ['r', 'l']) if (pz.ik[`leg_${s}`] && pz.ik[`leg_${s}`].weight < 0.5) m = Math.min(m, H.bottomOf(R.evalPose(L.rig, pz, ex.contacts), `foot_${s}`)); }
  return m;
}

/* ---------------- leaning under rings / straps ---------------- */
// gear-g3-bars.js leanRow with hooks: custom { bodyAt(alpha), contacts, target } (another pivot, e.g. bent knees),
// footY (heels on a box), alphaLo (bisect floor for the arms-long angle; negative = head below the feet), single (right
// arm only; spec.leftArm(p, f, W) poses the free left arm), and per-key extra arm objectives (arm(...).extra).
const G = require('./gear-bars');
const GB = require('./gear-g3-bars');
const EQ = require('./equip');
const H = require('./hips');
const unit = (v) => { const l = V.len(v); return l > 1e-9 ? V.scale(v, 1 / l) : [0, 0, 0]; };
function leanRowX(meta, spec) {
  const LB = GB.leanBody(spec.body || {}), alphaT = spec.alphaT, piv = spec.custom ? spec.custom : GB.pivotSetup(LB, alphaT);
  if (!spec.custom && spec.footY) for (const s of ['r', 'l']) piv.target[s][1] = r1(piv.target[s][1] + spec.footY);
  const bodyAt = spec.custom ? spec.custom.bodyAt : GB.bodyAtFn(LB, piv), contacts = piv.contacts;
  const top = bodyAt(alphaT);
  const Wt0 = L.fk(top, contacts);
  const u = unit(V.sub(Wt0.neck_c7.p, Wt0.pelvis.p)), n = unit(V.cross(u, [0, 0, 1]));
  const pre = spec.anchorAt ? spec.anchorAt(Wt0, u, n).map(r1) : null;
  const Ht = spec.topHand(Wt0, u, n, pre);
  const fixed = spec.style === 'fixed';
  const anchor = fixed ? Ht.slice() : pre || [r1(Ht[0] - (spec.anchorDX ?? 6)), spec.barY - 1.6, typeof spec.anchorZ === 'function' ? r1(spec.anchorZ(Ht)) : spec.anchorZ || 0];
  const Ls = fixed ? 0 : (spec.LsFix ?? V.len(V.sub(Ht, anchor)));
  const reach = L.reach(spec.reachFlex ?? 5) + 7.6;
  // arms long: row = the shoulder Ls + reach from the anchor (body lower); press (anchor behind) = Ls - reach (body higher)
  let lo = spec.press ? alphaT : (spec.alphaLo ?? 2), hi = spec.press ? 88 : alphaT;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2, p = bodyAt(m); p.ch.sc_r = spec.sc(0); p.ch.sc_l = clone(p.ch.sc_r); const S = L.fk(p, contacts).shoulder_r.p, d = V.len(V.sub(anchor, S));
    if (spec.press ? d > Ls - reach + 1.5 : d > Ls + reach - 1.5) lo = m; else hi = m;
  }
  if (spec.press) hi = lo;
  const alphaB = r1(spec.alphaB ?? hi);
  const pB = bodyAt(alphaB); pB.ch.sc_r = spec.sc(0); pB.ch.sc_l = clone(pB.ch.sc_r);
  const Sb = L.fk(pB, contacts).shoulder_r.p;
  const Hb = fixed ? Ht.slice() : G.onSphere(anchor, Ls, Sb, reach - 1.5, spec.hbHint || [0, -1, 0.3]);
  const FS = spec.FS || [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 1], poses = {};
  let guess = spec.guess || [[85, 80, 0, 10, 90], [70, 60, 20, 30, 90], [90, 90, -20, 5, 80]], worst = 0;
  FS.forEach((f, i) => {
    const kk = spec.solveKey ? spec.solveKey(f, { bodyAt, anchor, Ls, alphaB, alphaT, contacts, sc: spec.sc }) : null;
    const p = bodyAt(kk ? kk.alpha : alphaB + (alphaT - alphaB) * f);
    p.ch.sc_r = spec.sc(f); p.ch.sc_l = clone(p.ch.sc_r);
    if (spec.bodyTweak) spec.bodyTweak(p, f);
    const W = L.fk(p, contacts), g = kk ? kk.g : fixed ? Ht : spec.gripAt ? spec.gripAt(f, W, anchor, Ls) : G.sphereArc(anchor, Ls, Hb, Ht, f), ub = unit(V.sub(W.neck_c7.p, W.pelvis.p)), nb = unit(V.cross(ub, [0, 0, 1]));
    const a = spec.arm(f, W, ub, nb, W.shoulder_r.p, anchor);
    if (spec.single && spec.leftArm) spec.leftArm(p, f, W);
    const q = G.armTo(p, g, { grip: 'handle', thumb: a.thumb, palm: a.palm, wDir: a.wDir ?? 0.8, elbow: a.elbow, wElbow: a.wElbow ?? 0.3, guesses: guess, mirror: !spec.single, contacts, extra: [...(a.ring ? [G.ringObjective(anchor, { w: a.ring, tilt: a.ringTilt || 0 })] : []), ...(a.extra || [])] });
    worst = Math.max(worst, q.__err); delete q.__err; delete q.__cost;
    guess = [G.guessOf(q)]; poses[`r${i}`] = q;
  });
  const N = FS.length - 1, ph = (id) => meta.timeline.phases.find((p) => p.id === id);
  const ease = (x) => x * x * (3 - 2 * x), inv = (y) => { let a = 0, b = 1; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (ease(m) < y) a = m; else b = m; } return (a + b) / 2; };
  const [P1, P2, P3] = spec.phaseIds || ['pull', 'top', 'lower'];
  const t0 = ph(P1).start, t1 = ph(P1).end, t2 = ph(P2).end, t3 = ph(P3).end, D = meta.timeline.duration;
  const keyframes = [{ t: 0, pose: 'r0' }];
  FS.forEach((f, i) => keyframes.push({ t: +(t0 + (t1 - t0) * inv(f)).toFixed(3), pose: `r${i}` }));
  keyframes.push({ t: t2, pose: `r${N}` });
  for (let i = N - 1; i >= 0; i--) keyframes.push({ t: +(t2 + (t3 - t2) * inv(1 - FS[i])).toFixed(3), pose: `r${i}` });
  if (D > t3) keyframes.push({ t: D, pose: 'r0' });
  const ex = H.module_(meta, contacts, poses, keyframes);
  const tl = R.buildTimeline(ex), Ws = [];
  for (let i = 0; i <= 120; i++) Ws.push(R.evalPose(L.rig, tl.pose((i / 120) * D), contacts));
  const anchors = { r: anchor, l: [anchor[0], anchor[1], -anchor[2]] };
  const out = { ex, contacts, poses, anchor, anchors, Ls, alphaB, alphaT, Ht, Hb, worst, N, Ws, D, target: piv.target, timing: { t0, t1, t2, t3 } };
  if (!fixed) {
    const tilt = { r: G.ringTiltFit(Ws, 'r', anchors.r), l: G.ringTiltFit(Ws, 'l', anchors.l) };
    out.tilt = tilt;
    const bar = EQ.pullupBar({ x: anchor[0], height: spec.barY, width: Math.max(120, 2 * Math.abs(anchor[2]) + 60) });
    const rings = G.ringProps({ anchors, style: spec.style, tilt: { r: tilt.r.tilt, l: tilt.l.tilt }, sides: spec.single ? ['r'] : ['r', 'l'] });
    if (spec.swivel) rings.forEach((r) => { r.params.swivel = true; });
    ex.props = [bar.prop, ...rings, ...(spec.swivel ? [{ id: 'ring_swivel', kind: 'rings', center: [0, 0, 0], size: [1, 1, 1], params: { role: 'swivel' } }] : [])];
  } else ex.props = [];
  // loop report: strap length / angle, strap clearance, floor, pivot slide
  const lp = { strap: [1e9, -1e9], clear: { d: 1e9 }, floor: 1e9, slide: 0, fromVert: [1e9, -1e9], hand: 0 };
  Ws.forEach((W, i) => {
    for (const s of (spec.single ? ['r'] : ['r', 'l'])) {
      if (!fixed) { const st = G.strap(W, s, anchors[s]); lp.strap = [Math.min(lp.strap[0], st.len), Math.max(lp.strap[1], st.len)]; lp.fromVert = [Math.min(lp.fromVert[0], st.fromVertical), Math.max(lp.fromVert[1], st.fromVertical)]; const c = G.strapClear(W, s, anchors[s]); if (c.d < lp.clear.d) lp.clear = { d: r1(c.d), id: c.id, t: r1((i / 120) * D) }; }
      else lp.hand = Math.max(lp.hand, V.len(V.sub(EQ.gripPoint(W, s, 'handle').p, s === 'r' ? Ht : [Ht[0], Ht[1], -Ht[2]])));
    }
    for (const s of ['r', 'l']) lp.slide = Math.max(lp.slide, V.len(V.sub(W[`ankle_${s}`].p, piv.target[s])));
    lp.floor = Math.min(lp.floor, L.shapeMinY(W).y);
  });
  out.lp = lp;
  out.fails = [];
  if (worst > 0.8) out.fails.push(`hands off their targets (${worst} cm)`);
  if (!fixed && lp.strap[1] - lp.strap[0] > 1.5) out.fails.push(`straps change length ${r1(lp.strap[1] - lp.strap[0])} cm`);
  if (!fixed && lp.clear.d < 0) out.fails.push(`strap through the body (${lp.clear.id} at ${lp.clear.t}s)`);
  if (fixed && lp.hand > 0.8) out.fails.push(`hands slide on the holds (${r1(lp.hand)} cm)`);
  if (lp.floor < -0.5) out.fails.push('body through the floor');
  if (lp.slide > 0.05) out.fails.push('heels slide');
  if (out.tilt && !spec.swivel && out.tilt.r.residual > 30) out.fails.push(`handle off its strap by ${out.tilt.r.residual} deg`);
  return out;
}


/* ---------------- ring / strap row meta ---------------- */
// Defaults for a leaning ring or strap pull (phases setup / pull / top / lower / reset, as leanRow keys them). o overrides
// any meta field; o.cues = [setup, pull, top, lower, reset]; o.kinExtra rows go before Straps / Tempo.
function rowMeta(o) {
  const T = o.T || [0.5, 1.7, 2.1, 4.1, 4.6];
  const labels = o.labels || ['Arms long', 'Pull up', 'Squeeze', 'Lower under control', 'Arms long'];
  const ids = o.phaseIds || ['setup', 'pull', 'top', 'lower', 'reset'];
  const breath = o.breaths || ['natural', 'exhale', 'hold', 'inhale', 'natural'];
  const w = o.w || [0.15, 0.85, 1, 0.4, 0.15];
  const spec = Object.assign({
    equipment: ['Gymnastic rings', 'Pull-up bar (anchor)'], secondary: ['Biceps', 'Rear shoulders', 'Core'], mechanics: 'Compound (shoulder and elbow)', plane: 'Sagittal', side: 'bilateral', cam: 'threeQuarter', difficulty: 'Intermediate',
    muscles: { target: ['lats*', 'rhomboids_midtrap*'], synergist: ['post_deltoid*', 'biceps*', 'forearm_flexors*'], stabilizer: ['core', 'spinal_extensors*', 'glute_max*', 'hamstrings*', 'upper_traps*'] },
    notes: { lats: 'Pull the upper arm down and back.', rhomboids_midtrap: 'Draw the shoulder blades together at the top.', post_deltoid: 'Pulls the upper arm back.', biceps: 'Bends the elbow.', forearm_flexors: 'Grip.', core: 'Braces the trunk so the body stays in one line.', spinal_extensors: 'Hold the spine long.', glute_max: 'Keeps the hips extended in line with the body.', hamstrings: 'Help the glutes hold the hips up.', upper_traps: 'Steadies the shoulder girdle; should not shrug.' },
    breathing: ['Breathe out as you pull, breathe in as the arms straighten.', `About ${(T[1] - T[0]).toFixed(1)} s pull, short squeeze, about ${(T[3] - T[2]).toFixed(1)} s lower`],
    rx: { sets: '3', reps: '8-15', tempo: '1-1-2-0', progression: 'Lower the body angle, then raise the feet' },
    sources: ['fenwick2009'],
    safety: { cautions: ['Check the anchor and the straps before each set; anchor only to a sturdy bar.', 'Shoulder pain: stand more upright and shorten the range (clinical opinion).'], modify: [], regressions: ['Stand more upright.'], progressions: ['Feet on a box.', 'Pause 2 s at the top.'] },
    checks: { plantedContacts: ['leg_r', 'leg_l'], stillJoints: ['ankle_r', 'ankle_l'] },
  }, o);
  spec.phases = ids.map((id, i) => ({ id, label: labels[i], end: T[i], breath: breath[i], cue: o.cues[i], w: w[i] }));
  spec.kin = [...(o.kinFirst || [['Body angle', 'The more upright the body, the easier the pull (clinical opinion)', []]]), ...(o.kinExtra || []), ['Straps', 'Straps stay taut; each hand stays on its strap arc (geometry)', []], ['Tempo', 'About 1 s up, 2 s down (clinical opinion)', []]];
  return meta(spec);
}
// kinematics fill shared by the leanRowX authors
function rowKin(ex, res, extra = {}) {
  const set = H.setKin(ex), { lp, Ls, alphaB, alphaT, timing } = res;
  set('Body angle', 'setup', extra.angleSetup || `≈${Math.round(alphaB)}° above the floor, heels down`); set('Body angle', 'peak', extra.anglePeak || `≈${Math.round(alphaT)}° at the top`);
  set('Straps', 'setup', `${extra.strapNote || 'One strap per hand'}, ${r1(Ls)} cm, anchors ${Math.round(2 * Math.abs(res.anchor[2]))} cm apart; ${Math.round(lp.fromVert[1])}° from vertical at most`); set('Straps', 'peak', `${Math.round(lp.fromVert[0])}° from vertical at least; at least ${lp.clear.d} cm off the body`);
  set('Tempo', 'setup', `Arms long ${timing.t0} s`); set('Tempo', 'peak', `${r1(timing.t1 - timing.t0)} s up, ${r1(timing.t2 - timing.t1)} s squeeze, ${r1(timing.t3 - timing.t2)} s down`);
  return set;
}
const loopLine = (res) => JSON.stringify({ alpha: [res.alphaB, res.alphaT], anchor: res.anchor, strap: r1(res.Ls), gripErr: res.worst, tilt: res.tilt && res.tilt.r, lp: { ...res.lp, strap: res.lp.strap.map(r1), fromVert: res.lp.fromVert.map(r1), floor: r1(res.lp.floor), slide: +res.lp.slide.toFixed(3) } });

// solveKey for straight-arm sweeps under rings (Y raise, reverse fly): the arm direction in the trunk frame (u toward the
// head, n out of the chest, z right) turns from where the arms point at the bottom (at the anchor) to d1 (top), and each
// key's body angle is found so that the grip lies on its strap sphere. reach: shoulder-to-grip distance.
function armSweep({ reach, d1, d0: d0In = null }) {
  const frame = (W) => { const u = unit(V.sub(W.neck_c7.p, W.pelvis.p)), n = unit(V.cross(u, [0, 0, 1])); return { u, n }; };
  const world = (W, d) => { const { u, n } = frame(W); return unit(V.add(V.scale(u, d[0]), V.add(V.scale(n, d[1]), [0, 0, d[2]]))); };
  const slerp = (a, b, f) => { const om = Math.acos(Math.max(-1, Math.min(1, V.dot(a, b)))); if (om < 1e-6) return a; const sn = Math.sin(om); return unit(V.add(V.scale(a, Math.sin((1 - f) * om) / sn), V.scale(b, Math.sin(f * om) / sn))); };
  let d0 = d0In ? unit(d0In) : null;
  return (f, c) => {
    const bodyF = (a) => { const p = c.bodyAt(a); p.ch.sc_r = c.sc(f); p.ch.sc_l = clone(p.ch.sc_r); return L.fk(p, c.contacts); };
    if (!d0) { const W = bodyF(c.alphaB), w = unit(V.sub(c.anchor, W.shoulder_r.p)), { u, n } = frame(W); d0 = unit([V.dot(w, u), V.dot(w, n), w[2]]); }
    const d = slerp(d0, unit(d1), f);
    const err = (a) => { const W = bodyF(a); return V.len(V.sub(V.add(W.shoulder_r.p, V.scale(world(W, d), reach)), c.anchor)) - c.Ls; };
    let lo = Math.min(c.alphaB, c.alphaT) - 15, hi = Math.max(c.alphaB, c.alphaT) + 15; const sLo = Math.sign(err(lo));
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (Math.sign(err(m)) === sLo) lo = m; else hi = m; }
    const alpha = (lo + hi) / 2, W = bodyF(alpha);
    return { alpha, g: V.add(W.shoulder_r.p, V.scale(world(W, d), reach)) };
  };
}

/* ---------------- push-ups with the hands in low rings ---------------- */
// b4-floorpush makePushG with the hands gripping rings that hang just off the floor: neutral grip (palms facing in,
// fingers wrapping down under the ring, the dip-bar hand frame tilted `tilt` degrees), wrist targets set so the grip
// points sit at ringY, anchors straight above the grips. Returns the solver plus { grip, anchors, qR, qL, WR, WL }.
function ringPush({ ringY = 14, gripZ = 24, gripX = 46, tilt = 25, anchorY = 215, flarePole = [-1, 0.2, 0.4] } = {}) {
  const B = require('./b4-floorpush');
  const base = Q.fromBasis([0, 0, -1], [0, 1, 0], [1, 0, 0]);
  const qR = Q.mul(Q.axis([1, 0, 0], -tilt), base), qL = Q.mirrorZ(qR);
  const off = (() => { const p = clone(L.POSES.standing().pose); delete p.ik; const c = Object.assign(L.handContact('r'), { handRot: qR.map((v) => +v.toFixed(6)) }); p.ik = { arm_r: { target: [30, 100, 30], weight: 1 } }; const W = L.fk(p, [c]); return V.sub(EQ.gripPoint(W, 'r').p, W.wrist_r.p); })();
  const wy = ringY - off[1], wz = gripZ - off[2];
  const F = B.makePushG({ handY: r1(wy - B.PALM), handZ: r1(wz), flarePole });
  F.contacts[0].handRot = qR.map((v) => +v.toFixed(6)); F.contacts[1].handRot = qL.map((v) => +v.toFixed(6));
  const handX = r1(gripX - off[0]);
  const grip = { r: [gripX, ringY, gripZ], l: [gripX, ringY, -gripZ] };
  const anchors = { r: [gripX, anchorY, gripZ], l: [gripX, anchorY, -gripZ] };
  return Object.assign(F, { grip, anchors, qR, qL, off, handX, WR: F.WR0(handX), WL: F.WL0(handX) });
}

module.exports = { ringPush, armSweep, rowMeta, rowKin, loopLine, leanRowX, meta, mus, libSource, fit, fail, hamBridge, legCh, legKey, freeFootMin };
