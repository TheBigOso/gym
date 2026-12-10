# lever-belt-squat: Lever Belt Squat
Verdict: fix needed (belt floats off the hips)

## Name
"Lever Belt Squat" (belt squat machine). Correct.

## Movement (frames: frames/lever-belt-squat/side.png, front.png, threeQuarter.png; zoom/belt.png, belt2.png, belt3.png)
- Right: load hangs from a hip belt on the end of the lever; hands closed on the fixed handle bar in front. Squat from standing to deep (t=3.0, thighs below parallel), hips back, trunk fairly upright, then stand. Lever and plates follow the hips on their arc. Even both sides.
- Wrong: the belt loop does not follow the pelvis. From t=1.5 to t=3.75 the back of the loop sticks out about 20 cm behind the buttocks and tilts away from the body (side view), so it reads as a floating ring, not a belt on the hips.
- Minor: athlete stands on the floor in front of the base; most belt squat machines have a raised platform. Fine to leave.

## Muscles
- Data: main Quads, Glutes; helpers Inner thighs, Hamstrings, Calves.
- J Hum Kinet 2020, "Activity of Trunk and Lower Extremity Musculature: Comparison Between Parallel Back Squats and Belt Squats" (https://johk.pl/?p=5520, 10 trained lifters): belt squats matched back squats for quadriceps, hamstrings and plantar flexors, with about 32 to 35 percent lower gluteus maximus and about 50 percent lower lumbar erector activity.
- Verdict: acceptable. Quads is the clear main; Glutes as main is defensible but could move to helpers.

## Group
Legs. Correct.

## Framing
Long lever makes the body about half the frame in side view; fine. Front view: the lever runs between the legs; clear. Still at 3.6 three quarter (on the way up) is good.

## Fix
Model fix prompt (build/author-lever-belt-squat.js, beltAuthor in build/families/gear-g3lower.js): "lever-belt-squat: parent the hip belt to the pelvis so it tilts with the pelvis through the whole squat, and fit the loop snugly around the hips (back of the belt on the top of the glutes, no gap). Keep the front ring on the lever end and the motion as is."
Optional muscle change: "main": ["Quads"], "helpers": ["Glutes", "Inner thighs", "Hamstrings", "Calves"].
