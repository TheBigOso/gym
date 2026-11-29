// b8-15 barbell overhead press engine: the author-barbell-half-kneeling-shoulders-press.js press path (b6-01 segment: both
// arms solved onto the bar at every key on one continuous branch, refined where the grip width could drift) on another
// base: standing (b4-power body, feet planted hip width) or seated on the end of a flat bench (b4-shoulders2 benchEnd).
// Options: GW (cm between the handle centres), palm / thumb (overhand default; reverse grip turns the palms to the face),
// PRON (forearm rotation held near one value), bot ([dx, dy] of the bar from the shoulder joint at the bottom), elbow0
// (upper-arm direction at the bottom), wrist [bottom, top] flexion targets.
const L = require('../lib');
const { V, r1, clone } = L;
const H = require('./hips');
const BB = require('./barbell');
const EQ = require('./equip');
const P5 = require('./b5-bbpress');
const F = require('./b6-01');
const S5 = require('./b5-bbsquat');
const S2 = require('./b4-shoulders2');
const PW = require('./b4-power');

const lerp = (a, b, f) => a + (b - a) * f;
function standingBase() {
  const Fm = PW.makeFamily({ toe: 8, half: 12 });
  const flat = { r: { c: 'flat', x: 0 }, l: { c: 'flat', x: 0 } };
  const p = PW.body(Fm, { feet: flat, knee: 5, pitch: 0, sc: { protract: 4, elevate: 4 }, neck: [0, 0] }); delete p.__spec;
  return { pose: p, contacts: Fm.contacts, kind: 'standing' };
}
function seatedBase() { const s = S2.benchEnd({ footAhead: -4 }); return { pose: s.pose, contacts: s.contacts, bench: s.bench, kind: 'seated' }; }

function press(meta, o = {}) {
  const GW = o.GW ?? 58, base = o.base || standingBase(), contacts = base.contacts, P0 = base.pose;
  const headBack = (f) => Math.sin(Math.PI * Math.min(1, f / 0.8));
  const SC0 = o.sc0 ?? [6, 4], SC1 = o.sc1 ?? [2, 22];
  const body = (f) => {
    const p = clone(P0), g = F.smooth(f), h = headBack(f) * (o.headK ?? 1);
    p.ch.sc_r = { protract: r1(lerp(SC0[0], SC1[0], g)), elevate: r1(lerp(SC0[1], SC1[1], g)) }; p.ch.sc_l = clone(p.ch.sc_r);
    p.ch.neck_c7 = { rot: 0, flex: r1(-7 * h) }; p.ch.head_c1 = { rot: 0, flex: r1(-9 * h) };
    return p;
  };
  const TOPD = o.topD ?? -0.4, BOT = o.bot ?? [13, 7];
  function bar(W, p, f) {
    const S = W.shoulder_r.p, zm = W.neck_c7.p[2];
    const Rg = BB.reachG(p, 5) - TOPD, dz = GW / 2 - (S[2] - zm), dx = 1.5;
    const top = [S[0] + dx, S[1] + Math.sqrt(Math.max(1, Rg * Rg - dz * dz - dx * dx)), zm];
    const bot = [S[0] + BOT[0], S[1] + BOT[1], zm];
    const c = [lerp(bot[0], top[0], F.smooth(f)), lerp(bot[1], top[1], f), zm];
    return F.clearFront(W, c, GW / 2 - 8, f < 0.85 ? (o.faceM ?? 1.5) : 0.5);
  }
  const PRON = o.PRON ?? 150, EW = o.EW ?? 0.1, E0 = V.norm(o.elbow0 ?? [0.35, -0.75, 0.55]), WR = o.wrist ?? [-25, -10];
  const spec = {
    body, bar,
    elbow: (W, f, c) => { const S = W.shoulder_r.p, g = [c[0], c[1], c[2] + GW / 2], dir = V.norm(V.add(V.scale(E0, 1 - F.smooth(f)), V.scale(V.norm(V.sub(g, S)), F.smooth(f)))); return V.add(S, V.scale(dir, L.UA)); },
    elbowW: () => o.elbowW ?? 0.5,
    palm: o.palm || (() => V.norm([1, 0.35, 0])), thumb: o.thumb || [0, 0, -1], dirW: o.dirW ?? 0.5,
    wrist: (f) => lerp(WR[0], WR[1], f),
    extra: (f) => { const r = F.smooth(Math.max(0, (f - 0.7) / 0.3)); return [(W, q) => [(q.ch.wrist_r.pron - PRON) * 0.06, (q.ch.elbow_r.flex - 5) * EW * r]]; },
  };
  const SEEDS = o.seeds || [[30, 30, -80, 125, 135], [20, 40, -60, 120, 135], [40, 20, -100, 130, 135], [0, 15, -50, 130, 120], [50, 45, -90, 115, 150]];
  const path = F.segment(spec, contacts, GW, { n: o.n ?? 12, seeds: SEEDS });
  const n = path.length - 1, poses = { bottom: path[0].pose, top: path[n].pose };
  const T = Object.fromEntries(meta.timeline.phases.map((p) => [p.id, [p.start, p.end]])), D = meta.timeline.duration;
  const [ph0, ph1, ph2, ph3] = meta.timeline.phases.map((p) => p.id);
  const tS = T[ph0][1], tU = T[ph1][1], tH = T[ph2][1], tL = T[ph3][1];
  const kf = [{ t: 0, pose: 'bottom' }, { t: tS, pose: 'bottom' }];
  for (let i = 1; i < n; i++) { poses[`k${i}`] = path[i].pose; kf.push({ t: +(tS + (tU - tS) * path[i].f).toFixed(3), pose: `k${i}` }); }
  kf.push({ t: tU, pose: 'top' }, { t: tH, pose: 'top' });
  for (let i = n - 1; i >= 1; i--) kf.push({ t: +(tH + (tL - tH) * (1 - path[i].f)).toFixed(3), pose: `k${i}` });
  kf.push({ t: tL, pose: 'bottom' }, { t: D, pose: 'bottom' });
  const ex = H.module_(meta, contacts, poses, kf);
  ex.props = [...(base.bench ? [base.bench.prop] : []), ...(o.props || []), BB.barbellProp()];
  let head = { d: 1e9 };
  const sw = BB.sweep(ex, { skip: /^(hand|thumb|forearm)_|^deltoid_/, probe: (W) => { const c = P5.clearHead(W); if (c.d < head.d) head = c; } });
  const rest = BB.sweep(ex, {}, 150);
  const Wb = L.fk(poses.bottom, contacts), Wt = L.fk(poses.top, contacts);
  const humElev = (Wx) => V.angle(V.sub(Wx.elbow_r.p, Wx.shoulder_r.p), V.sub(Wx.pelvis.p, Wx.neck_c7.p));
  const barC = (W) => EQ.barAt(W, BB.GRIP).c;
  const lim = S5.limits(ex), rep = H.loopReport(ex, { planted: ['leg_r', 'leg_l'] });
  const bad = [];
  if (sw.widthRange > 1.0 || path.worst > 0.5) bad.push(`grip width ${sw.widthRange} worst ${path.worst.toFixed(2)}`);
  if (sw.barFloor < 0 || sw.barBody < 0 || head.d < 0 || rest.barBody < -1.5) bad.push(`bar collision body ${sw.barBody} head ${head.d.toFixed(2)} rest ${rest.barBody}`);
  if (rep.slide > 0.05) bad.push('planted contacts slide');
  if (Object.keys(lim).length) bad.push(`joint limits ${JSON.stringify(lim)}`);
  return { ex, poses, path, sw, head, rest, rep, lim, bad, Wb, Wt, humElev, barC, contacts, GW, tS, tU, tH, tL, D };
}
module.exports = { press, standingBase, seatedBase };
