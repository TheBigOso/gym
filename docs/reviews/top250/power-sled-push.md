# power-sled-push: Power Sled Push
Verdict: FIX NEEDED (model: body too upright, legs too straight)

## Name
"Power Sled Push" (sled push, prowler push). Correct.

## Movement (frames: frames/power-sled-push/side.png, threeQuarter.png, zoom.png)
- Right: hands on top of the two upright poles, arms long, sled travels forward with the body walking behind it in short steps.
- Wrong: the body stands almost upright. The torso is only about 35 degrees forward of vertical, the hips sit high behind the shoulders, and the knees stay nearly straight (Side t=1.0 to 3.0 look like a person leaning on a cart). There is no low drive position and no push off the balls of the feet. The author sets pitch -38 and knee 22.
- BarBend: hinge until the torso is as close to parallel with the ground as you can get, back flat, drive through the balls of the feet; the more upright you are, the less effectively the sled moves. https://barbend.com/Sled-Push/
- The library's own cue c1 says "body leaning well forward".
- Timing: the clip is 4.45 s but the meta timeline and the list say 5.0 s, so the "finish" phase (4.2 to 5.0) is cut short.

## Muscles
- Main: Quads, Glutes, Calves. Helpers: Hamstrings, Front shoulders, Triceps, Chest. OK.
- BarBend: glutes (hip extension), quadriceps (knee extension each step), calves (high force). Same link.
- Martinez-Serrano et al. 2021 (Sensors 21(22):7482): vastus lateralis and medial gastrocnemius activity rose with sled load; biceps femoris did not change. https://pmc.ncbi.nlm.nih.gov/articles/PMC8622140

## Group
Cardio. Correct (conditioning); Legs would also fit.

## Still picture
stillAt 0.0, three quarter: the upright setup pose. Weak; pick a mid drive frame after the fix.

## Framing
OK; the sled and poles stay small but the body is readable.

## Fix
Model fix prompt: "power-sled-push (build/author-power-sled-push.js, G.sledWalk call): lean the body much further forward, root pitch about -55 to -60 degrees so the torso is near 30 to 35 degrees above horizontal, flat back, head neutral; bend the knees more (knee about 40) with a clear knee drive each step and contact on the balls of the feet, heels up; lower handY so the arms stay long and straight into the poles at shoulder height. Make the clip length match the 5.0 s timeline (or set the timeline to the real clip length)." Then set stillAt to a mid drive frame (about 2.0) and re-render.
