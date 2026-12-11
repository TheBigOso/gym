# a01-user-flow: openGym's end-to-end flow compared with gymbro

Agent: a01-user-flow (analyst). Date: 2026-12-11.
Sources: opengym.ch (home page, #screens and #features sections, docs.html, routines/), the App Store listing, and Ryan's screenshot of openGym's Home (docs/research/media/opengym-week-calendar.png). The demo page (opengym.ch/demo/) is a script-only web app and gave no readable text. The screenshot images on opengym.ch could not be downloaded (the network blocks direct downloads from that host), so tap counts for openGym are partly estimated and marked as such.

## 1. What I found about openGym's flow

### First open
- The phone app needs "No account, no server, no setup"; the phone is the account and data stays on it (https://opengym.ch/, https://opengym.ch/docs.html). Connecting to a self-hosted server is optional, later, under Settings, Account, "Connect to my server" (docs.html).
- Free, no subscription, no ads, no telemetry; App Store privacy label "Data Not Collected" (https://opengym.ch/, https://apps.apple.com/app/id6822275400).
- Starter plans exist (Push/Pull/Legs, Upper/Lower, Full Body, 5x5) (App Store listing). The site does not describe a first-run wizard. "Freestyle sessions: train without a plan and pick exercises as you go" is supported (docs.html).
- Getting a plan: the public routine directory at https://opengym.ch/routines/ lists 21 free routines with search, sort (Newest, Most copied, A to Z, Shortest sessions), filters (goal, days a week, session length, equipment with "Only what I picked", level, muscle focus, split, language) and quick chips (No equipment, At home, Beginner friendly, 30 minutes or less). On a phone: open a routine, tap a day, the app opens and adds it "beside your existing routines". "Nothing you already have is touched." Whole weeks import as a plan file under Plan, Import plan. On a computer: scan a QR code.

### A normal training day
- Home shows the week and today's session (hero alt text: "the week at a glance, today's session and a body-weight chart", https://opengym.ch/#screens).
- Ryan's screenshot of Home shows, top to bottom: date line, a "This week" card (arrows, Mo to Su, today ringed, dots on trained days, "2 of 3 left this week"), a "Today: Pull Day" row with a small muscle figure and a Start button, a "Choose a different workout" link, then a "Recovery" card: "Your back hasn't had any work in 7 days".
- Start is one tap: Home "starts today's session with one tap" (docs.html). The app "knows what day it is" and opens that day's session (https://opengym.ch/). The App Store listing says daily workouts are "auto-started".
- Guided workout: weights pre-filled from last time, each target shows why it is that number, progression rules (linear, Greyskull LP, double progression, added time), rest timed between sets, screen stays awake, PR called out the moment you beat one (https://opengym.ch/#features, docs.html).
- Per exercise a "⋯" menu has notes, progression, supersets, swap, remove, and History (the last ten sessions of that exercise) (docs.html).
- Pinned header while scrolling: name, clock, set counter, discard and finish controls (docs.html).
- Finish from the pinned header; a finish screen lets you attach up to six photos or videos; a saved workout can be copied as text or saved as a routine (docs.html).
- How a set is ticked is not described on the site; I estimate one tap per set (a check per row, like Strong and Hevy), with weight and reps already filled in.

### Coming back the next day
- Home names today's routine; on a rest day it names the next training day and which routine it is, counting moved days (docs.html).
- A workout-day reminder fires on planned days you have not logged yet; an opt-in missed-workout nudge; a gym reminder that nudges you to hit Start when you walk into your gym (docs.html, App Store "gym check-in", NFC stickers in What's New 1.4.5).
- The week card shows dots for trained days and pages back a week at a time (Ryan's screenshot; now GYM-272 in gymbro).
- History screen lists past workouts; a saved workout opens on the same screen you logged it on and every field can be edited (weights, sets, exercises, date, start time, duration); a missed workout can be logged afterwards by date (docs.html).
- Stats: yearly heatmap (one square per session, shaded by length), streak, badges, estimated 1RM, muscle map with Balance (names muscles you have not trained), Fatigue (what is still recovering) and Strength (how long since you trained it) views (https://opengym.ch/#features, docs.html).
- Release 1.4.5 added "module toggles to hide unused features" (App Store What's New).

### Estimated tap count, openGym (planned day, 4 exercises x 3 sets)
| Step | Taps | Screens |
|---|---|---|
| Open app, Home already shows today's routine | 0 | Home |
| Start | 1 | Workout |
| Tick 12 sets (prefilled), move between exercises by scrolling | about 12 | Workout |
| Finish, then save on the finish screen | about 2 | Finish |
| Total | about 15 | 3 |
A different workout than planned adds about 2 taps ("Choose a different workout", pick one).

## 2. gymbro's flow today (from the code)

Read: gymbro/src/app (routes, _layout, (main) tabs), home/*, pick/*, workout/*, stats/stats-screen.tsx, plan/ad-screen.tsx, shell/shell.tsx.

### First open
- Every screen redirects to Sign in until signed in (shell/shell.tsx line 52). Sign in has create account, magic link, OAuth, profile name and #tag step (app/sign-in.tsx). After that, free users go to the once-a-day video ad screen (12 second countdown, plan/copy.ts adSeconds = 12) before Home; the very first day is ad free (decisions line 402).
- No starter workouts or routines are offered. Home says "Build today's workout: Pick your muscle groups below".

### A normal training day (free user, freestyle, 2 muscle groups, 4 exercises x 3 sets)
| Step | Taps | Screen |
|---|---|---|
| Open app: ad screen, wait 12 s, continue | 1 | Ad |
| Tap two muscle group tiles (tiles only select; "Nothing opens until you press Next") | 2 | Home |
| "Next: pick your exercises" | 1 | Pick exercises, step 2 Exercises |
| Tap 4 exercises, then the bar button to Your workout | 5 | Pick exercises, step 3 Your workout |
| Start workout | 1 | Workout |
| Each set: tap the set row to open its editor, then "Set N done" (sets-card.tsx: the round check is not its own button) = 2 taps x 12 | 24 | Workout |
| "Next: (exercise)" between exercises | 3 | Workout |
| Finish workout | 1 | Stats (free summary plus "Stats are part of Pro" and leaderboard locked cards) |
| Done | 1 | back |
| Total | about 39 | 6 screens or steps (Ad, Home, Exercises, Your workout, Workout, Stats) |

Repeating a saved workout: Workout tab, tap the saved row (goes to Your workout), Start workout = 3 taps plus the ad, then the same 2 taps per set. Saved workouts exist only after the user taps "Save as a workout" on Stats after finishing.

### Coming back the next day (free user)
- Ad screen again (once a day).
- Home shows an empty "Build today's workout"; nothing says what to train today or what has been neglected.
- "Recent workouts" is a flat list of exercises (one row per exercise with its last sets), not a list of workouts by day (home/exercise-lists.tsx, home/history.ts).
- "Last session" card is locked for free users with a Go Pro button (home/last-session.tsx).
- "All history" opens Stats, which is locked for free users: "Stats are part of Pro" (stats/stats-screen.tsx). So on Free, tracking over time, Ryan's number two goal, is mostly behind the paywall.
- AI coach and its "Your next workout" card are Pro only (coach/coach-screen.tsx).
- No week view yet (GYM-272 proposed today; note decisions line 243 on 2026-12-05 said "no weekly row of days", which GYM-272 now reverses, so log that change in decisions.md).

## 3. Comparison

### What openGym has in the flow that gymbro lacks
1. A list of ready-made workouts to browse and load (21 routines plus starter plans, with filters for time, equipment, goal, muscle focus). gymbro has only the user's own saved workouts and the Pro-only AI coach. This is the closest thing to Ryan's number one goal and gymbro has nothing free for it.
2. "What should I train today" on Home: today's routine, "Choose a different workout", and a Recovery card naming a muscle not trained in 7 days. gymbro's Home starts blank every day.
3. One-tap Start from Home. gymbro needs tiles, Next, exercise picks, Your workout, Start (at least 4 taps and 3 screens even for a repeat: 3 taps via saved workouts).
4. Free, full history: History list by workout, per-exercise history (last ten sessions) from inside the workout, heatmap, streak. gymbro locks Stats and Last session behind Pro.
5. Edit a finished workout and log a missed one after the fact. gymbro has Undo on Stats right after Finish, nothing later.
6. No account, no ads, no server needed to start. gymbro needs sign-in and shows a daily video ad.
7. Rest timer (Ryan removed it on purpose, GYM-85, so not proposed).

### Where openGym's flow is simply better
- Fewer taps per set (about 1 versus 2) and fewer screens before the first set (1 versus 4 or 5).
- The day after: openGym tells you something (today's plan, next training day, neglected muscle); gymbro shows an empty builder.
- History is a list of workouts by date; gymbro's Recent workouts is per exercise, which makes "what did I do last Tuesday" hard.

### What gymbro does better
- Exercise picking by everyday muscle group with pictures and the top-50 ordering is easy for freestyle days.
- Each set row shows "Last time: weight x reps" right under today's numbers (sets-card.tsx). openGym prefills but the site does not say it shows the old value beside it (1.4.5 added per-set comparison).
- 3D Studio clay animations with working muscles inside the workout screen; openGym uses licensed 2D animated demos.
- "Unfinished workout" recovery on Home and Undo after Finish.
- Weight moved shown live on the sets card ("2 of 3 sets done, 1,240 lb moved").

## 4. Ideas (judged against: ideas when bored of the routine, tracking over time, near-free to run)

| # | Idea | Value for core goal | Build cost | Run cost | Status |
|---|---|---|---|---|---|
| 1 | **Workout ideas list**: a "Try a workout" row on Home and the Workout tab with 20 to 40 ready-made workouts built only from library exercises (name, muscle groups, minutes, equipment, sets x reps), filter chips (muscle group, equipment, 30 min or less, goal), "Shuffle" for a random one. Tap loads it into Your workout like a saved workout (reuse loadSaved in pick/saved/saved-store.ts). Stored as one static JSON file in Supabase Storage or the app bundle. | High (goal 1) | Low | None (static file) | NEW. Nearest: GYM-125 to GYM-128 saved workouts (own only), GYM-25 sharing routines, GYM-09 routine sequencer |
| 2 | **"Haven't trained" nudge on Home**: one card, "You haven't trained Back in 9 days", with "Show Back exercises" (selects the tile and opens Pick) and "Try a Back workout" (from idea 1). Computed on the phone from the history already loaded for Recent workouts; no AI. | High (goals 1 and 2) | Low | None | NEW as a Home card. Related: IDEA-03 muscle recovery heat map (needs-approval) |
| 3 | **Free history**: let Free users see their own workout list and per-exercise history (the Last session card and a basic Stats view), keep charts or leaderboards as the Pro extras. Tracking your own past is the core, and it is the data you already store. | High (goal 2) | Low (remove locks) | None extra | Conflicts with GYM-94 (Pro plan) and GYM-121 (Last session locked on Free). Ryan's call |
| 4 | **History by workout, with "Do it again"**: Recent workouts grouped by day (date, workout name, exercises, total moved) instead of one row per exercise; tap opens the day; "Do it again" loads it into Your workout. Shares data and UI with GYM-272 (tap a day shows that workout). | High (goals 1 and 2) | Low | None | Partly COVERED by GYM-272 (tap a day). "Do it again" reverses GYM-81 ("Repeat a recent workout: leave it out"), so ask Ryan; it is one button, not a screen |
| 5 | **One-tap set check**: tapping the round number on a set row marks it done with the prefilled numbers; tapping the rest of the row still opens the editor. Halves logging taps (24 to 12 in the example). | Medium (goal 2, less friction) | Low | None | NEW (GYM-88 and GYM-90 define the current editor) |
| 6 | **Start straight from the exercise list**: a Start workout button on the Exercises step's bar, so the Your workout step is optional (numbers already prefill from last time). Saves one screen and one tap every day. | Medium | Low | None | NEW (touches GYM-90, GYM-92) |
| 7 | **Per-exercise history from inside the workout**: a "History" link on the sets card listing the last 10 sessions of that exercise (date, sets x reps x weight). Data is the same history query. | Medium (goal 2) | Low | None | Partly COVERED: GYM-10.1 per-set comparison and the Your stats section (Pro). Free version NEW |
| 8 | **Edit or add a past workout**: open a finished day (from GYM-272 or idea 4) and change sets, or "Add a workout for this day" when you forgot to log. | Medium (goal 2 accuracy) | Medium | None | NEW (only Undo right after Finish exists) |
| 9 | **Drop the daily video ad (and maybe banners)**: openGym shows none and reviewers praise that. Ads add an SDK, privacy rules, store review and a 12 second wait every day, for small money. For "basically free to run", fewer moving parts is cheaper than ad income. | Medium (friction every day) | Low (remove) | Lower | COVERED by GYM-42 and GYM-74 (Ryan decided ads; this is a roll-back candidate) |
| 10 | **Local-first start, sign in later**: let the app open and log on the phone without an account; sign in only for sync, social and leaderboards. Cuts auth support and server load for people who only log. | Low for Ryan personally, medium for cost | Medium to high (sync rules, GYM-124) | Lower | NEW. Touches GYM-03, GYM-97, GYM-111 |
| 11 | **Optional "Today" plan**: let a saved workout be pinned to weekdays so Home shows "Today: Pull Day, Start" (one tap). Off by default to keep the no-routine-question decision (decisions line 87). | Medium | Medium | None | Partly COVERED by GYM-09 (sequencer) and GYM-178 (AI "Your next workout", Pro). Weekday pin NEW |

Not proposed: the rest timer (removed by Ryan, GYM-85, GYM-85.1, GYM-85.2), the week calendar (GYM-272 already split out).

### On GYM-272
openGym puts the week card directly above "Today" and the Recovery card, so the three answer "what did I do, what's next, what have I skipped" in one glance. Option A (week strip on Home) plus idea 2 (haven't-trained card) and idea 4 (tap a day, Do it again) would give gymbro the same glance using one history query and no new tables. GYM-272's "N of M left this week" needs a weekly target; idea 11 would supply it.

## 5. Ranked for Ryan (cheapest wins for the core goal first)
1. Idea 1 Workout ideas list (static file, high value for goal 1).
2. Idea 3 Free history (removes the paywall from goal 2; Ryan's call).
3. Idea 2 Haven't-trained nudge (free, on-device).
4. Idea 4 History by workout with Do it again (pairs with GYM-272).
5. Idea 5 One-tap set check.
6. Idea 6 Start from the exercise list.
7. Idea 9 Drop the daily video ad.
8. Idea 7, 8, 11, 10.
