# barbell-jm-bench-press: Barbell JM-Bench Press (Arms, rank 24)

**Verdict: fix needed (hands open off the bar in the bottom half)**

## Name
"JM press" / "JM bench press" is the usual name (named after JM Blakley). "Barbell JM-Bench Press" is the GymVisual name; aliases already include "JM press". OK.

## Movement (frames/barbell-jm-bench-press: threeQuarter.png, side.png, ghost_side.png, front_bottom.png, hands.png)
- Right: flat bench, feet planted, stands at the head end, overhand grip a little inside shoulder width (34 cm). As the elbows bend the upper arms tilt toward the feet and the bar travels down and back toward the chin / upper chest, stopping a few cm above it, then presses back to straight arms. A clear hybrid of a close grip press and a skull crusher.
- Inventor's description (elitefts, https://elitefts.com/blogs/training/how-to-perform-the-jm-press-a-step-by-step-guide-from-the-inventor): grip about 15 to 18 inches, bar toward a spot between the lower chin and throat, stop when the forearms meet the biceps, elbows about 45 degrees from the body. Path matches.
- Wrong: from about 2.0 s to 3.5 s (bottom half and pause) both hands open: fingers spread, thumbs point up, the bar passes through the palm with no fingers round it (hands.png at 2.5 and 3.1 s; front_bottom.png at 3.1 s). At 0 and 1.5 s the fists are closed.

## Muscles
- Main: Triceps. Helpers: Chest, Front shoulders.
- elitefts (URL above): the triceps take most of the load. Matches; as a close grip pressing variant the chest and front shoulders helping is consistent with the close grip bench sources (NASM, https://www.nasm.org/resource-center/exercise-library/close-grip-bench-press).

## Group
Arms. Correct.

## Still picture
Three quarter at 3.7 s, early press. Readable, but the open hands show at this time too; fine once the hands are fixed.

## Framing
Side view: near plate covers the face and chest at the bottom (same as the bench press; seeThrough on the side plate fixes it). Front and three quarter clear.

## Fix
Model fix prompt: "In build/author-barbell-jm-bench-press.js the hands open (fingers straight, thumbs up) whenever the upper arm tilts toward the feet (about 2.0 to 3.5 s). Keep the closed overhand grip on every key of the path, as in build/author-barbell-close-grip-bench-press.js, so the fingers wrap the bar from the top to the bottom of the rep; check the hand curl survives F.extKey / F.strip in build/families/b5-bbpress.js. Re-export and check hands at 2.5 s and 3.1 s."
