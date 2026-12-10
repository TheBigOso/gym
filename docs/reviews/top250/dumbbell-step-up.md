# dumbbell-step-up (Legs, rank 9)

**Verdict: fix needed** (framing; movement OK)

## Name
"Dumbbell Step-up" is the common name for the loaded step-up (NASM could not be fetched; the library reference is GymVisual #043112). Correct.

## Movement vs frames (frames/dumbbell-step-up/side.png, front.png, threeQuarter.png, front_t0.png)
- Right: dumbbells hang at the sides, neutral grip. Right foot goes onto a 45 cm flat bench (1.75 s), drives up to stand tall on top (2.6 to 3.5 s), left foot steps down behind (4.4 s), right foot follows (5.25 s), stand. The trailing foot rolls off its toes; trunk lean small; smooth path. Matches standard coaching.
- Small: the athlete steps onto the end of a long flat bench (seat end, pad running away). Real, but a box or the side of the bench is more usual.

## Muscles
- Main: Quads, Glutes. Helpers: Inner thighs, Hamstrings, Calves (library).
- EMG (PLoS ONE 2020, lateral step-up on a 40 cm box, https://pmc.ncbi.nlm.nih.gov/articles/PMC7112217): vastus medialis and lateralis highest, gluteus maximus and medius active, biceps femoris lowest. Quads and glutes main, hamstrings helper: correct.

## Group
Legs: correct.

## Framing issues
- The bench runs 1.5 m straight away from the athlete, so the scene box is 1.0 x 2.3 x 1.6 m and the body is drawn small in every view.
- Front looks down the length of the bench: the bench end hides both shins and feet at the start and end (front_t0.png, t=0) and the body is under half the frame height.
- Still (three quarter at 2.0 s, mid drive) is fine.

## Fix
Model fix prompt: "In build/author-dumbbell-step-up.js turn the bench 90 degrees so the athlete faces its long side (or swap in a 45 cm plyo box prop about 50 x 40 cm), keeping EDGE 22 cm and the 45 cm top. The scene box gets about 1 m shorter, the body fills more of the frame, and Front no longer looks through the bench end at the shins." Re-render Front at t=0 and check the feet are visible.
