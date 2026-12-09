# barbell-deadlift (Glutes, rank 1)

**Verdict: fix needed (framing of the Side view only)**

## Name check
"Barbell Deadlift" is the standard name for the conventional deadlift (NASM same, https://www.nasm.org/resource-center/exercise-library/barbell-deadlift). Correct.

## Movement check (frames: frames/barbell-deadlift/sheet_side.png, sheet_threeQuarter.png; bones measured at 0 s and 3 s)
- Right: bar on the floor over the mid foot, shoulder width overhand grip outside the knees, hips above the knees (about 80 degrees of knee bend), shoulders over the bar, back flat. Pulls with hips and knees together to a tall lockout (2.6 to 3.2 s), then lowers along the legs. Matches NASM steps (URL above).
- Small: the torso at the start is fairly flat (about 17 degrees above horizontal), at the hip dominant end of normal. Acceptable.

## Muscles
- Main: Glutes, Hamstrings, Lower back. Helpers: Quads, Inner thighs (library).
- NASM: primary glutes, quadriceps, hamstrings; secondary erector spinae, trapezius, lats, grip (URL above). ExRx files the barbell deadlift under Erector Spinae (https://exrx.net/WeightExercises/ErectorSpinae/BBDeadlift.html).
- Verdict: acceptable; sources split on quads versus lower back as main. Optional: add "Upper back" and "Forearms" as helpers.

## Group
Glutes (library). Defensible (main movers are hips), but ExRx puts it with the lower back and ACE calls it full body (https://www.acefitness.org/resources/everyone/exercise-library/6/deadlift). Keep Glutes unless the library moves it.

## Still picture
OK. Three quarter at 1.6 s, mid pull, bar at the knees, whole bar visible.

## Framing issues
- Side view (yaw -90) looks straight down the bar: the near plate covers the shins, knees and hands for the whole clip, and the body is small (frame is 2.2 m wide for the bar).

## Fix suggestion
Data change in gymbro/src/data/top50-frames.json, barbell-deadlift: "side": {"yaw": -70, "pitch": 6} (20 degrees toward the front so the legs show past the plate). If the generator owns this file, add the offset in make-top50.py or render-thumbs.py for barbell floor lifts.
