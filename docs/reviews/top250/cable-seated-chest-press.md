# cable-seated-chest-press: Cable Seated Chest Press
Verdict: FIX NEEDED (model: elbows flare too wide at the bottom)

## Name
"Cable Seated Chest Press". Correct.

## Movement (frames: frames/cable-seated-chest-press/side.png, threeQuarter.png, zoom.png, hands.png)
- Right: seated tall on the end of a flat bench between two towers, facing away from pulleys set at about shoulder height, feet flat, D-handles in a palms down grip. Handles come back beside the chest (t=2.3 to 2.9), then press forward to nearly straight arms (t=4.0). Cables are symmetric and clear the body.
- Wrong: at the bottom the upper arms are out nearly level with the shoulders, about 80 to 90 degrees from the trunk (hands.png t=2.6, threeQuarter t=2.3). The library's own norm says about 45 to 60 degrees, and a 90 degree flare is the shoulder stress position coaches avoid.
- ACE seated cable press: handles at mid chest level, press until the elbows are fully extended but not locked, return until the handles nearly touch the chest; seated upright without a backrest is a listed variation. https://www.acefitness.org/resources/everyone/exercise-library/165/seated-cable-press/

## Muscles
- Main: Chest. Helpers: Front shoulders, Triceps, Serratus. OK.
- NASM chest pressing and fly patterns: pectoralis major primary, anterior deltoid assisting, serratus anterior secondary. https://www.nasm.org/resource-center/exercise-library/cable-crossover
- Triceps extend the elbow in every press pattern.

## Group
Chest. Correct.

## Still picture
stillAt 3.4, three quarter: mid press. Fine.

## Framing
Body about half the frame height because of the 2.33 m towers. Readable.

## Fix
Model fix prompt: "cable-seated-chest-press (build/author-cable-seated-chest-press.js, bottom pose and the settle arm solve): bring the elbows in so at the bottom the upper arms sit about 45 to 60 degrees from the trunk, elbows below shoulder height and slightly behind the torso, hands beside the lower chest, forearms in line with the cables. Keep the top pose, grip and 4.6 s timing." Then re-render the still and frames.
