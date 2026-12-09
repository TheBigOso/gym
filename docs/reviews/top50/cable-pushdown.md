# Cable Pushdown (cable-pushdown)

Verdict: fix needed (framing only; movement and data are right)

## Name check
"Cable Pushdown" is used by ExRx and Human Kinetics; the everyday gym name is "triceps pushdown". Library names are not renamed, and the aliases in meta already include "Triceps pushdown". No change.

## Movement check (frames in frames/cable-pushdown/sheet.png)
- Right: stands upright facing a high pulley, straight bar, overhand grip, elbows at about 90 degrees at the start.
- Right: elbows stay pinned at the sides; only the forearms move, pushing the bar down to the thighs with full lockout, then back up to 90 degrees.
- Right: no torso sway. Matches Human Kinetics: elbows close to the sides and still, push until the hands reach the thighs, straight bar held pronated (https://us.humankinetics.com/blogs/excerpt/cable-push-down).

## Muscles
- Main: Triceps. Helpers: none. Correct; Human Kinetics notes only the elbow moves, so few other muscles work (forearm flexors, lats and rear delts only hold).

## Group
Arms. Correct.

## Still picture
OK but small. Side view at 1.5 s shows lockout; the 2.3 m cable tower makes the body only about half the picture height.

## Framing
- Front view is blocked: the cable tower stands between the camera and the body, hiding the head and the middle of the torso for the whole clip (frames/cable-pushdown/cmp.png).
- Side view is clear. Back view is clear.

## Fix suggestion
- Code: in gymbro/src/workout/model-player.tsx seeThroughWalls(), also make the node named "tower" see through (getObjectByName('tower'), same 0.25 opacity), and do the same in gymbro/scripts/thumbs/render.html. The glb's tower node is named "tower".
- Or: model fix prompt "cable-pushdown: name the cable tower group 'wall' so the player draws it see through, or move the tower 0.3 m to the body's left so the Front camera has a clear line to the chest."
