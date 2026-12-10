# dumbbell-farmers-carry: Dumbbell Farmers Carry

**Verdict: fix needed** (still picture time only)

## Name
"Farmers carry" / "farmer's walk". OK.

## Movement (frames/dumbbell-farmers-carry/side.png, front.png, threeQuarter.png)
- Right: stands tall with a dumbbell in each hand at the sides, arms long, shoulders set, hands closed on the handles; walks forward with short controlled steps (about 1.4 m), no lean or sway; stops with the feet together.
- Matches NSCA: keep the torso upright, walk slowly and under control, avoid lateral bending (https://www.nsca.com/education/articles/nsca-coach/increase-hip-and-trunk-stability-with-loaded-carries/).
- Cue c1 and c3 mention picking up and setting down with a hinge; the clip starts and ends already standing. Fine for a loop.

## Muscles
- Main: Forearms, Upper traps, Abs. Helpers: Side glutes, Glutes, Quads, Calves, Lower back.
- NSCA: may build grip strength and back endurance; abdominals active in stance and erector spinae in swing; gluteus medius active (same link).
- Ellestad et al. 2024, Int J Exerc Sci 17(1):480-490, bilateral dumbbell carry: longissimus and multifidus about 14 to 16 percent MVIC, external oblique 11 to 14, rectus abdominis 8 to 11 (https://pmc.ncbi.nlm.nih.gov/articles/PMC11042841).
- Data is acceptable. Optional: lower back is at least as active as abs in that study; could add Obliques as a helper. Not required.

## Group
Cardio (conditioning). Fine.

## Still picture
Weak. stillAt 0.0 s is the first frame: a man standing still with dumbbells, it does not read as a carry. Mid stride at about 1.9 s (threeQuarter sheet, t=1.93) shows the walk.

## Framing
The frame holds the whole walk path, so in Front the body starts small and far away (front.png t=0). Acceptable.

## Fix
top250-next.json (via gymbro/scripts/make-top250.py): "dumbbell-farmers-carry" stillAt 0.0 to 1.9, keep stillView "threeQuarter", then re-run render-thumbs.py dumbbell-farmers-carry.
