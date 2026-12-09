# lever-chest-press: Lever Chest Press

**Verdict: FIX NEEDED (data, small)**

## Name
"Lever Chest Press" is the library (GymVisual) name; the everyday name is "Machine Chest Press" or "Seated Chest Press". Kept by plan; consider a display alias later.

## Movement (frames: frames/lever-chest-press/sheet-side.png, sheet-threeQuarter.png)
- Right: seated, back on the pad, feet on the floor; handles start beside the chest, pressed forward along the lever arc to long arms and back. Elbows travel back and out at a moderate angle. Path and range look right.
- Minor: at the bottom (2.58 s) the hands sit a little low, around the lower chest, while the cue says handles level with the middle of the chest. Not worth a model change.

## Muscles
- Current: Main: Chest. Helpers: Front shoulders, Triceps, Serratus.
- Sources: Muyor, Rodriguez-Ridao and Oliva-Lozano 2023, J Hum Kinet 87:23-34: the seated chest press and the bench press give similar activity in the chest, anterior deltoid and triceps; anterior deltoid did not differ between them (https://jhk.termedia.pl/Comparison-of-Muscle-Activity-between-the-Horizontal-Bench-Press-and-the-Seated-Chest,161468,0,2.html). Stastny et al. 2017 for press prime movers (https://pmc.ncbi.nlm.nih.gov/articles/PMC5295722).
- Problem: the three free weight presses and the push-up list Front shoulders and Triceps as main, this press lists them as helpers. Same movement, so the Working muscles card disagrees with itself across the Chest group.

## Group
Chest. Correct.

## Still picture
OK but the near red lever arm crosses in front of the chest in the three quarter still. Readable.

## Framing
Good fill; the machine is about as tall as the seated body.

## Fix
Data: make-top50.py builds main from the meta "target" list, so move ant_deltoid_r/l and triceps_r/l from "synergist" to "target" in build/meta/lever-chest-press.json (or add a muscle override in make-top50.py), then rebuild so top50.json row lever-chest-press reads "main": ["Chest", "Front shoulders", "Triceps"], "helpers": ["Serratus"]. Optional: STILL_VIEW to a slightly more frontal angle so the lever arm does not cover the chest.
