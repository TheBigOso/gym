# barbell-wide-grip-upright-row: Barbell Wide Grip Upright Row

Verdict: fix needed (library text only; model OK)

## Name
Clear ("wide grip upright row"). OK.

## Movement (frames/barbell-wide-grip-upright-row/front.png, side.png, threeQuarter.png)
- Right: stands tall, overhand grip well outside the shoulders (thumbs in, measured), bar against the thighs, elbows lead the bar straight up close to the body until the elbows reach about shoulder height and the bar the lower chest, then lowers under control. Matches the library cues.
- Hands: closed around the bar in every frame (measured).
- Wrong: nothing in the model.

## Muscles
- Data: main Side shoulders, Upper traps; helpers Front shoulders, Biceps, Serratus, Forearms. Matches the library.
- McAllister et al. 2013 (J Strength Cond Res 27:181, grip width in the upright row, https://oasis.library.unlv.edu/kns_fac_articles/14/): deltoid and trapezius study; the library notes deltoid activity rose with grip width. Only the citation page could be read.
- Wikipedia (Upright row, https://en.wikipedia.org/wiki/Upright_row): works the trapezius, deltoids and biceps; a narrow grip shifts work to the trapezius. It also says ACSM considers the upright row contraindicated because of internal rotation and impingement risk, and that keeping the bar below chest height helps. The model stops at the lower chest, which is the safer version.

## Group
Shoulders. Correct.

## Framing
- Still (threeQuarter, 2.0 s): top position, elbows high. OK.
- Side: near plate covers the hands and chest; seeThrough handles it. Front: clear.

## Fix
Text only, in /home/claude/work/gym src/exercises/barbell-wide-grip-upright-row.json (then rebuild build/meta), copied from the dumbbell version:
- line 74 prescription.load: "User-chosen dumbbells" to "User-chosen barbell load".
- line 378 phase label: "Dumbbells in front of the thighs" to "Bar in front of the thighs".
- lines 212 and 213 (lat_deltoid notes): drop "dumbbells let the hands sit about shoulder width"; lines 216 and 217 (ant_deltoid notes): "if the dumbbells drift forward" to "if the bar drifts forward".
- Optional: add a safety line that ACSM advises against the upright row for people with shoulder impingement.
