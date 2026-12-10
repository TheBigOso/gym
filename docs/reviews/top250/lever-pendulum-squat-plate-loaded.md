# lever-pendulum-squat-plate-loaded: Lever Pendulum Squat (plate loaded)
Verdict: fix needed (machine built wrong)

## Name
"Lever Pendulum Squat (plate loaded)" (pendulum squat). Correct name; the model does not show that machine.

## Movement (frames: frames/lever-pendulum-squat-plate-loaded/side.png, front.png, threeQuarter.png; zoom/pend.png)
- Right: deep squat with feet planted, hips back, knees over the toes; the load end moves down and a little forward on an arc from a pivot behind the athlete.
- Wrong 1: no back pad, no shoulder pads and no footplate. The athlete stands on the floor with a bare bar across the upper back, like a landmine squat.
- Wrong 2: the swing arm is on one side only (front view): one red arm joins one end of the bar, so the load looks lopsided.
- Wrong 3: hands are open on the bar with the fingers pointing up (zoom t=0 and t=3.0).

## Muscles
- Data: main Quads, Glutes; helpers Inner thighs, Hamstrings, Lower back, Calves.
- Powerlifting Technique, pendulum squat guide (https://powerliftingtechnique.com/pendulum-squat/): back against the back pad, shoulders under the shoulder pads, feet in the middle of the platform, arcing motion; quads are the main driver, glutes very active, adductor magnus helps, calves stabilise.
- Life Fitness Pendulum X (https://www.lifefitness.com/en-gb/customer-support/education-hub/blog/pendulum-x-deep-dive): articulating back pad, adjustable foot platform angle to push quad emphasis.
- Verdict: correct, but Lower back is not needed with a back pad; drop it.

## Group
Legs. Correct.

## Framing
Side view: the plate hides the upper back and arms. Body is about half the frame.

## Fix
Model fix prompt (build/author-lever-pendulum-squat-plate-loaded.js, leverFromBase in build/families/gear-g3lower.js): "lever-pendulum-squat-plate-loaded: rebuild as a pendulum squat. Add a fixed footplate, tilted about 15 degrees toes up, that the feet stand on. Make the swing arm a centred yoke (arms on both sides of the body or one arm on the midline behind the back) carrying a back pad against the upper back, two shoulder pads on top of the shoulders and a handle beside each pad; remove the bare crossbar. Keep the pivot behind the athlete and the plate horn on the arm. Hands closed on the handles (fingers wrapped, thumbs round). Keep the squat motion."
Data change in gymbro/src/data/top250-next.json: remove "Lower back" from helpers.
