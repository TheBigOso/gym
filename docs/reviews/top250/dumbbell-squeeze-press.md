# dumbbell-squeeze-press: Dumbbell Squeeze Press

Verdict: fix needed (model: elbows flare at the bottom)

## Name
"Dumbbell Squeeze Press" (also crush press, hex press). Correct.

## Movement (frames: frames/dumbbell-squeeze-press/front.png, side.png, threeQuarter.png, z_front.png, z_hands.png)
- Right: flat bench, feet planted, neutral grip, the two dumbbells pressed together over the chest, lowered together and pressed straight up while staying in contact. Hands closed on the handles (z_hands.png).
- Wrong: at the bottom the elbows flare straight out to the sides, upper arms near 90 degrees from the trunk and forearms almost flat, with the dumbbells over the upper chest and throat (front t=2.50 to 3.12; z_front.png t=2.8). The lift is coached with the elbows tucked toward the sides and the dumbbells lowered to the center of the chest (Breaking Muscle, hex press: https://breakingmuscle.com/hex-press/). The author file itself says "elbows close to the body", so the solve is missing its own target.

## Muscles
- Main in data: Chest, Triceps. Helpers: Front shoulders, Serratus.
- Sources: Breaking Muscle hex press guide: pectoralis major (both heads), anterior deltoid, triceps. No ACSM, NSCA or peer reviewed EMG study of the squeeze press found in this pass; flat press EMG (Rodriguez-Ridao et al. 2020, IJERPH, https://pmc.ncbi.nlm.nih.gov/articles/PMC7579505/) supports chest, front shoulder and triceps as the movers.
- Current data is fine.

## Group
Chest. Correct.

## Still picture
OK once the model is fixed. stillAt 3.7 from three quarter catches the press on the way up, both dumbbells together (threeQuarter t=3.75).

## Framing
Good; body fills the frame.

## Fix
Model fix prompt: "In build/author-dumbbell-squeeze-press.js the elbows flare to about 90 degrees from the trunk at the bottom (front view t=2.5 to 3.1), with the forearms nearly flat. The elbow tuck term in the solveArmDB call, extra: Math.max(0, C.elbowFlare(W) - 45) * 0.1, is too weak. Raise its weight (for example to 2) or make it a hard limit so the elbows stay within 30 to 45 degrees of the trunk with the forearms near vertical, and lower the dumbbells to the middle of the chest (X over the lower sternum) rather than the upper chest. Rebuild exports/dumbbell-squeeze-press.glb and check the front view at t=2.5 and 3.1."
