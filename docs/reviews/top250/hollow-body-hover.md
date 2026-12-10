# hollow-body-hover: Hollow Body Hover
Verdict: OK (two small optional tweaks)

## Name
"Hollow Body Hover" (GymVisual title). Users know it as the hollow body hold; the model is the arms by the sides version. Fine as is.

## Movement (frames: frames/hollow-body-hover/side.png, threeQuarter.png, hands.png)
- Right: lying long, arms by the sides. Shoulder blades, head and straight legs float up together into the banana shape (head 0.40 m, ankles about 0.35 to 0.39 m, legs about 19 degrees), low back stays down, hold from t=2.0 to 8.4, then slow lowering and rest. Even, no drift.
- Small: hands rest against the sides of the thighs during the hold instead of hovering just beside them (hands.png). Reads fine at phone size.
- Small: cue c2 says legs float "a few centimetres", but the model holds the heels about 25 to 30 cm up, which is the usual hollow hold height.

## Muscles
- Main: Abs. Helpers: Hip flexors, Obliques. OK.
- ACE (Crunch Time, evidence based ab training): hollow holds "challenge the ability to maintain tension through the entire anterior chain". https://www.acefitness.org/resources/pros/expert-articles/8989/crunch-time-an-evidence-based-approach-to-training-the-abs/
- No hollow hold EMG study was found before the search budget ran out. Holding straight legs off the floor needs the hip flexors, and the abs hold the pelvis tilted back against them (long lever anti extension), so the list fits.

## Group
Core. Correct.

## Still picture
stillAt 8.4, threeQuarter: last frame of the hold, still in the hollow. OK; 5.0 would be a safer middle of the hold.

## Framing
No issues.

## Fix suggestion
- Optional data change in top250-next.json: "stillAt": 5.0.
- Optional meta text (src/exercises/hollow-body-hover.json cue c2): "a few centimetres" to "about a hand's length".
