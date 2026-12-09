# smith-incline-wide-grip-bench-press: Smith Incline Wide Grip Bench Press

**Verdict: FIX NEEDED (data: muscles and activation; still view)**

## Name
Library name, accurate: incline bench in a Smith machine with a wide grip. Fine.

## Movement (frames: frames/smith-incline-wide-grip-bench-press/side.png, front.png, threeQuarter.png)
- Right: back pad at about 30 degrees, feet planted, wide overhand grip (hands about twice shoulder width, closed on the bar). The bar comes straight down the rails to the upper chest (t=2.5 to 3.1), elbows out about 65 degrees, and back up to straight arms over the shoulders. Vertical bar path matches the machine.
- Wrong: nothing in the motion.

## Muscles
- Data now: Main Chest; Helpers Front shoulders, Triceps, Serratus. Meta activation peaks: triceps 0.95, front delt 0.85, chest 0.8 (triceps highest).
- Sources: Rodriguez-Ridao et al. 2020, IJERPH 17(19):7339: at 30 degrees the anterior deltoid is clearly more active than flat (about 33 vs 26 percent MVIC), upper chest a little higher, triceps unchanged and low (https://pmc.ncbi.nlm.nih.gov/articles/PMC7579505/). Saeterbakken et al. 2017, J Hum Kinet 57:61-71: triceps activity on the incline was about 58 percent lower than flat; anterior deltoid higher than decline (https://pmc.ncbi.nlm.nih.gov/articles/PMC5504579). Saeterbakken et al. 2021, IJERPH 18:6444: wide grip gives lower triceps activity than narrow, chest and anterior deltoid unchanged (https://pmc.ncbi.nlm.nih.gov/articles/PMC8296276).
- Problem: incline plus wide grip is the case where the front shoulders work most and the triceps least, but the meta has triceps as the strongest muscle, and the data lists Front shoulders only as a helper while flat Smith and barbell presses list it as main.

## Group
Chest. Correct.

## Still picture
threeQuarter at 3.7 s: the near plate covers the face and upper chest. Front at 3.7 s is clear.

## Framing
Same as smith-bench-press: tall frame, body about a third of the frame height; Side view has the plate over the chest.

## Fix
1. Data: top250-next.json row smith-incline-wide-grip-bench-press "main": ["Chest", "Front shoulders"], "helpers": ["Triceps", "Serratus"]. Meta build/meta/smith-incline-wide-grip-bench-press.json: move ant_deltoid_r/l from "synergist" to "target".
2. Activation (set in build/author-smith-incline-wide-grip-bench-press.js or its family gear-g3lower.js smithPressAuthor): peak pec about 0.9, ant_deltoid about 0.9, triceps about 0.55, then rebuild.
3. Data: "stillView": "front" (keep 3.7).
