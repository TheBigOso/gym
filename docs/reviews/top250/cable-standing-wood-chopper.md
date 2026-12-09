# cable-standing-wood-chopper: Cable Standing Wood Chopper

Verdict: fix needed (still view, plus a small hand fix; movement OK)

## Name
"Cable Standing Wood Chopper" (also cable wood chop, high to low cable chop). Correct.

## Movement (frames: frames/cable-standing-wood-chopper/front.png, side.png, threeQuarter.png, z_still.png, z_hands.png, z_hands2.png)
- Right: standing side on to a tower with the pulley high on the right, feet a little wider than the hips. Both hands take the handle above the right shoulder, then pull it down across the body to outside the left hip (front t=1.69), trunk and hips turning and knees softening, and return up the same diagonal. Matches StrengthLog (pulley as high as it goes, stand sideways, arms nearly straight, chop diagonally down) and the ACE kneeling wood chop path (high pulley, down across to the opposite hip).
- Wrong: the left hand is open, fingers straight, at the top and mid path (z_hands.png t=1.12; z_hands2.png t=3.38). It only wraps the handle at the bottom (t=1.69).

## Muscles
- Main in data: Obliques, Abs. Helpers: Lats, Front shoulders, Rear shoulders, Glutes, Triceps.
- Sources: StrengthLog cable wood chop high to low: primary obliques, secondary abs (https://www.strengthlog.com/cable-machine-wood-chop-high-to-low/). ACE lists the chop as a full body integrated move (https://www.acefitness.org/resources/everyone/exercise-library/340/kneeling-wood-chop/). No ACSM or NSCA page found; no EMG study of the cable chop itself found in this pass.
- Current data matches.

## Group
Core. Correct.

## Still picture
Not good enough. stillAt 1.88 from three quarter puts the tall tower between camera and body: about half the body is hidden (z_still.png). Most three quarter frames hide even more (t=0, 0.56, 3.38, 3.94). The Front view shows the whole diagonal clearly at every moment.

## Framing
The tower makes the box 2.33 m tall, but the body still fills about 80 percent of the height in Front and Side. Fine.

## Fix
1. Data change: in gymbro/scripts/make-top250.py add 'cable-standing-wood-chopper': 'front' to STILL_VIEW (keep stillAt 1.88), rerun make-top250.py and render-thumbs.py for this slug.
2. Model fix prompt: "In build/author-cable-standing-wood-chopper.js the left hand opens on the handle at the top and middle of the chop (t=1.1 and t=3.4). Close the left hand around the handle for the whole clip, the same grip it has at the bottom (t=1.7), with both hands 10 cm apart (GZ). Rebuild exports/cable-standing-wood-chopper.glb and check front view frames at t=0, 1.1, 1.7, 3.4."
