# trap-bar-standing-shrug (Back, rank 18)

**Verdict: fix needed (hands do not close on the handles)**

## Name check
"Trap Bar Standing Shrug" (hex bar shrug). Fine.

## Movement check (frames/trap-bar-standing-shrug/front.png, threeQuarter.png, zoom.png, zoom_side.png at 0 and 1.9 s)
- Right: standing inside the hex frame, arms long, neutral grip on the side handles. Shoulders rise straight up toward the ears (0.8 to 1.8 s), hold, lower slowly. No arm bend, no shoulder rolling. Frame sits at mid thigh and stays level.
- Wrong: in the zoom the fingers are straight and spread on both hands; the handles sit in open palms, thumbs not around. Hands must wrap the handles.
- Small: shrug height is modest (about 4 cm) but readable in the front view.

## Muscles
- Library: main Upper traps, helper Upper back. The shrug is the classic upper trapezius exercise (CSCCa technique page, https://educ.jmu.edu/~strength/CSCCA/CSCCa_ex_tech_Barbell_Shrug.htm; Ekstrom et al. 2003, https://pubmed.ncbi.nlm.nih.gov/12774999/). Optional helper: Forearms (grip).

## Group
Back. Acceptable (library has no Traps group).

## Still picture
Three quarter at 1.8 s, top of the shrug. Good.

## Framing
- Side view looks down the bar sleeve; the near plate hides the hands and hips. Use {"yaw": -70, "pitch": 6}.

## Fix
1. Model fix prompt: "In build/author-trap-bar-standing-shrug.js, close both hands on the trap bar handles at every key (the same hand grip pose as the trap bar deadlift: fingers wrapped around the handle, thumb over the fingers); check the handle axis passes through the palm."
2. Data: side view {"yaw": -70, "pitch": 6} in the top 250 frames file.
