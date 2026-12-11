# a04-logging: set and rep logging during a workout, openGym vs gymbro

Agent: a04-logging. Date: 2026-12-11. Sources: opengym.ch home page and docs page, the App Store listing, and gymbro code in gymbro/src/workout, gymbro/src/state/today-workout.ts and gymbro/src/sync/domain.ts. The live demo (https://opengym.ch/demo/) is a script-only app, so the exact screen layout and tap counts of openGym's set rows could not be read. Where this file says something about openGym's flow, it comes from the site's own words, not from using the app.

## 1. What I found about openGym (logging)

Source key: [H] https://opengym.ch/ , [D] https://opengym.ch/docs.html , [A] https://apps.apple.com/app/id6822275400

- Free, open source (AGPL-3.0), no account, no ads, no subscription, no telemetry. Data stays on the phone, and there is an Offline build with no internet permission. A self-hosted server is optional and is only used for sync. [H] [A]
- Every set is logged with weight and reps. Bodyweight exercises have no weight column, and reps get a stepper. Timed sets (plank, hang, carry) are logged by time, cardio by time and speed. Per-side reps are logged as the total and shown split ("8 per side"). [H] [D]
- Prefill: "Your weights are already right when the session opens." Today's routine opens with last session's weights. Freestyle exercises are prefilled from the last time, **matched by set position** (set 1 from last set 1, set 2 from last set 2 and so on). [D]
- Each set can be compared with your last session. [A]
- Progression rules (linear, Greyskull LP, double progression, timed) set the targets when the session opens, and each target "says why" it is that number. Missed reps do not raise the load; stalls trigger a deload. [H] [D]
- Rest timer: a global rest time, with a per-exercise override. It can be paused. On Android it runs in a notification with Pause and plus or minus 15 s, and keeps going with the screen off. On iPhone it keeps ringing with the screen locked, with Skip and +15 s on the Lock Screen and Apple Watch. Optional screen flash when a timer ends. [D] [A]
- Supersets: planned, or paired mid-session with "make superset with previous/next", unpaired any time. You work through the group back to back with one rest per round (the longest rest in the group). [H] [D]
- Warm-up sets: marked rows stay in the session but are left out of estimated 1RM, progression and the fatigue map. [H] [D]
- Effort: optional RIR or RPE column, off by default, six levels to tap or an exact value. [D]
- Set types in newer releases: drop sets, rest-pause, AMRAP, EMOM, Tabata, circuits, tempo. [A]
- Notes: a note on any set [A]; per-exercise notes in the exercise's menu [D]. Up to six photos or videos per workout on the finish screen or later. [D]
- PRs are called out as soon as you beat one. [H]
- Header stays visible while scrolling: workout name, clock, set counter, Discard and Finish. [D]
- Finish opens a finish screen (photos and videos). "Don't count for progression" can be set for one exercise or a whole workout. The Apple Watch asks "All done?" if you forget to finish. [D] [A]
- Mid-session: add or remove exercises; a menu per exercise with swap, move, remove. "Machine taken?" gives a one-tap switch to a backup exercise. [D] [A]
- Editing: saved workouts can be edited (weight, sets, exercises, date, start time, duration) and progression and records re-read the corrected session. You can log a past or paper workout from History; backfilled sessions never claim PRs against later workouts. [H] [D]
- Plate math: barbell exercises carry a bar weight and show "Bar 20 kg, 30 kg per side", optionally the plates you own. You still log the total. [D]
- Screen stays awake during a workout and is released at Finish; can be turned off in settings. [D]
- Import from Strong, Hevy, FitNotes, Apple Health (and in v1.4.5 Liftosaur, StrongLifts, Fitbod, JEFIT and others), JSON and CSV export. [H] [A]
- App Store: 5.0 from 47 ratings; reviewers praise free, easy to use, customizable. [A]

## 2. Comparison with gymbro (workout logging)

### How gymbro logs a set today (from the code)
- sets-card.tsx: each set is a collapsed row ("Set 2, 135 lb x 8, Last time: 135 lb x 8"). Tapping the row opens an editor with plus and minus and a typed box for weight and reps, then a "Set 2 done" button and a "Close set 2" button. One editor is open at a time.
- So the fastest path for a set done exactly as planned is **2 taps** (open row, Done). Changing the weight is 3 or more taps (open, plus or type, Done). The round check circle on the row is not its own button; it is part of the row that opens the editor.
- After Done the editor closes and the next set is marked "Up next" but **is not opened**; on web only the keyboard focus moves to it. On phone the user taps the next row again.
- A checked set cannot be unchecked, only corrected.
- On a phone, the Sets card sits below the Start card, the 3D model box, the Today tiles, Save offline and How to do it (workout-screen.tsx, phone order). The "Log sets" jump chip scrolls to it, but every new exercise scrolls back to the top (the screen calls scrollTo y 0 on each exercise change), so the user scrolls or taps the chip once per exercise.
- Prefill (store.ts lastTime, today-workout.ts startingSets, sync/domain.ts summarizeSets): last time is boiled down to one line per exercise, the count of sets plus the **top set's** weight and reps, and every row is filled with that same weight and reps. The "Last time" line under each row is also that same single summary on every row. Ryan asked for per-set memory on GYM-89 ("40, 45, 50, 50, 50"); the current code does not do it. openGym matches by set position.
- Rest timer and per-exercise notes were **removed on Ryan's word** (GYM-85, decisions line 223). The only note is the private workout note on Stats after Finish (GYM-76, GYM-140).
- Supersets exist only as a set style that writes "3 sets of 10, paired two by two" into the standard (workout-settings/options.ts, decisions line 462). Nothing on the Workout screen pairs or alternates two exercises, and there is no shared rest.
- No warm-up set marking, no RPE or RIR, no timed sets, no plate math, no keep-screen-awake (expo-keep-awake is not in package.json), no Discard (only Stop workout on Home).
- Finish: a floating "Finish workout" button, a Finish chip in the strip, and "Finish: see your stats" after the last exercise. Finish opens Stats with "Workout finished. Undo" for 8 seconds (GYM-76, GYM-72), and "Back to the workout" can reopen today's finished workout. Older workouts cannot be edited and a missed workout cannot be logged afterwards.
- Records: the "you beat a record" message (records.ts, GYM-203, GYM-226) asks the server after each checked set; with the server off nothing shows. openGym works this out on the phone.
- Resume bar (resume-bar.tsx) on every other screen: "Close-grip press, set 3 of 5" with Resume. Good, and openGym's site does not describe an equal.
- Half sets (4.5 sets), typed decimals, set count box with plus and minus that brings a removed set back exactly as it was (GYM-91, GYM-138), swap an exercise mid-workout with its checked sets still counted.

### What openGym has that gymbro lacks (logging only)
1. Per-set prefill from last time, matched by set position, and a per-set comparison with last time.
2. Keep the screen awake during a workout.
3. Edit an older finished workout, and log a past or paper workout.
4. Warm-up sets that do not count toward records or stats.
5. A rest timer that keeps running with the screen off (gymbro removed it on purpose, GYM-85).
6. Real superset flow (alternate two exercises, one rest per round).
7. Timed sets (plank, hang) and per-side reps.
8. A note on any set or exercise (gymbro removed per-exercise notes, GYM-85).
9. Plate math, RPE or RIR, set types (drop, AMRAP, EMOM), progression rules with "why this number".
10. Records worked out on the phone, so they work with no server.
11. Discard a workout from the header; a sticky header with set counter and clock.
12. Import from Strong, Hevy, FitNotes and others; JSON and CSV export.

### Where openGym's flow is simpler
- Logging lives in a plain list of exercises and set rows under a sticky header. In gymbro the set rows share one long page with the 3D model, How to, Why it works, stats, related exercises, videos, an ad, the suggestion box and comments. That is good for the "get ideas" goal but slows logging.
- Prefill is exactly what you did last time, set by set, so most sets need no change at all.
- Everything works on the phone with no server, which is why it costs nothing to run.

### What gymbro does better
- The 3D animation with muscles highlighted right above the sets, plus "Easier, harder, similar" swaps. Best for Ryan's goal number one (ideas when bored).
- Undo after Finish, and reopen today's workout.
- A removed set comes back exactly as it was; half sets; typed decimals with clear error messages.
- The Resume bar on every screen shows the exercise and the next set.
- Very clear accessibility labels and messages ("Set 2 done. Set 3 is up next.").

## 3. Ideas (judged against: cheap to run, ideas when bored, track over time)

| # | Idea | Value for core goal | Build cost | Run cost | Status |
|---|---|---|---|---|---|
| 1 | **Per-set prefill from last time.** Keep last time's sets as a list, fill row n from last time's row n, and show "Last time: 45 lb x 10" per row. Data is already stored per set (set_logs); only summarizeSets and startingSets collapse it. | High (tracking; Ryan asked for it) | Low | None | COVERED by GYM-89 (GYM-89.3, GYM-89.4; Ryan's "40, 45, 50, 50, 50"), not yet built in code. Flag it as a bug against GYM-89. |
| 2 | **One-tap check on the row.** Make the round circle its own button that marks the set done with the prefilled numbers; tapping the rest of the row still opens the editor. Takes a set from 2 taps to 1. | High (less friction means more workouts logged) | Low | None | NEW (touches GYM-88 behaviour, so it needs Ryan's OK in the mockup first) |
| 3 | **Open the next set's editor after Done** (or keep the editor and move it to the next row), on phone too, not only web focus. | Medium | Low | None | NEW (extends GYM-88) |
| 4 | **Keep the screen awake during a workout** (expo-keep-awake, on at Start, off at Finish, a switch in Settings). | Medium | Low | None | NEW |
| 5 | **Sets card higher on the phone during a workout**, or keep the screen at the Sets card when moving to the next exercise instead of jumping to the top. The model stays one tap away. | Medium | Low | None | NEW (screen order is GYM-60; needs a mockup change first) |
| 6 | **Edit an older workout and log a missed one** from Stats or history (date, sets, weights). | Medium (tracking stays complete when a session was forgotten) | Medium | None | NEW (only today's reopen exists, GYM-76) |
| 7 | **Work out records on the phone** from local history, so the record message works with the server off. | Low to medium | Low | Lowers server use | NEW (GYM-203 and GYM-226 are server-only) |
| 8 | **Warm-up set mark** that keeps a set out of weight moved, records and leaderboards. | Low to medium | Low | None | NEW |
| 9 | **Superset flow**: alternate two paired exercises set by set. The style already exists. | Low | Medium | None | COVERED in part by the Supersets style (GYM-180, decisions line 462); the flow is NEW |
| 10 | **Rest timer** that survives a locked screen. | Low for Ryan's stated goal | Medium | None | Removed by Ryan (GYM-85). Do not reopen without asking; listed only because openGym and every competitor has it. |
| 11 | **Discard workout** from the Workout screen header. | Low | Low | None | NEW (Stop workout exists on Home) |
| 12 | **Import from Strong or Hevy CSV** so past history counts from day one. | Medium (tracking over time) | Medium | None | NEW |

### Cheap-to-run note
openGym does all of logging, prefill, PRs and stats on the phone and needs no server at all. gymbro's logging also starts on the phone (today-workout.ts) and only mirrors to Supabase in server builds. Ideas 1, 2, 3, 4, 7 and 8 all run on the phone and add no running cost. If Ryan wants "basically free", the openGym model (local first, server optional) is the one to copy: the record message (idea 7) is the one logging piece in gymbro that today needs the server.
