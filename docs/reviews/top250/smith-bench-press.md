# smith-bench-press: Smith Bench Press

**Verdict: OK (optional still view change)**

## Name
"Smith Bench Press" is the library name; also "Smith machine bench press". Fine.

## Movement (frames: frames/smith-bench-press/side.png, front.png, threeQuarter.png)
- Right: lies flat, feet planted, overhand grip about 1.5 shoulder widths, hands closed on the bar (front.png). The bar starts over the shoulders on straight arms, comes straight down the rails to the mid chest (t=2.5 to 3.1), elbows about 50 to 60 degrees from the trunk, and goes straight back up. Vertical path is right for a Smith machine. Bench square under the rails; pegs and safety stops in sensible places.
- Wrong: nothing material.

## Muscles
- Data: Main Chest, Front shoulders, Triceps; Helpers Serratus. Matches barbell-bench-press in the top 50.
- Sources: Schick et al. 2010, J Strength Cond Res 24(3): Smith and free weight bench press gave no difference in pectoralis major or anterior deltoid activity; only the medial deltoid (a stabilizer) was higher with free weights (https://pubmed.ncbi.nlm.nih.gov/20093960/, summary read at https://www.cooperinstitute.org/blog/smith-machine-versus-free-weight-bench-a-battle-of-goals; PubMed itself served a captcha). Stastny et al. 2017 for bench press prime movers (https://pmc.ncbi.nlm.nih.gov/articles/PMC5295722).

## Group
Chest. Correct.

## Still picture
threeQuarter at 3.7 s (mid press): the near plate overlaps the head and the body is small inside the tall frame. Readable, but front at 3.7 s shows the bar, both arms and the chest more clearly.

## Framing
- The Smith frame (2.38 m tall) sets the box, so the lying body fills only about a third of the frame height in every view.
- Side view: the near plate hides the chest and face at the bottom of each rep (like barbell-bench-press). Front and three quarter are clear.

## Fix
Optional data: top250-next.json row smith-bench-press "stillView": "front" (keep "stillAt": 3.7). Optional model, low priority: lower the Smith frame top to about 2.1 m in build/families/gear-smith.js so the body fills more of the picture.
