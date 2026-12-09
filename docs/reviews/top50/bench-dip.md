# Bench Dip (Knees Bent) (bench-dip)

Verdict: fix needed (still picture time only)

## Name check
"Bench dip" / "triceps bench dip" is the common name; "(Knees Bent)" correctly marks the easier feet on floor, knees bent version. No change.

## Movement check (frames in frames/bench-dip/sheet.png)
- Right: back to a flat bench, hands on the edge beside the hips, fingers forward, knees bent about 90 degrees, feet flat on the floor.
- Right: hips slide just off the front edge, elbows bend to about 90 degrees as the hips drop below bench height, then press back to straight arms.
- Matches NASM: grip the bench edge behind you, lower until the elbows are about 90 degrees, press back up (https://www.nasm.org/resource-center/exercise-library/bench-dips).
- Small note: elbows flare out a little at the bottom in Front view; coaching cues prefer them pointing back. Not worth a model change.

## Muscles
- Main: Triceps. Helpers: Front shoulders, Chest. Correct (typical ExRx list: anterior deltoid and pectoralis major as synergists).

## Group
Arms. Correct.

## Still picture
Weak. stillAt 3.55 s is in the press phase with the arms almost straight, so the row picture looks like a man sitting on a bench. The bottom is 2.6 to 2.9 s; a still at 2.75 s clearly shows the dip (frames/_w8b_stilltest.png, third panel).

## Framing
Fine in Front and Side.

## Fix suggestion
top50.json (via gymbro/scripts/make-top50.py): "bench-dip" stillAt 3.55 to 2.75, keep stillView "threeQuarter", then re-run render-thumbs.py bench-dip.
