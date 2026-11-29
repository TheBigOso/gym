// b8-01 gear: body-carried Smith bar. Wraps the gear-pack Smith machine (src/gear/smith.js, kind 'smith'): with
// pr.params.bodyJoint set (a rig joint id, e.g. 'spine_t6') the bar follows the point bodyJoint + bodyOffset (cm, in that
// joint's frame), projected onto the rail line and clamped as usual. Used for hands-free Smith work such as the
// Frankenstein squat, where the bar rests on the front of the shoulders and the arms reach forward. Without
// params.bodyJoint the Smith machine is unchanged. This file sorts before smith.js, so the wrap is applied when 'smith' is
// registered (or at once if it already is); it chains with any earlier wrap (b7-01-smith1.js).
(() => {
  const wrap = (base) => ({
    ...base,
    update(obj, live) {
      const pp = live.pr && live.pr.params;
      if (!pp || !pp.bodyJoint) return base.update(obj, live);
      const d = obj.userData.smith, bar = obj.userData.moving[0];
      const j = pp.bodyJoint, off = pp.bodyOffset || [0, 0, 0];
      const p0 = live.pt(j), r = live.Q.rot(live.q(j), off);
      const zf = live.mirror ? -1 : 1; // pt() is already mirrored for the left clip; mirror the rotated offset to match
      const wpt = [p0[0] + r[0], p0[1] + r[1], p0[2] + zf * r[2]];
      const p = live.toLocal(wpt, obj);
      let s = p.x * d.dir[0] + p.y * d.dir[1];
      s = Math.max(d.barMin / d.dir[1], Math.min(d.barMax / d.dir[1], s));
      bar.position.set(d.dir[0] * s, d.dir[1] * s, 0);
    },
  });
  if (GEAR.props.smith) { GEAR.props.smith = wrap(GEAR.props.smith); return; }
  const reg = GEAR.prop;
  GEAR.prop = function (kind, def) { return reg.call(this, kind, kind === 'smith' && !def.__b8w ? Object.assign(wrap(def), { __b8w: true }) : def); };
})();
