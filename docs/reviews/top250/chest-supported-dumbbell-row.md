# chest-supported-dumbbell-row: Chest-Supported Dumbbell Row

Verdict: fix needed (model: top of the row; setup OK)

## Name
"Chest-Supported Dumbbell Row" (also incline bench dumbbell row). Correct.

## Movement (frames: frames/chest-supported-dumbbell-row/side.png, front.png, threeQuarter.png, z_side_ghost.png, z_back.png, z_hands.png)
- Right: bench at 40 degrees, chest on the pad with the chin just over the top, legs either side of the seat on the balls of the feet. Arms hang straight outside the pad with a neutral grip, hands closed on the handles (z_hands.png). The trunk stays on the pad. Setup matches Garage Gym Reviews (bench 30 to 45 degrees, chest on the pad, neutral grip, row toward the hips, chest stays down).
- Wrong: the top of the row is too high and too wide. The elbows rise far above the back (side t=2.06 and 2.75; z_side_ghost.png), the upper arms flare out to about shoulder height (z_back.png t=2.2), and the shoulders hike toward the ears (front t=2.06). That turns it into a wide rear delt row with a shrug. The author file asks for "elbows up and back close to the body" to the lower ribs, with the shoulder blades squeezing.

## Muscles
- Main in data: Lats, Upper back. Helpers: Rear shoulders, Biceps, Forearms.
- Sources: Garage Gym Reviews chest supported row: lats, rhomboids, trapezius, rear deltoids, biceps (https://www.garagegymreviews.com/chest-supported-row). Lehman et al. 2004, Dynamic Medicine 3:4, row EMG: high lat and middle trapezius and rhomboid activity (https://link.springer.com/article/10.1186/1476-5918-3-4). Sports Health 2021, suspension rows: a low, elbows in row is lat led, while high, elbows out rows shift work to the trapezius and rear deltoid (https://pmc.ncbi.nlm.nih.gov/articles/PMC7734360). This is why the elbow path matters for these muscles.
- Data is right for an elbows in row; it needs the model to match.

## Group
Back. Correct.

## Still picture
OK after the fix. stillAt 1.9 from three quarter shows the top of the row and the bench clearly (threeQuarter t=2.06).

## Framing
Good. The bench pad hides the trunk in Front only; Side and three quarter are clear.

## Fix
Model fix prompt: "In build/author-chest-supported-dumbbell-row.js the top of the row (ROW.top, t=1.9 to 2.3) puts the elbows far above the back, flared to shoulder height, with the shoulders shrugged. Bring the top dumbbell target lower and closer in: smaller ROW.top.dz (for example 4 instead of 10) so the upper arms stay about 30 degrees from the trunk, and a top height where the elbow ends just past the line of the back, beside the lower ribs. Keep the clavicle at elevate 0 or slightly negative at the top. Rebuild exports/chest-supported-dumbbell-row.glb and check Side, Back and Front at t=2.1."
