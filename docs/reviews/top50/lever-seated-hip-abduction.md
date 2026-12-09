# lever-seated-hip-abduction: Lever Seated Hip Abduction
Verdict: OK

## Name
Library name "Lever Seated Hip Abduction"; the everyday name is "hip abduction machine" or "seated hip abduction". Right exercise; name kept per library rule.

## Movement (frames: frames/lever-seated-hip-abduction/front.png, threeQuarter.png)
- Right: seated upright, back on the pad, hands on side handles, pads on the outside of the knees, feet on the foot bars. Knees push apart to about 40 to 45 degrees per side (t=1.9 to 2.5), hold, then return slowly to knees together. Torso stays still. Pads and lever arms turn with the thighs.
- Wrong: nothing seen.

## Muscles
- Main: Side glutes. Helpers: Glutes. OK.
- Cleveland Clinic: the hip abductors are gluteus medius, gluteus minimus and tensor fasciae latae. https://my.clevelandclinic.org/health/body/hip-abductors
- TFL is not named in the data; fine to leave out (no plain word label for it in the app).

## Group
Glutes. Correct.

## Still picture
OK but the near pad hides the left knee and the spread is hard to see from three quarter.

## Framing
No size issue. Machine does not hide the body in Front.

## Fix suggestion
Optional data change in top50.json: "stillView": "front" (and keep stillAt 1.7 or use 2.2 for the widest point), then rerun render-thumbs.py lever-seated-hip-abduction. Shows the knees apart clearly.
