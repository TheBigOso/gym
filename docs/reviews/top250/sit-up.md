# sit-up: Sit-up (Core, rank 1)
Verdict: fix needed (data only: equipment)

## Name
"Sit-up". Correct.

## Movement (frames: frames/sit-up/side.png, threeQuarter.png)
- Right: on the back, knees bent about 95 degrees, feet flat, fingertips at the sides of the head, elbows wide. Head and shoulder blades curl up first (t=1.6), then the trunk keeps rising to sitting tall at 2.4 to 2.9 s, then rolls down low back first. Feet stay down, hands do not pull the head.
- Wrong: nothing in the movement.

## Muscles
- Main: Abs, Hip flexors. Helpers: Obliques, Quads. Correct (the Quads helper is the rectus femoris, a hip flexor).
- Andersson et al. 1997 (abdominal and hip flexor activation during training exercises): sit-up variants load both the abdominals and the hip flexors (iliopsoas, rectus femoris) (https://pubmed.ncbi.nlm.nih.gov/9118976/).
- JSCR 2015 29(12): traditional bent knee sit-up had high rectus femoris and external oblique activity (https://pubmed.ncbi.nlm.nih.gov/25970493/).

## Group
Core. Correct.

## Still picture
OK: t=2.4 three quarter, sitting tall.

## Framing
No issues.

## Fix suggestion
Data change in gymbro/src/data/top250-next.json, sit-up: equipment "Foot anchor (partner, strap or a fixed support)" becomes "Foot anchor (optional)". The model has no anchor and the feet stay down without one, so the list should not read as required. Or model fix prompt (build/author-sit-up.js): add a low padded foot bar over the ankles.
