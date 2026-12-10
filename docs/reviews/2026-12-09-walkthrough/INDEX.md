# GYM-41 walkthrough, step 1: capture of the current app

Committed copy: logs, index and tools only. Screenshots are in /home/claude/wt/walkthrough/ (not committed).

Build: test build web export (EXPO_PUBLIC_TEST_BUILD=1, server switch off) of origin/main f03d88f, branch gym41-walkthrough, served on port 8900.
Walked with Playwright (Chrome) on 2026-12-09 at phone 390x844, tablet 820x1180 and desktop 1440x900.
Each journey folder has one folder per size with a screenshot for every step (NN-step.png) and log.md: every tap, where it went, the running tap count, and the dead ends or confusing moments.
Tap counts include typing into a box as one tap; opening an address directly (only for the test sign in and a few J7 screens with no button to reach them) is not counted.

## Journeys

| Journey | Phone taps | Tablet taps | Desktop taps | Screenshots (p/t/d) | Dead ends or confusing moments (p/t/d) |
|---|---|---|---|---|---|
| [J1 First launch: sign in (test), ad, Home, find a chest exercise](j1-first-launch/) | 7 | 7 | 7 | 12/12/12 | 2/2/2 |
| [J2 Full planned workout: 3 exercises from 2 groups, start, log with plus/minus, swap, finish, stats, Home](j2-planned-workout/) | 34 | 34 | 34 | 38/38/38 | 2/2/2 |
| [J3 Detours mid workout: Social, Leaderboard, AI coach, back to the workout](j3-detours/) | 21 | 21 | 21 | 29/29/29 | 1/1/1 |
| [J4 Search: top bar search, open the exercise, play the 3D model, change angle](j4-search/) | 5 | 5 | 5 | 7/7/7 | 2/2/2 |
| [J5 Saved workouts: save, find later, start again](j5-saved-workouts/) | 21 | 21 | 21 | 23/23/23 | 3/3/3 |
| [J6 Settings: workout goal, profile edits, privacy, sign out](j6-settings/) | not run | not run | not run | 0/0/0 | -/-/- |
| [J7 Free vs Pro: every Pro lock, Go Pro and back](j7-free-vs-pro/) | not run | not run | not run | 0/0/0 | -/-/- |

### Taps to reach each point


**J1 First launch**

- phone (390x844): ad 3, Home 4, chest list 6, chest exercise open 7. [log](j1-first-launch/phone/log.md)
- tablet (820x1180): ad 3, Home 4, chest list 6, chest exercise open 7. [log](j1-first-launch/tablet/log.md)
- desktop (1440x900): ad 3, Home 4, chest list 6, chest exercise open 7. [log](j1-first-launch/desktop/log.md)

**J2 Full planned workout**

- phone (390x844): Your workout 7, first set ready 8, 2 sets logged 18, swapped 26, stats 33, Home 34. [log](j2-planned-workout/phone/log.md)
- tablet (820x1180): Your workout 7, first set ready 8, 2 sets logged 18, swapped 26, stats 33, Home 34. [log](j2-planned-workout/tablet/log.md)
- desktop (1440x900): Your workout 7, first set ready 8, 2 sets logged 18, swapped 26, stats 33, Home 34. [log](j2-planned-workout/desktop/log.md)

**J3 Detours mid workout**

- phone (390x844): Your workout 7, first set ready 8, workout going 13, back from Social 15, back from Leaderboard 17, back from AI coach 19, back from Ask coach 21. [log](j3-detours/phone/log.md)
- tablet (820x1180): Your workout 7, first set ready 8, workout going 13, back from Social 15, back from Leaderboard 17, back from AI coach 19, back from Ask coach 21. [log](j3-detours/tablet/log.md)
- desktop (1440x900): Your workout 7, first set ready 8, workout going 13, back from Social 15, back from Leaderboard 17, back from AI coach 19, back from Ask coach 21. [log](j3-detours/desktop/log.md)

**J4 Search**

- phone (390x844): exercise open 2, model playing 3, angle changed 5. [log](j4-search/phone/log.md)
- tablet (820x1180): exercise open 2, model playing 3, angle changed 5. [log](j4-search/tablet/log.md)
- desktop (1440x900): exercise open 2, model playing 3, angle changed 5. [log](j4-search/desktop/log.md)

**J5 Saved workouts**

- phone (390x844): Your workout 7, first set ready 8, stats 14, saved 15, saved list 18, started again 21. [log](j5-saved-workouts/phone/log.md)
- tablet (820x1180): Your workout 7, first set ready 8, stats 14, saved 15, saved list 18, started again 21. [log](j5-saved-workouts/tablet/log.md)
- desktop (1440x900): Your workout 7, first set ready 8, stats 14, saved 15, saved list 18, started again 21. [log](j5-saved-workouts/desktop/log.md)

### Dead ends and confusing moments, by journey


**J1 First launch**

- phone: The ad runs about 11 seconds before Home opens; the walk used the Skip (test only) button, which real users will not have.
- phone: (reviewer note) On phone the floating "0 muscle groups picked / Next" bar covers the second row of muscle group tiles on Home.
- tablet: The ad runs about 11 seconds before Home opens; the walk used the Skip (test only) button, which real users will not have.
- tablet: (reviewer note) On phone the floating "0 muscle groups picked / Next" bar covers the second row of muscle group tiles on Home.
- desktop: The ad runs about 11 seconds before Home opens; the walk used the Skip (test only) button, which real users will not have.
- desktop: (reviewer note) On phone the floating "0 muscle groups picked / Next" bar covers the second row of muscle group tiles on Home.

**J2 Full planned workout**

- phone: (reviewer note) Done on Stats (Free) does not go Home: it opens a locked Leaderboard "Unlock with Pro" card (/leaderboard?after=workout). Getting Home takes one more tap (Done on that card), so the real count to Home is 35, and the last screenshot shows the Leaderboard upsell, not Home.
- phone: (reviewer note) The 3 exercises from 2 groups, start, set logging with plus/minus, swap (Related, Swap it in) and Finish all worked without a dead end. Each set takes 5 taps (open, plus, plus, minus, done).
- tablet: (reviewer note) Done on Stats (Free) does not go Home: it opens a locked Leaderboard "Unlock with Pro" card (/leaderboard?after=workout). Getting Home takes one more tap (Done on that card), so the real count to Home is 35, and the last screenshot shows the Leaderboard upsell, not Home.
- tablet: (reviewer note) The 3 exercises from 2 groups, start, set logging with plus/minus, swap (Related, Swap it in) and Finish all worked without a dead end. Each set takes 5 taps (open, plus, plus, minus, done).
- desktop: (reviewer note) Done on Stats (Free) does not go Home: it opens a locked Leaderboard "Unlock with Pro" card (/leaderboard?after=workout). Getting Home takes one more tap (Done on that card), so the real count to Home is 35, and the last screenshot shows the Leaderboard upsell, not Home.
- desktop: (reviewer note) The 3 exercises from 2 groups, start, set logging with plus/minus, swap (Related, Swap it in) and Finish all worked without a dead end. Each set takes 5 taps (open, plus, plus, minus, done).

**J3 Detours mid workout**

- phone: (reviewer note) The Resume bar showed on Social, Leaderboard and AI coach at every size and Resume always returned to the workout in 1 tap. Ask coach from inside the exercise opens the full AI coach screen (not a sheet over the set); Resume brought it back.
- tablet: (reviewer note) The Resume bar showed on Social, Leaderboard and AI coach at every size and Resume always returned to the workout in 1 tap. Ask coach from inside the exercise opens the full AI coach screen (not a sheet over the set); Resume brought it back.
- desktop: (reviewer note) The Resume bar showed on Social, Leaderboard and AI coach at every size and Resume always returned to the workout in 1 tap. Ask coach from inside the exercise opens the full AI coach screen (not a sheet over the set); Resume brought it back.

**J4 Search**

- phone: (reviewer note) Top bar search for "bench" lists Bench Dip on Floor, Bench Dip (Knees Bent), Bench Dip with Legs on Bench and Crunch (on bench) above Barbell Bench Press (6th). The walk opened the first result, Bench Dip on Floor. A gym-goer looking for bench press has to read down the list.
- phone: (reviewer note) The exercise opens on the Workout screen with "Viewing, not in today's workout"; the 3D model needed a scroll on phone before Play and the angle buttons were in view.
- tablet: (reviewer note) Top bar search for "bench" lists Bench Dip on Floor, Bench Dip (Knees Bent), Bench Dip with Legs on Bench and Crunch (on bench) above Barbell Bench Press (6th). The walk opened the first result, Bench Dip on Floor. A gym-goer looking for bench press has to read down the list.
- tablet: (reviewer note) The exercise opens on the Workout screen with "Viewing, not in today's workout"; the 3D model needed a scroll on phone before Play and the angle buttons were in view.
- desktop: (reviewer note) Top bar search for "bench" lists Bench Dip on Floor, Bench Dip (Knees Bent), Bench Dip with Legs on Bench and Crunch (on bench) above Barbell Bench Press (6th). The walk opened the first result, Bench Dip on Floor. A gym-goer looking for bench press has to read down the list.
- desktop: (reviewer note) The exercise opens on the Workout screen with "Viewing, not in today's workout"; the 3D model needed a scroll on phone before Play and the angle buttons were in view.

**J5 Saved workouts**

- phone: (reviewer note) Done on Stats (Free) opens the locked Leaderboard upsell, not Home (same as J2).
- phone: (reviewer note) Saved workouts are found under Workout, step 1 Groups (the Menu line "Saved workouts" goes to the same Pick exercises screen). Loading the new save asked "Replace today's picks?" because the finished workout's picks were still loaded, an extra confirm right after finishing.
- phone: (reviewer note) There is no saved-workout detail screen: loading goes straight back to the picks, then Start workout.
- tablet: (reviewer note) Done on Stats (Free) opens the locked Leaderboard upsell, not Home (same as J2).
- tablet: (reviewer note) Saved workouts are found under Workout, step 1 Groups (the Menu line "Saved workouts" goes to the same Pick exercises screen). Loading the new save asked "Replace today's picks?" because the finished workout's picks were still loaded, an extra confirm right after finishing.
- tablet: (reviewer note) There is no saved-workout detail screen: loading goes straight back to the picks, then Start workout.
- desktop: (reviewer note) Done on Stats (Free) opens the locked Leaderboard upsell, not Home (same as J2).
- desktop: (reviewer note) Saved workouts are found under Workout, step 1 Groups (the Menu line "Saved workouts" goes to the same Pick exercises screen). Loading the new save asked "Replace today's picks?" because the finished workout's picks were still loaded, an extra confirm right after finishing.
- desktop: (reviewer note) There is no saved-workout detail screen: loading goes straight back to the picks, then Start workout.

## Not finished

- J6 and J7 did run once at all three sizes (J6 18 taps on phone and tablet; J7 27 taps on phone and tablet, 7 Pro locks found). On desktop the walk script looked for the phone menu button and profile button, but desktop uses the side menu and account chip, so it logged false dead ends. I deleted those folders to rerun with a fix (tools/journeys.py, menu_line and open_profile), but the work was stopped before the rerun got the lock. Rerun them with: python3 tools/journeys.py J6 J7.
- Finding from the first J7 run (all sizes): Back on Go Pro always goes Home, not back to the screen with the lock (Leaderboard, AI coach, Stats, Profile, Weight class, the ad). The Profile tag-number lock does not open Go Pro.
- Finding from the first J6 run: Save on Workout settings returns to the Menu it was opened from; Home then shows "Your goal: strength" and a saved note.

## The 18 screens

One capture of every screen on the wire diagram at each size, signed in with the test "current session" (a workout in progress), opened by address. Opening by address reloads the app, which clears the in-memory workout, so 5 Workout and 6 Stats show their empty states here; see J2 for the Workout screen mid workout and Stats after Finish. Folder: [screens/](screenshots not committed).

| # | Screen | Phone | Tablet | Desktop |
|---|---|---|---|---|
| 1 | Sign in | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |
| 2 | Free plan ad | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |
| 2a | Go Pro | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |
| 3 | Home | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |
| 4 | Pick exercises | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |
| 4a | Search all exercises | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |
| 5 | Workout | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |
| 6 | Stats | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |
| 7 | Leaderboard | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |
| 7a | Weight class | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |
| 8 | Social | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |
| 8a | Consent | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |
| 9 | Profile | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |
| 9a | Progress photos | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |
| 10 | AI coach | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |
| 11 | Workout settings | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |
| 12 | Developer panel | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |
| 13 | Menu | [png](screenshots not committed) | [png](screenshots not committed) | [png](screenshots not committed) |

Screenshots are not committed to the repo. Scripts that made them: tools/journeys.py and tools/lib.py in this folder.
