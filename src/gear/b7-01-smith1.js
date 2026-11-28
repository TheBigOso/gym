// b7-01 gear: one-hand Smith machine. Wraps the gear-pack Smith machine (src/gear/smith.js, kind 'smith'): with
// pr.params.hand set to 'r' or 'l' the bar follows only that hand's 'bar' grip point (one-arm Smith work; the other hand
// is free), projected onto the rail line and clamped as usual. Without params.hand the Smith machine is unchanged.
// This file sorts before smith.js, so the wrap is applied when 'smith' is registered (or at once if it already is).
(() => {
  const wrap = (base) => ({
    ...base,
    update(obj, live) {
      const hand = live.pr && live.pr.params && live.pr.params.hand;
      if (hand !== 'r' && hand !== 'l') return base.update(obj, live);
      const d = obj.userData.smith, bar = obj.userData.moving[0];
      if (!d.follow) return;
      const p = live.toLocal(live.grip(hand, 'bar'), obj);
      let s = p.x * d.dir[0] + p.y * d.dir[1];
      s = Math.max(d.barMin / d.dir[1], Math.min(d.barMax / d.dir[1], s));
      bar.position.set(d.dir[0] * s, d.dir[1] * s, 0);
    },
  });
  if (GEAR.props.smith) { GEAR.props.smith = wrap(GEAR.props.smith); return; }
  const reg = GEAR.prop;
  GEAR.prop = function (kind, def) { return reg.call(this, kind, kind === 'smith' && !def.__b7w ? Object.assign(wrap(def), { __b7w: true }) : def); };
})();
