# lever-seated-reverse-fly: Lever Seated Reverse Fly

**Verdict: FIX NEEDED (data: still view)**

## Name
"Lever Seated Reverse Fly" is the library name; common names "reverse pec deck" or "rear delt machine fly". Fine.

## Movement (frames: frames/lever-seated-reverse-fly/threeQuarter.png, side.png, front.png, back.png, top.png)
- Right: seated facing the machine, chest on the pad, feet flat. Arms forward at shoulder height with a soft elbow bend, neutral grip on vertical handles. The arms sweep out and back until in line with the shoulders and the shoulder blades squeeze (t=1.8 to 2.4), then return under control. Even both sides; hands closed on the handles.
- Wrong: nothing in the motion.

## Muscles
- Data: Main Rear shoulders, Upper back; Helpers Rotator cuff, Side shoulders. Fine.
- Sources: Schoenfeld et al. 2013, J Strength Cond Res 27(10):2644-2649: on the reverse fly machine the posterior deltoid and infraspinatus were the muscles measured as working, both higher with a neutral grip, as modelled here (https://scholars.nova.edu/en/publications/effect-of-hand-position-on-emg-activity-of-the-posterior-shoulder/). NASM row data for middle trapezius and rhomboids as scapular retractors (https://www.nasm.org/resource-center/exercise-library/seated-machine-row-close-grip).
- Note: the top 50 dumbbell-rear-delt-fly lists Upper back as a helper; here it is main. Both are defensible because the machine version retracts the scapulae fully; keep.

## Group
Shoulders. Correct.

## Still picture
threeQuarter at 1.22 s: the weight stack and frame upright stand in front of the trunk and hide most of the body; only the arms read.

## Framing
- Front view is useless: the stack hides the whole body (front.png).
- Back view is the clear one: rear shoulders, shoulder blades and both arms in full view (back.png).

## Fix
Data: top250-next.json row lever-seated-reverse-fly "stillView": "back", "stillAt": 1.8 (arms fully open, shoulder blades squeezed). Optional model: move the weight stack to the side of the frame (build/author-lever-seated-reverse-fly.js, family gear-g3m.js fly reverse) so the Front and three quarter views are not blocked.
