# EZ Barbell Curl (ez-barbell-curl)

Verdict: fix needed (still picture only)

## Name check
"EZ Barbell Curl" / "EZ bar curl" is the common name. No change.

## Movement check (frames in frames/ez-barbell-curl/sheet.png)
- Right: standing, EZ bar held underhand on the angled sections, bar at the thighs, arms straight. The bar shows the cambered shape.
- Right: curls to the upper chest with elbows near the sides, then lowers slowly to full extension.
- Matches StrengthLog: underhand grip on the angled parts, elbows close to the body, curl toward the chest (https://www.strengthlog.com/ez-curl/).

## Muscles
- Main: Biceps. Helpers: Forearms. Correct (StrengthLog: biceps and brachialis primary, forearm flexors secondary).

## Group
Arms. Correct.

## Still picture
Not good. The three quarter view at 1.8 s puts a weight plate right over the torso and the near forearm, so the curl is hard to read in the list row. Front view at the same time shows the curl clearly (checked: frames/_w8b_stilltest.png, first panel).

## Framing
Side view: the near plate hides the forearms and hands at the top of the curl. Front view clear.

## Fix suggestion
top50.json (via STILL_VIEW in gymbro/scripts/make-top50.py): "ez-barbell-curl" stillView "threeQuarter" to "front", keep stillAt 1.8, then re-run render-thumbs.py ez-barbell-curl.
