# dumbbell-shrug: Dumbbell Shrug

Verdict: fix needed (model: shoulder skin tears at the top)

## Name
"Dumbbell Shrug". Correct.

## Movement (frames: frames/dumbbell-shrug/front.png, side.png, threeQuarter.png, z_shoulder.png, z_front.png, z_tq.png, z_hands.png)
- Right: standing tall, feet hip width, dumbbells at the sides with a neutral grip, hands closed on the handles (z_hands.png). The shoulders rise straight up, hold, and lower slowly; no shoulder rolling. Arms stay long.
- Wrong: at the top (t=1.88 to 3.12) the mesh breaks at the shoulders: the deltoid caps peel away from the trunk into sharp corners and the upper arms look thin and kinked (z_shoulder.png t=2.5; front t=1.88 to 3.12; threeQuarter t=1.88). This is the clearest frame in the clip and it looks broken.

## Muscles
- Main in data: Upper traps. Helper: Upper back.
- Sources: Ekstrom et al. 2003, J Orthop Sports Phys Ther, surface EMG of trapezius and serratus exercises: the shoulder shrug gave the highest upper trapezius activity (https://pubmed.ncbi.nlm.nih.gov/12774999/). Upper back (rhomboids and middle trapezius) as a minor helper is fine; levator scapulae also elevates but is not a group in the app.
- Current data matches.

## Group
Back. Correct.

## Still picture
Not usable as is. stillAt 1.8 from three quarter lands right on the torn shoulder (threeQuarter t=1.88).

## Framing
Good; body fills the frame.

## Fix
Model fix prompt: "In build/author-dumbbell-shrug.js the clavicle elevation at the top (HIGH = 28 degrees on sc_r and sc_l) tears the shoulder skin: the deltoid caps split from the trunk in corners and the upper arms thin out (front view t=1.9 to 3.1). Lower HIGH to the largest value that deforms cleanly (try 15 to 18 degrees; a real shrug is about 5 to 8 cm of rise) or fix the shoulder and clavicle skin weights in the rig. Keep the hands under the shoulders. Rebuild exports/dumbbell-shrug.glb and check a zoomed Front view of the shoulders at t=2.5." If the skin weights are fixed in the rig, recheck every shrug in the library (band, barbell and cable shrugs use the same clavicle joint).
