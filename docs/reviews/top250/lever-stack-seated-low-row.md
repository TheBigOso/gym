# lever-stack-seated-low-row: Lever Stack Seated Low Row

**Verdict: FIX NEEDED (model, small: lever pivot; view note)**

## Name
Library name; everyday names "low row machine" or "seated row machine". Fine.

## Movement (frames: frames/lever-stack-seated-low-row/side.png, threeQuarter.png, front.png, top.png, close.png)
- Right: seated, chest toward the pad, feet flat, neutral grip on vertical handles. Arms long in front at the start, handles rowed back to beside the waist with the elbows close to the body and the shoulder blades drawn back (t=1.76 to 2.35), then returned. Even both sides.
- Wrong 1: the lever pivot sits on the top crossbar almost straight above the athlete's shoulders (top.png), so the handles finish directly under the pivot and travel back and slightly down, while the cue says back and slightly up. At the finish the lever arms run down past the upper arms and elbows (close.png, top.png, t=1.8) and look to pass through them.
- Wrong 2 (minor): the torso leans back a little off the chest pad at the finish; on a chest supported row it should stay on the pad.
- The weight stack stands alone about 1 m in front with no link to the levers; acceptable as a sign of a selectorized machine.

## Muscles
- Data: Main Lats, Upper back; Helpers Rear shoulders, Biceps, Rotator cuff. Matches cable-low-seated-row in the top 50.
- Sources: NASM exercise library, seated machine row (close grip): primary latissimus dorsi and rhomboids, secondary middle trapezius, posterior deltoid, biceps (https://www.nasm.org/resource-center/exercise-library/seated-machine-row-close-grip). ACE seated row: back and arms (https://www.acefitness.org/resources/everyone/exercise-library/48/seated-row/).

## Group
Back. Correct.

## Still picture
threeQuarter at 1.22 s: arms and handles readable; the chest pad and near lever cover part of the trunk. OK.

## Framing
- Front view is useless: the weight stack stands right in front of the athlete and hides the whole body. Do not use Front for this exercise.
- Body fills the frame well in Side and three quarter.

## Fix
Model fix prompt: "lever-stack-seated-low-row: move the lever pivot about 30 cm forward of the chest pad (build/author-lever-stack-seated-low-row.js, family build/families/b8-06.js seatedRow) so the handles travel back and slightly up to the waist and the lever arms stay outside the upper arms at the finish; keep the chest on the pad through the whole row. Keep the body motion otherwise."
