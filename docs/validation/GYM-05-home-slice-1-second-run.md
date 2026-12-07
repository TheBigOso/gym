# Validation: GYM-05 Home slice 1, second run

**Verdict: PASS.** All 8 earlier problems are fixed. No blocking problem. Two small new findings.

Branch gym-05-home-frame (18a54c9), test build served on port 8084, my own Playwright scripts (Chrome, no sandbox).

## The 8 earlier problems
1. Tiles 600 to 1100: PASS. Widths 600, 640, 700, 768, 820, 900, 1024, 1100 at height 900: narrowest tile 146, 160, 180, 202, 220, 132, 173, 140 px. Also swept 847 to 1280: narrowest 135 px.
2. Names mid word: PASS. No name wraps to a second line at any of those widths. Stacked below 760 of content width (window 847 and narrower with the rail), side by side from 848.
3. Enter on a tile: PASS. One press selects, the next unselects. Space also works once.
4. Unselecting the missing group while the question is open: PASS. With Legs and Glutes missing, unselecting Legs updates the text to "Glutes". Unselecting both closes it and Start workout is back.
5. Stopped message: PASS. Stop gives "Workout stopped." with no claim about saved sets. Start now clears it, and it is gone after Cancel and after a tile press.
6. Resize across 600 and 1024 with the question open: PASS. Sizes 1100, 1000, 700, 590, 500, 1030, 1100, 800: question open at every one.
7. Cardio only, Stretching only, or both: PASS. No question, goes to /workout, and "Cardio and Stretching are coming soon." shows on coming back. Mixed with a group that has picks: starts with no question. Mixed with a group that has none (Cardio and Legs): asks about Legs only.
8. With picks the card reads "Your workout today", "Chest and Back: 3 exercises", Start workout. Same on phone.

## New checks
- Layout switching: 1024x768, 1000x800, 1010x800, 1100x800, 1440x900 are side by side. 800x900, 768x1024, 820x1180 are stacked (Today card above tiles, 3 per row). 360 and 390 are stacked with 2 per row. No jump or breakage near the switch point.
- Next bar never hides the last tile at the end of the scroll. Tile bottom against bar top: 800x900 724/738, 1024x768 488/606, 820x1180 724/1018, phone 589/629, 360 485/525.
- No sideways scroll at any size tested.
- Tap targets: every Home control is at least 44 px.
- Other screens (pick-exercises, workout, workout-settings, stats, social, sign-in, menu, profile) return 200 and show content. No console or page errors in any run.
- `npx tsc --noEmit` and `npx eslint . --max-warnings 0`: clean.
- Screenshots looked at: phone 390, 820x1180, 1024x768, 1440x900. All look right: no clipped names, no overlap with the bar at the end of scroll, Today card in the right place.

## New problems (small)
A. Once the question has been closed by unselecting every missing group, selecting a missing group again reopens the question on its own, without pressing Start workout. See: `?picked=Chest:2&selected=Legs,Glutes`, Start workout, unselect both, select Legs. Cause: the "asking" flag stays set. Clearing it when the question closes would fix it.
B. Focus goes to the page body when the question opens (already listed as a known small finding).

## Not fixed, as the change note says
Focus on open and close, tile behind the bar when keyboard focused, Tab order of the Today card on wide screens, missing button icons, Next with nothing selected. Nothing new to say on these.

## Note
Cardio selected with no picks anywhere shows no Start workout button (the button needs a pick). That fits the wire diagram's hidden Start with no picks, but the decision's "the plan starts" cannot happen from Home in that case. Worth a decision.

## Not checked
Real phone, screen reader, touch gestures. The stop message was tested with Stop, then Start, then back, but the back step used a reload-style address that re-applies the test parameters, so I read the code (Start clears the message) to confirm.
