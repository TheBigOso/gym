# incline-dumbbell-hammer-press: Incline Dumbbell Hammer Press

Verdict: fix needed (model: forearm twist at the top; movement OK)

## Name
"Incline Dumbbell Hammer Press" (also incline neutral grip dumbbell press). Correct.

## Movement (frames: frames/incline-dumbbell-hammer-press/front.png, side.png, threeQuarter.png, z_hands.png, z_twist.png, z_still.png)
- Right: back pad at about 30 degrees, feet planted, neutral grip (palms facing), elbows tucked near the trunk at the bottom with forearms vertical (front t=2.50 to 3.12), press straight up over the shoulders. Hands closed on the handles.
- Wrong: at lockout the forearms pinch in a "candy wrapper" twist just above the wrist, worst on the left arm (z_twist.png t=0; z_hands.png t=0). It shows in every top frame (t=0 and t=4.38).

## Muscles
- Main in data: Chest, Front shoulders, Triceps. Helper: Serratus.
- Sources: Rodriguez-Ridao et al. 2020, IJERPH: at 30 degrees incline the upper pectoralis peaks while the anterior deltoid is clearly higher than flat (https://pmc.ncbi.nlm.nih.gov/articles/PMC7579505/). Hindawi J Sports Med 2013, dumbbell presses at 0, 45 and 85 degrees: incline raises clavicular pectoralis and anterior deltoid work (https://pmc.ncbi.nlm.nih.gov/articles/PMC4590897). No EMG study isolating the neutral grip on an incline was found.
- Current data matches.

## Group
Chest. Correct.

## Still picture
OK. stillAt 3.7 from three quarter is mid press, no visible twist (z_still.png).

## Framing
Good; body fills the frame.

## Fix
Model fix prompt: "In build/author-incline-dumbbell-hammer-press.js (family build/families/b4-benchpress.js) the forearms twist and pinch above the wrist at lockout (t=0 and t=4.4, worst on the left). The neutral grip is coming mostly from wrist pronation at the top. Share the turn with shoulder axial rotation so wrist pron stays within about 0 to 60 degrees through the whole press, or add a wrist pron limit to the arm solve at the top keys. Rebuild exports/incline-dumbbell-hammer-press.glb and check a zoomed view of both forearms at t=0."
