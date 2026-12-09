# cable-reverse-grip-pulldown: Cable Reverse Grip Pulldown

**Verdict: FIX NEEDED (model and data)**

## Name
OK; common name "Reverse Grip (Underhand) Lat Pulldown".

## Movement (frames: frames/cable-reverse-grip-pulldown/side.png, front.png, threeQuarter.png, zoom-threeQuarter-2.0.png, zoom-side-1.72.png)
- Right: seated on a flat bench facing the tower, underhand grip about shoulder width (44 cm), arms long at the top, bar pulled to the upper chest (1.72 s to 2.30 s) with elbows tucked, then back up.
- Wrong: in the bottom half of the pull the hands are open: fingers point up, thumbs up, palms flat behind the bar instead of curled under and around it (clearly seen at 2.0 s three quarter and 1.72 s side). The bar floats in front of open palms.
- Equipment list says only "Cable"; siblings say "Cable machine (high pulley)".

## Muscles
- Main: Lats. Helpers: Biceps, Upper back, Rear shoulders.
- Sources: Lusk et al. 2010, J Strength Cond Res 24(7):1895-1900, grip width and forearm orientation in the lat pulldown (https://pubmed.ncbi.nlm.nih.gov/20543740/) (pronated grip slightly higher lats than supinated; biceps similar). Buonsenso et al. 2025, J Funct Morphol Kinesiol 10(3):345, lats are the main muscle in every grip, biceps lower and more variable (https://pmc.ncbi.nlm.nih.gov/articles/PMC12452428/).
- Data matches. Optional: add "Forearms" like the sibling pulldowns.

## Group
Back. Correct.

## Still picture
stillAt 1.7 threeQuarter: bar at the chest, but this is where the open hands show. Weak until the grip is fixed.

## Framing
Front view is fully blocked: the tower stands between the camera and the body (the only pulldown in this group with the tower in front). Three quarter is clear.

## Fix
- Data: src/exercises/cable-reverse-grip-pulldown.json equipment "Cable" to "Cable machine (high pulley)".
- Model fix prompt: "cable-reverse-grip-pulldown (build/author-cable-reverse-grip-pulldown.js): keep the underhand grip but close the hands around the bar on every key: fingers wrap from below up and over the bar toward the lifter, thumb wraps the other way, palm facing the lifter. Check the bottom keys (bar at the upper chest) where the fingers now point up open; the grip mode 'handle' with palm toward -X leaves the fingers straight there; use the bar grip (as in the close grip pulldown) or force full finger curl. Keep the 4.6 s loop." Then re-render the still and frames.
- Framing: offset the front preset yaw about 25 degrees, or move the tower to behind the bench as in the sibling pulldowns.
