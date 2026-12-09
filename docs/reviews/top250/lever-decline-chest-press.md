# lever-decline-chest-press: Lever Decline Chest Press

**Verdict: FIX NEEDED (data, small)**

## Name
"Lever Decline Chest Press" is the library name; also "decline press machine". Fine.

## Movement (frames: frames/lever-decline-chest-press/side.png, threeQuarter.png, front.png, hands.png)
- Right: seated, back on a slightly reclined pad, feet flat, palms down on short horizontal grips, hands closed (hands.png). From beside the lower chest (t=2.3 to 2.9) the handles are pressed forward and down along the lever arc to long arms (t=0), then come back. Elbows stay fairly close to the trunk. Even both sides.
- Minor: at full extension the arms point about 40 degrees below level, so the hands finish just above the thighs. A little steep but within what decline machines do.
- Minor: in Front view the long lever arms cover the outer edges of the chest. Readable.

## Muscles
- Data now: Main Chest; Helpers Front shoulders, Triceps, Serratus.
- Sources: Saeterbakken et al. 2017, J Hum Kinet 57:61-71: chest (both heads), anterior deltoid and triceps activity in the decline press were all similar to the flat press (https://pmc.ncbi.nlm.nih.gov/articles/PMC5504579). Muyor et al. 2023, J Hum Kinet 87:23-34: seated chest press and bench press give similar chest, anterior deltoid and triceps activity (https://jhk.termedia.pl/Comparison-of-Muscle-Activity-between-the-Horizontal-Bench-Press-and-the-Seated-Chest,161468,0,2.html).
- Problem: the top 50 fix made lever-chest-press and every barbell press list Front shoulders and Triceps as main; this press is the same pattern, so the Working muscles card disagrees.

## Group
Chest. Correct.

## Still picture
threeQuarter at 3.51 s (mid press): body, handles and lever readable. OK.

## Framing
Good fill; the overhead frame is only a little taller than the seated head.

## Fix
Data: top250-next.json row lever-decline-chest-press "main": ["Chest", "Front shoulders", "Triceps"], "helpers": ["Serratus"]; in build/meta/lever-decline-chest-press.json (set in build/author-lever-decline-chest-press.js) move ant_deltoid_r/l and triceps_r/l from "synergist" to "target", as done for lever-chest-press.
