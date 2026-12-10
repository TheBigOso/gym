# barbell-stiff-legged-deadlift: Barbell Stiff Legged Deadlift

Verdict: fix needed (group)

## Name
Common ("stiff leg deadlift", "straight leg deadlift"). OK.

## Movement (frames/barbell-stiff-legged-deadlift/side.png, front.png, threeQuarter.png, close-side.png)
- Right: stands tall, feet hip width, overhand grip just outside the legs (measured), knees just unlocked and kept still, hips pushed back, bar lowered close to the legs to mid shin (bar 0.33 m at 3.0 s, measured), back up to standing. Matches the library cues.
- Checked: the plates stay 10 cm above the floor at the bottom (measured); the sheet only looks like they dip below the feet.
- Hands: closed around the bar in every frame (measured).
- Note: Coratella et al. 2022 define the stiff leg deadlift with straight knees, starting and ending with the weight on the floor. Many gyms do it from standing as here; fine for a demo.

## Muscles
- Data: main Hamstrings, Glutes; helpers Lower back, Inner thighs. Matches the library.
- Coratella et al. 2022 (IJERPH 19:1903, https://pmc.ncbi.nlm.nih.gov/articles/PMC8835508): the stiff leg deadlift favoured gluteus maximus over the Romanian; biceps femoris and erector spinae similar between them.
- Martin-Fuentes et al. 2020 (PLoS ONE, https://pmc.ncbi.nlm.nih.gov/articles/PMC7046193/): high erector spinae and hamstring activity, low quads. Lower back as helper fits.

## Group
Wrong for this app. Main muscles are hamstrings and glutes, and the same lift elsewhere sits in Legs: dumbbell-romanian-deadlift (top 50) and dumbbell-stiff-leg-deadlift (this list) are both Legs. The plan only keeps Back because the library lists it there.

## Framing
- Still (threeQuarter, 3.6 s): bottom of the hinge, bar at the shins. OK.
- Side: near plate covers the hands and knees; seeThrough handles it.

## Fix
Data only: in gymbro/src/data/top250-next.json (and docs/plans/top250.md row 98) change group of barbell-stiff-legged-deadlift from "Back" to "Legs" and recompute rankInGroup.
