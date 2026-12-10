# cable-half-kneeling-pallof-press: Cable Half Kneeling Pallof Press

**Verdict: fix needed (data only: equipment and helpers)**

## Name
Standard name ("half-kneeling Pallof press"). OK.

## Movement (frames/cable-half-kneeling-pallof-press/front.png, side.png, threeQuarter.png, zoom.png)
- Right: half kneeling side on to the cable, inside knee (nearest the anchor) down, outside foot forward. Cable runs level at chest height. Hands clasped on the handle (zoom.png) press straight out from the sternum to straight arms (about 1.7 to 2.3 s), hold, and return. Trunk and hips stay square, no turning. Matches Breaking Muscle cues: inside knee down, resistance in line with the sternum, press out and back (https://breakingmuscle.com/half-kneeling-pallof-press/).

## Muscles
- Main: Obliques, Abs. Correct.
- Helpers in data: Front shoulders, Chest, Triceps, Serratus. These only push a light handle out; Breaking Muscle states chest and shoulders are not significantly recruited and lists the glutes and hip muscles as the isometric helpers holding the pelvis. A 4 subject EMG pilot (International Journal of Exercise Science conference abstracts, Pallof press) measured obliques, rectus abdominis and erector spinae as the working muscles (https://digitalcommons.wku.edu/ijesab/vol8/iss9/12).
- Suggest helpers: Glutes, Lower back.

## Group
Core. Correct.

## Framing
- Side view: the tower stands between camera and body (side.png); render-thumbs.py must mark it see-through for Side. Front and three quarter clear.
- Still (3.1 s, three quarter): arms returning, readable.

## Fix
- Data (top250-next.json, cable-half-kneeling-pallof-press): equipment ["Cable"] to ["Cable machine (pulley at chest height)", "D-handle"]; helpers ["Front shoulders", "Chest", "Triceps", "Serratus"] to ["Glutes", "Lower back"].
- Optional matching meta change in build/author-cable-half-kneeling-pallof-press.js: move ant_deltoid, pec, triceps, serratus from synergist to stabilizer.
