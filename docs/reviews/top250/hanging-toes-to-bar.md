# hanging-toes-to-bar: Hanging Toes to Bar
Verdict: fix needed (open hands on the bar; Side view blocked by the frame upright)

## Name
"Hanging Toes to Bar" (toes to bar). Correct.

## Movement (frames: frames/hanging-toes-to-bar/side.png, threeQuarter.png, hands.png, top-side2.png)
- Right: dead hang, overhand grip wider than the shoulders. Straight legs sweep up past level, hips pike and rise (pelvis 1.24 to 1.44 m), toes reach the bar between the hands (balls of the feet at bar height, about 4 cm in front of it, t=2.45 to 2.8), head moves forward through the arms, then slow lowering to the hang. Strict, no kip. Matches the meta.
- Wrong: hands are open with fingers pointing up past the bar (hands.png). Same bug as the top 50 hanging-knee-raise, fixed by GYM-239 in src/athlete.js after this model was exported (2026-12-01).
- Minor: feet brush the bar at the top; that is the point of the exercise and reads fine.

## Muscles
- Main: Abs, Hip flexors. Helpers: Obliques, Lats. OK.
- Escamilla et al. 2006, Phys Ther 86(5):656-671: hanging knee-up had the highest upper and lower rectus abdominis, internal oblique and latissimus dorsi activity, among the highest external oblique. Supports Lats as helper (straight arm shoulder extension pulls the body toward the bar). https://pubmed.ncbi.nlm.nih.gov/16649890/
- ACE sponsored study: captain's chair 1st for obliques, 2nd for rectus abdominis. https://www.acefitness.org/about-ace/press-room/press-releases/246/ace-sponsored-study-reveals-best-and-worst-abdominal-exercises/
- The pike past level needs spinal flexion, so Abs as first main muscle is right.

## Group
Core. Correct.

## Still picture
stillAt 2.7, threeQuarter: toes at the bar. Good once hands are fixed.

## Framing
Side (yaw -90): near upright (mesh_3) covers the torso and legs through the clip. Front and three quarter fine.

## Fix suggestion
- Model: re-export hanging-toes-to-bar with the current src/athlete.js (GYM-239 grip fix; src/exercises/hanging-toes-to-bar.json already uses the pullup_bar contacts, so no author change) to exports/ and gymbro/assets/models/, re-render the still.
- Data change in the frames entry for this slug: "seeThrough": {"side": ["mesh_3"]}.
