// Gear (package b8-11, GYM-242): a held kettlebell turned about its handle. A held 'kettlebell' prop with params.tilt (deg)
// draws the usual bell (src/player.js kettlebellMesh) turned about the handle axis by tilt, from the back of the hand
// (the 'rack' grip frame) toward the forearm, so in the rack the bell rests on the back of the forearm and at lockout it
// hangs behind the wrist. Without params.tilt the bell is drawn exactly as before.
// The turn is mirrored for the other hand: the GLB export of a one-sided exercise makes the authored-side bell first and
// its mirrored twin straight after in the same task (src/player.js exportGLB), so a second bell for the same prop within
// one task is the mirrored one. (The live viewer builds one bell per load, drawn for the authored side.)
{
  const prev = GEAR.held.kettlebell;
  const made = new WeakMap(); let tick = 0, queued = false;
  const nowTick = () => { if (!queued) { queued = true; Promise.resolve().then(() => { tick++; queued = false; }); } return tick; };
  GEAR.heldItem('kettlebell', {
    mesh(pr, ctx) {
      const tilt = pr.params && pr.params.tilt;
      if (!tilt) return prev && prev.mesh ? prev.mesh(pr, ctx) : kettlebellMesh(pr);
      const t = nowTick(), twin = made.get(pr) === t; made.set(pr, t);
      const bell = kettlebellMesh(pr); bell.name = `${pr.id}_bell`;
      bell.rotation.x = ((twin ? -1 : 1) * tilt * Math.PI) / 180;
      const g = new THREE.Group(); g.name = pr.id; g.add(bell);
      return g;
    },
  });
}
