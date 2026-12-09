# lever-lying-t-bar-row: Lever Lying T-bar Row

**Verdict: FIX NEEDED (model: machine built wrong, plates hide the body)**

## Name
"Lever Lying T-bar Row" is the library name; common names "chest supported T-bar row" or "lying T-bar row". Fine.

## Movement (frames: frames/lever-lying-t-bar-row/side.png, threeQuarter.png, front.png)
- Right (body): face down on an incline pad (about 40 degrees), chin over the top edge, balls of the feet on the floor behind. Arms hang straight, handles rowed up to beside the lower chest with the elbows driving back (t=1.76 to 2.35), lowered under control. Hands closed on the handles. Path smooth and even.
- Wrong 1: the machine is backwards. Two red lever arms pivot on a tall frame in front of the head and reach back toward the athlete, with the plates hung at the handle end next to the face. A lying T-bar row has one beam pivoting low near the foot end of the bench, running forward under the pad, with the plate horn at the front end below the chin and the handles just behind the plates.
- Wrong 2: the near plate (large disc) covers the head and shoulders at the top of every rep in Side view (t=1.76, 2.35) and covers the trunk in the three quarter still.
- The data equipment line says "plate-loaded lever with handles", which is fine once the model matches.

## Muscles
- Data: Main Lats, Upper back; Helpers Rear shoulders, Biceps, Rotator cuff. Matches lever-t-bar-row-plate-loaded in the top 50.
- Sources: NASM machine row: primary latissimus dorsi and rhomboids, secondary middle trapezius, posterior deltoid, biceps (https://www.nasm.org/resource-center/exercise-library/seated-machine-row-close-grip). WebMD T-bar row: lats, rhomboids and traps primary (https://webmd.com/fitness-exercise/how-to-do-t-bar-rows). ACSM had no page; ExRx blocks fetches.

## Group
Back. Correct.

## Still picture
threeQuarter at 1.22 s: the plate hides most of the trunk and arms. Re-check after the model fix; Side at the same time is likely best once the plates sit low in front.

## Framing
Body fills the frame well; the problem is only the plates in front of it.

## Fix
Model fix prompt: "lever-lying-t-bar-row: rebuild the machine as a lying T-bar row (build/author-lever-lying-t-bar-row.js, family build/families/b7-01.js): one straight beam pivoting near the floor under the foot end of the incline pad, running forward under the pad; a plate horn at its front end, below and in front of the chin, with plates no bigger than about 45 cm; a crossbar with two neutral handles just behind the plates. The beam and plates must stay below the chest line so the head and trunk are clear in Side view. Keep the body animation."
