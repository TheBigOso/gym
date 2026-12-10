# hanging-straight-leg-raise: Hanging Straight Leg Raise
Verdict: fix needed (open hands on the bar; Side view blocked by the frame upright)

## Name
"Hanging Straight Leg Raise" (hanging leg raise, straight legs). Correct.

## Movement (frames: frames/hanging-straight-leg-raise/side.png, threeQuarter.png, hands.png)
- Right: dead hang from a free standing pull-up bar, overhand grip a little wider than the shoulders, feet just off the floor (ankle 0.26 m). Straight legs rise together to about horizontal (ankles 1.23 m, pelvis 1.24 m at t=1.95), short hold, slow lowering, no swing (pelvis moves under 13 cm). Matches the meta cues.
- Wrong: hands are open. Fingers point straight up past the bar and the bar sits in the palm (hands.png, t=0 and t=2.0). The top 50 hanging-knee-raise had the same bug, fixed in GYM-239 (src/athlete.js keeps the fist for a planted hand that grips); this model was exported on 2026-12-01, before that fix.

## Muscles
- Main: Hip flexors, Abs. Helpers: Obliques, Quads, Inner thighs. OK.
- Escamilla et al. 2006, Phys Ther 86(5):656-671: hanging knee-up gave among the highest upper and lower rectus abdominis, internal and external oblique and latissimus activity. https://pubmed.ncbi.nlm.nih.gov/16649890/
- ACE sponsored study: captain's chair (hanging style leg raise) 2nd for rectus abdominis, 1st for obliques. https://www.acefitness.org/about-ace/press-room/press-releases/246/ace-sponsored-study-reveals-best-and-worst-abdominal-exercises/
- With straight legs the hip flexors (iliopsoas, rectus femoris) do the lifting and the abs brace; quads hold the knees straight. Adductor longus also helps hip flexion.

## Group
Core. Fine.

## Still picture
stillAt 2.4, threeQuarter: legs level. Good once hands are fixed.

## Framing
Side (yaw -90): the near upright (mesh_3) cuts down the middle of the body for the whole clip, same as top 50 hanging-knee-raise. Front and three quarter fine.

## Fix suggestion
- Model: re-export hanging-straight-leg-raise with the current src/athlete.js (GYM-239 grip fix; no author change needed, src/exercises/hanging-straight-leg-raise.json uses the same pullup_bar contacts as hanging-knee-raise) to exports/ and gymbro/assets/models/, then re-render its still. Check the box top drops a few cm.
- Data change in the frames entry for this slug (top50-frames.json schema): "seeThrough": {"side": ["mesh_3"]}.
