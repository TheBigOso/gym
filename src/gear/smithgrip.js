// Smith bar held in the fingers (GYM-242): wraps the 'smith' plug-in (src/gear/smith.js, loaded before this file) so a
// Smith prop with params.grip (e.g. 'handle') makes its bar follow that grip point of the hands instead of the
// heel-of-palm 'bar' point. With 'handle' the bar sits across the closed fingers, so the fists wrap it. Props without
// params.grip are unchanged. The author must solve the hands with the same grip point on the bar.
{
  const def = GEAR.props.smith;
  if (def && !def.__gripWrap) {
    const build0 = def.build, update0 = def.update;
    def.__gripWrap = true;
    def.build = function (pr, ctx) { const o = build0.call(this, pr, ctx); o.userData.smithGrip = (pr.params && pr.params.grip) || null; return o; };
    def.update = function (obj, live) {
      const g = obj.userData.smithGrip;
      return update0.call(this, obj, g ? { ...live, grip: (side) => live.grip(side, g) } : live);
    };
  }
}
