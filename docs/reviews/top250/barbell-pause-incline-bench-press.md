# barbell-pause-incline-bench-press: Barbell Pause Incline Bench Press

Verdict: fix needed (library text only; model OK)

## Name
Clear and common ("paused incline bench press"). The plan uses it as the incline barbell press; the pause is a fine extra.

## Movement (frames/barbell-pause-incline-bench-press/side.png, front.png, threeQuarter.png)
- Right: bench at about 30 degrees, feet planted, overhand grip about 1.5 shoulder widths (thumbs point inward, measured), bar unracked over the shoulders, lowered to the upper chest, held about 2 s (2.6 to 4.6 s), pressed back over the shoulders. Stands at the head end.
- Hands: fingers wrap the bar in every frame (fingertips about 165 degrees around the bar from the palm, measured with frames/_tool_g01/handcheck.py).
- Wrong: nothing in the model.

## Muscles
- Data: main Chest; helpers Front shoulders, Triceps. Library agrees (pec target; front delt and triceps synergists).
- Rodriguez-Ridao et al. 2020 (IJERPH 17:7339, https://pmc.ncbi.nlm.nih.gov/articles/PMC7579505): upper pectoralis peaks at 30 degrees, front delt rises with incline, triceps flat across angles.
- Saeterbakken et al. 2017 (J Hum Kinet 57:61, https://pmc.ncbi.nlm.nih.gov/articles/PMC5504579): incline lowers triceps activity 58 to 63 percent versus flat. Supports triceps as helper.
- NASM incline barbell bench press lists clavicular pec and triceps as primary, front delt secondary (https://www.nasm.org/resource-center/exercise-library/incline-barbell-bench-press). Sources split on front delt; data is acceptable.
- ACSM had no incline page; ExRx blocks automated reading.

## Group
Chest. Correct.

## Framing
- Still (threeQuarter, 5.0 s): bar rising off the chest after the pause, body and bench readable. OK.
- Side: near plate covers the chest; the generated seeThrough list handles this as in the top 50.

## Fix
Text only, in /home/claude/work/gym src/exercises/barbell-pause-incline-bench-press.json (then rebuild build/meta):
- line 70 prescription.load: replace "the underhand grip is harder to control" with "the pause removes the bounce" (the grip is overhand per cue c1 and the model).
- lines 207 and 208 (pec notes): drop "and the underhand grip"; lines 219 and 220 (forearm_flexors notes): "underhand grip" to "overhand grip".
- line 63 breathing.cadence: "a light touch" to "a 2 s pause on the chest" to match the timeline.
