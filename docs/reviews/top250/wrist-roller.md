# wrist-roller (Arms, rank 26)

**Verdict: fix needed (weight never rises, hands open on the handle)**

## Name check
"Wrist Roller". Fine.

## Movement check (frames/wrist-roller/side.png, threeQuarter.png, zoom.png, zoom2.png at 1.0 and 3.0 s)
- Right: standing, straight arms out at shoulder height, overhand grip on the handle, wrists turn in turn (right, left, right, left) while arms stay still.
- Wrong: the plate hangs at the same height in every frame (rope length fixed). The point of the exercise is to wind the rope and lift the plate; it should climb while the wrists turn.
- Wrong: the hands do not hold the handle. At 1.0 s the right fist is under the handle with the handle over the knuckles; at 3.0 s the right fingers and thumb point straight down, open.

## Muscles
- Library: main Forearms, helper Front shoulders. Physitrack: the wrist roller works the wrist flexors and extensors (https://www.physitrack.com/en-gb/exercise-library/how-to-perform-the-wrist-roller-exercises); front deltoids hold the arms up. Correct.

## Group
Arms. Correct.

## Still picture
Three quarter at 1.08 s. Fine after the fix.

## Framing
Views fine.

## Fix
Model fix prompt: "In build/author-wrist-roller.js with src/gear/b8-65-roller.js, keep both hands closed around the handle at every key (fingers wrapped, thumbs over) while the palms turn about the handle axis, and drive the rope length from the handle turn: shorten it by handle radius times the summed turn angle so the plate rises a few cm per turn during the clip (lower it again over the last phase or keep winding)."
