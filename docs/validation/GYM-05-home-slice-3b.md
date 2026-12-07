# Validation: GYM-05 slice 3B (banner ad, Last session, Pro ends card, Unfinished workout card)

**Verdict: PASS.** No high or medium problems. Four low problems and a few notes are listed below. Nothing was fixed or committed.

Build checked: branch `gym-05-home-cards`, commit 93298d9, own copy in /tmp/val4-gymbro, `EXPO_PUBLIC_TEST_BUILD=1 npx expo export -p web --clear`, served on port 8086. Chrome via Playwright. Type check and lint are clean on the copy.

## Problems

1. **Low. The "resume or stop" question hides the bottom cards.**
   Steps: open `/?workout=1&proEnds=14&selected=Chest`, tap Next in the bar (the question "You have a workout in progress" opens), scroll to the bottom.
   Result at every size tried (360x740, 390x844, 700x900, 1024x768, 1440x900, 1440x500, 390x600): the bar grows by about 180 px and covers the whole Pro ends card (card bottom 485, bar top 302 at 360x740). Part of Last session is also behind it. The page cannot scroll further, so Keep Pro is out of reach until the question is answered or cancelled. The page's bottom padding (190 px) was sized for the closed bar. The question can be dismissed, so this is low. It breaks "never covers anything" only while the question is open. With the question closed, the last card ends 28 to 40 px above the bar at all 9 widths from 320 to 1440 (the 11 px overlap found in 3A is gone).

2. **Low (screen reader and keyboard). Focus is lost after Finish it now.**
   Steps: `/?unfinished=1`, Tab to Finish it now, press Enter. The card is replaced and keyboard focus falls to the page body, so the next Tab starts again from the top bar. "Workout finished." is announced (live region), but focus is not moved to the new Today card content.

3. **Low (screen reader). Keep Pro result is not announced.**
   Steps: `/?proEnds=5`, activate Keep Pro. The line "This will open the app store or billing page ... not connected yet." appears but has no live region or alert role, so a screen reader user hears nothing. Sighted users see it.

4. **Low (screen reader). The Pro ends sentence is a heading.**
   The whole line "Pro ends on 12 December. 5 days left." is exposed as a heading (level 1). A sentence with a date is not a title. Note that every heading in the app is level 1 (existing pattern, also true of Last session and Recent workouts).

## Notes (not defects, or only reachable by editing the address)

- `?proEnds=2.5` is accepted and shows "2.5 days left". `0`, `15`, `abc`, empty are ignored (Free plan, no card). `?proEnds=` with `?plan=pro` shows no card. Only the address can do this.
- Last session code paths not reachable from the address: a day with no earlier day shows no change line (correct by code), a change of exactly 0 would read "+0 kg from last time", a day with only bodyweight sets would read "N sets, 0 kg moved". Worth a decision when GYM-86 supplies real history.
- `?workout=1&unfinished=1`: the Workout in progress card wins. After Stop workout the Unfinished card appears. Resume on the Unfinished card turns Home into "Workout in progress" with no real workout behind it (stand-in). Fine for now, needs a rule when GYM-93 and GYM-92 are real.
- The Pro ends date is calculated when the card draws, in the device's local time. It would be stale if the app stayed open across midnight (not tested, by code reading).
- Keep Pro: the note makes the card taller. Because the card is last, nothing else moves (Last session y 285 and card y 470 before and after). The page just gets longer.

## Wire diagram, the four items: what the build does not do
- Unfinished: "Finish it now saves the checked sets" is not done, it only ends the old workout and shows "Workout finished." (documented, GYM-92). Resume opens the placeholder Workout page.
- Banner: the "first day has no ads, starts the next day" rule only works through `?noAds=1`. `?history=0` (brand new person) still shows the banner. Real source is GYM-111 (documented).
- Pro ends: the end date and day count come only from `?proEnds=` (GYM-199 and GYM-117, documented). Keep Pro opens nothing yet (documented, a line says so).
- Last session: new person sees nothing (wire says undecided, documented). Free locked card and Pro card match the wire.
- Everything else in the four wire items is done: see below.

## What I checked (all passed unless listed above)
- **Banner:** Free only. None for `?plan=pro`, `?proEnds`, `?noAds=1`. Labelled "Ad" with a stand-in line, under the tiles. Remove ads (click and Enter) goes to /go-pro.
- **Last session, Pro:** "7 sets, 2,240 kg moved" and "+590 kg from last time". By hand: yesterday 4x8x70 = 2,240 plus 3x15x0 = 0, 7 sets; 3 days ago 3x5x110 = 1,650; 2,240 minus 1,650 = +590. Shows "Yesterday". See stats goes to /stats (click and Enter). Placed after Recent workouts.
- **Last session, Free:** locked card, no numbers anywhere, no See stats, Go Pro goes to /go-pro (click and Enter). `?history=0`: nothing for Free and for Pro.
- **Pro ends:** only with `?proEnds` 1 to 14. Text for 9: "Pro ends on 16 December. 9 days left." (today is 7 December). 1: "8 December. 1 day left." 14: "21 December. 14 days left." Date math with a fake clock: 25 Dec +14 = 8 January, 31 Dec +1 = 1 January, 20 Feb 2027 +14 = 6 March, 20 Feb 2028 +10 = 1 March (leap year), 31 Jan +1 = 1 February, across US daylight saving changes, in UTC, Los Angeles and Auckland time zones (all equal local date plus N). Not shown on Free. Keep Pro stays on Home (path "/"), shows the note, nothing moves.
- **Unfinished:** replaces the Today card body, goal tag and Change stay (Change goes to Workout settings). Resume goes to /workout and Home then shows Workout in progress. Finish it now shows "Workout finished.", brings back Build today's workout; with picks it shows "Your workout today" and Start workout, and a selected group with no picks asks "Add exercises first?". Next bar still works and opens Pick exercises. No Start workout button while the card shows.
- **Combinations:** Free, Pro, Pro ends, unfinished, picks, selected groups, `?history=0`, `?workout=1`, all together at 360x740, 390x844, 600x800, 700x900, 759, 760, 800, 900x800, 1024x768, 1100x800, 1440x900. No sideways scroll anywhere (also 320x568). Last card clear of the Next bar at every size when the bar is closed (see problem 1 for the open question).
- **Search:** with text typed, results sit on top at phone, 800, 1024 and 1440 (banner does not show through, Today and Unfinished cards covered); Next bar hides while typing.
- **Tap size and contrast:** buttons 44 px high or more (Remove ads 80x44, See stats 63x44, Go Pro and Keep Pro 52 px). Muted text on card surface 7.7:1, orange link on surface 7.2:1, white 18.7:1.
- **Keyboard:** Tab reaches Remove ads, Go Pro; Enter and Space work on all new buttons; order follows the screen.
- **Screen reader:** buttons have names (Remove ads, Go Pro, See stats, Keep Pro, Resume workout, Finish it now); "Last session", "Unfinished workout" and the Pro ends line are headings; the Ad tag and text are plain text.
- **Console:** no errors or warnings in any run.
- **Wording:** no section symbol, no em or en dashes in the commit's code, change doc, check script. The change doc's numbers (16 December, 9 days, 2,240, +590) match the build.
- Screenshots viewed: phone Free and Pro bottoms, tablet with unfinished, search on tablet and desktop, phone with the question open.
