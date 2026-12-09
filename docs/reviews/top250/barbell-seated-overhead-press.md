# barbell-seated-overhead-press: Barbell Seated Overhead Press

Verdict: fix needed (library text only; model OK)

## Name
Common ("seated barbell shoulder press", "seated military press"). OK.

## Movement (frames/barbell-seated-overhead-press/side.png, front.png, threeQuarter.png, close-side.png)
- Right: sits tall on the end of a flat bench, feet flat and wide, overhand grip just outside the shoulders, bar starts at chin height, pressed straight up past the face to lockout, lowered back to the chin. The bar clears the face (close-side.png, ghosted plates).
- ACE seated shoulder press (https://www.acefitness.org/resources/everyone/exercise-library/43/seated-shoulder-press/): grip slightly wider than the shoulders, lower to the front of the shoulders at about chin height, press straight overhead. Matches. ACE uses a back-supported press bench; the library chose a flat bench and lists it, so no change.
- Hands: closed around the bar in every frame (measured).

## Muscles
- Data: main Front shoulders, Side shoulders; helpers Triceps, Upper traps, Serratus, Chest. Matches the library and the seated dumbbell press in the top 50.
- Saeterbakken and Fimland 2013 (J Strength Cond Res, seated and standing barbell and dumbbell presses; used in the top 50 review) measured the deltoids and triceps in these presses.
- Coratella et al. 2022 (Front Physiol 13:825880, https://pmc.ncbi.nlm.nih.gov/articles/PMC9354811): front barbell presses load the deltoids, with more pectoralis than behind the neck presses and similar upper trapezius. Supports Chest and Upper traps as helpers.

## Group
Shoulders. Correct.

## Framing
- Still (threeQuarter, 1.4 s): bar passing the forehead. OK.
- Side: near plate covers the head during the press; seeThrough handles it. Front: clear.

## Fix
Text only, in /home/claude/work/gym src/exercises/barbell-seated-overhead-press.json (then rebuild build/meta), copied from a half kneeling exercise:
- line 36 laterality: "Bilateral (staggered half-kneeling stance)" to "Bilateral".
- line 37 authoredSide: "right" to "bilateral".
- lines 219 and 220 (obliques notes): "on the staggered base" to "while seated".
