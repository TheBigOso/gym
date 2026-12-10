# dumbbell-upright-row: Dumbbell Upright Row

**Verdict: Fix needed (model)**

## Name
"Dumbbell Upright Row". Standard. OK.

## Movement (frames: frames/dumbbell-upright-row/threeQuarter.png, side.png, front.png, z_top.png, z_top_side.png)
- Right: standing tall, dumbbells in front of the thighs, overhand grip about shoulder width, elbows lead and stop at about shoulder height, trunk still. Hands close on the handles.
- Wrong: at the top (t=2.0 to 2.4) the hands stay at navel height, about 40 cm under the shoulders, with the forearms hanging straight down from elbows that are out at shoulder height (z_top.png, z_top_side.png). The dumbbells barely rise (thigh to belly) and the move reads as a shoulder internal rotation "chicken wing", not a row. In an upright row the dumbbells travel up close to the body to the lower or mid chest with the elbows above the wrists, which is also what the data cue says ("hands at the lower chest").

## Muscles
- Main in data: Side shoulders, Upper traps. Helpers: Front shoulders, Biceps, Serratus, Forearms.
- Sources: McAllister et al. 2013, effect of grip width on EMG during the upright row (J Strength Cond Res 27(1):181-187, https://pubmed.ncbi.nlm.nih.gov/22362088/): deltoids, upper and middle trapezius and biceps measured; wider grips raised deltoid and trapezius and lowered biceps. Schoenfeld, Kolber and Haimes 2011 (Strength Cond J 33(5):25-28): keep the elbows at or below shoulder height.
- Current data matches.

## Group
Shoulders. Correct.

## Still picture
t=2.0 three quarter is the top; fine once the top pose is fixed.

## Framing
Good fill.

## Fix
Model fix prompt: "In build/author-dumbbell-upright-row.js, the top pose puts the wrists at navel height because topPose() searches wrist height only for the elbow height and the clearance search in poseAt() pushes the hands forward and down. Make the top wrist target about 15 to 22 cm below the shoulder joint (lower to mid chest), hands about shoulder width and 4 to 8 cm in front of the chest, with the elbows at about shoulder height and above the wrists (forearms slanting up and in, elbow about 80 to 100 degrees). Keep the plates clear of the chest (CLR), keep the in-between keys on a straight vertical path close to the body, rebuild and check that the dumbbells rise about 45 cm from the thighs."
