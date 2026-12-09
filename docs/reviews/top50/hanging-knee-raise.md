# hanging-knee-raise: Hanging Knee Raise
Verdict: fix needed (Side view framing; movement is right)

## Name
"Hanging Knee Raise" (also "hanging bent knee leg raise"). Correct.

## Movement (frames: frames/hanging-knee-raise/threeQuarter.png, side.png)
- Right: dead hang from a pull-up bar, overhand grip about shoulder width, feet off the floor (about 0.26 m). Knees bend and rise until the thighs pass hip level (feet up to 1.12 m at t=1.9, pelvis curls back a little), short hold, slow lower to the hang with no big swing. Matches the meta cues.
- Wrong: nothing in the motion.

## Muscles
- Main: Hip flexors, Abs. Helpers: Obliques, Quads. OK.
- ExRx files the hanging leg raise and its bent knee version under Hip Flexors (iliopsoas target; rectus abdominis and obliques stabilize or finish the pelvic curl): https://exrx.net/WeightExercises/HipFlexors/BWHangingLegRaise
- Wikipedia leg raise summary agrees hip flexors drive the lift and abs stabilize: https://en.wikipedia.org/wiki/Leg_raise

## Group
Core. Common placement in plans; fine even though the hip flexors do the lifting.

## Still picture
OK: knees up, whole frame and body in view.

## Framing
Side view (yaw -90): the near upright of the pull-up frame lines up with the body and cuts a dark stripe down the torso and legs for the whole clip. Front, Back and three quarter are fine.

## Fix suggestion
- Data change in top50-frames.json for this slug: "side": {"yaw": -70, "pitch": 6} (20 degrees off so the post sits beside the body), or draw the frame uprights see-through in Side like the wall in seeThroughWalls.
- Model fix prompt (if preferred): "hanging-knee-raise: name the frame meshes (frame_upright_l/r, frame_bar, frame_base) so the player can make the uprights see-through."
