# a05-history-progress: how openGym shows history and progress, compared with gymbro

Agent: a05-history-progress (analyst). Date: 2026-12-11.
Sources: opengym.ch pages, the App Store listing and AlternativeTo only (no GitHub repo). gymbro code read-only at /home/user/gym.

## 1. What openGym does (facts, with where each came from)

History and editing
- Each exercise has a history page: "your best set (or estimated 1RM, longest hold, minutes) over time", plus the last ten sessions, each listing every set, the volume and a PR marker. Reached from a workout's menu or from the exercise's details in the library. (https://opengym.ch/docs.html)
- You can edit a saved session's "weights, sets, exercises, date or duration", add photos or videos, or log a workout you did on paper; "Records re-read the corrected history." (https://opengym.ch/)  Past workouts can be added from History and moved to another date. (https://opengym.ch/docs.html, https://alternativeto.net/software/opengym/about/)
- Warm-up sets show in the session but stay out of 1RM, progression and the fatigue map. Timed sets are logged by time. Effort per set as RIR or RPE. (https://opengym.ch/)

Calendar, week view, streaks
- A year-long "GitHub-style" activity heatmap, one square per day, shaded by time spent training. "Streaks counted, quiet weeks impossible to miss." (https://opengym.ch/, https://opengym.ch/docs.html)
- Streaks are counted in consecutive training weeks (not days), plus workouts this week and totals. (https://opengym.ch/docs.html)
- Week start is a setting (Monday or Sunday) and the plan, the day strip, the calendar and the "this week" totals all follow it. (https://opengym.ch/)
- Version 1.4.5 added a Journal, a "Your month" view and daily check-ins; 1.4.4 split Stats into four sections and added strength levels, monthly challenges and a "year in openGym" recap. Home shows weekly sets per muscle and a recap of the week or month. (https://apps.apple.com/app/id6822275400)

Records and strength
- PRs are called out "the moment you beat one" during a guided workout, and are "listed per exercise" with markers in session history. The site does not say which record kinds exist. (https://opengym.ch/, https://opengym.ch/docs.html)
- Estimated 1RM per exercise from "your best eligible set", with its own curve; it "will not guess above 12 reps"; warm-ups don't count. (https://opengym.ch/docs.html)
- Structural Balance compares lifts with Poliquin, Thibaudeau and ATG ratios and names the weakest link. (https://opengym.ch/)

Muscle coverage (one body diagram, three views) (https://opengym.ch/, https://opengym.ch/docs.html)
- Balance: "Where the volume actually went, and which muscles got nothing", over a week, a month or all time.
- Fatigue: what is still recovering, weighted by how hard each set was.
- Strength: time since each muscle was last trained, the lifts behind it and their estimated 1RM.
- Each routine shows a small body map of the muscles it targets (1.4.3). (App Store)

Charts and body weight
- Body-weight chart with a goal line; each change coloured by whether it moved you toward the goal. Home shows latest weigh-in, trend and distance to goal. (https://opengym.ch/docs.html)
- Stats screen: heatmap, estimated 1RM, muscle map, body-weight chart, PRs, Structural Balance; screenshot alt text "the workouts, streak and badges at a glance". (https://opengym.ch/#screens, https://opengym.ch/docs.html)
- The marketing page is "Five screens, and that's the app": Home, Workout, Stats, Plan, Library. History lives inside Stats and the exercise pages, not as its own tab. (https://opengym.ch/#screens)

Data ownership and cost model
- On the phone app "the phone is the account"; data is kept in the app's private storage. Self-hosted keeps one state file per user. Works offline and syncs later. (https://opengym.ch/docs.html)
- One-tap JSON export and import of the whole log; import from FitNotes, Strong and Hevy, body weight from Apple Health. (https://opengym.ch/, https://opengym.ch/docs.html)
- Free, open source, no subscription, no in-app purchases; 5.0 from 47 ratings. All history and stats are free. (https://apps.apple.com/app/id6822275400)

## 2. Comparison with gymbro

What gymbro has today (from the code)
- Home "Recent workouts" (gymbro/src/home/exercise-lists.tsx): one line per exercise ("Yesterday: 4 sets of 8 at 70 kg"), not per workout, with an "All history" link.
- "All history" opens Stats (gymbro/src/stats/stats-screen.tsx), which shows only ONE workout: today's first finished one, else the newest in history. There is no list of past workouts and no way to page to an older one. The time slider (11 stops, 1 day to 5 years) adds up totals, a bar chart per exercise, an exercises table with "vs last time", and a score card.
- Free plan: Stats is a locked "Stats are part of Pro" card, and the Home "Last session" card is locked too (gymbro/src/home/last-session.tsx; decision GYM-94). So a Free user tapping "All history" sees a paywall and cannot look back at what they did beyond the short Recent lines.
- Records: after each checked set the server says which records it beat (heaviest, heaviest for these reps, most in one set; best ever and 90 days) and the Workout screen shows a message (gymbro/src/workout/records.ts, records-text.ts; GYM-203, GYM-226, set_records table). There is no place to see all records afterwards.
- Per-exercise: exerciseStats gives top weight, change, sessions, Epley 1RM (any rep count) and a bar per session; GYM-33 and GYM-61 plan the Week/Month/Quarter/Year tabs and the live Your stats card on the Exercise page. No list of past sessions with their sets.
- Favorites line already says "Not done in N days" per exercise (home/history.ts favoriteLine).
- Server: history is read 20 workouts a page from workout_sessions with set_logs (home/server.ts); stats also have server RPCs (stats_total, stats_exercise, stats_exercise_periods, weight_moved_by_range) though data.ts can add everything up on the device.
- Planned: GYM-272 week strip (dots on trained days, tap a day, option C history calendar 2 weeks / Month / Year).

What openGym has that gymbro lacks
1. A way to look back at any past workout and fix it: edit sets, exercises, date and duration, or add a workout done on paper, with records recalculated. gymbro's GYM-90 edits only the workout in progress.
2. Per-exercise history list: last 10 sessions, every set, volume, PR marker.
3. A records list per exercise (gymbro detects records but never shows them again).
4. Year heatmap and weekly streak.
5. Muscle coverage: where volume went and which muscles got nothing, plus days since each muscle was trained.
6. Warm-up sets kept out of records and 1RM; 1RM not estimated above 12 reps.
7. Export and import of the whole log.
8. All of it free.

Where openGym's flow is better
- History is reached from the thing you are looking at (the exercise, the day square), not one Stats screen with a drop-down.
- The weekly streak is forgiving (weeks, not days), which suits someone with a newborn and a consulting job better than a daily streak.
- The "muscles that got nothing" view directly feeds Ryan's number one goal: when bored, it tells you what you have skipped.
- Local-first: the phone does the sums, so stats cost nothing to serve.

Where gymbro is better
- Weight moved with eleven ranges, matching the leaderboard; "vs last time" per exercise; strength divided by body weight.
- Live record message with "was" value and 90-day records, which openGym does not describe.
- The 3D Studio clay body with highlighted muscles: a coverage view on that body would beat openGym's flat diagram.
- Where you left off / pick up (GYM-142).

Comment on GYM-272 (not re-proposing it)
- openGym answers its first open point: make week start a setting, Monday by default, and have every weekly total follow it.
- Its "N of M left this week" line depends on a weekly plan; gymbro has no plan count yet, so "N workouts this week" plus a weekly streak is the cheap version.
- Option C's Year view can simply be openGym's heatmap (shade by minutes or sets). Same per-day query, no extra cost.
- The day detail in GYM-272 is the natural home for "edit this workout" and "add a workout on this day" (idea 2 below).

## 3. Ideas (judged against: ideas when bored, tracking over time, near-free to run)

| # | Idea | Value | Build cost | Run cost | Status |
|---|---|---|---|---|---|
| 1 | Workout history list: every finished workout newest first (name or groups, date, sets, weight moved, minutes); tap to see its sets and "vs last time"; "All history" opens this instead of Stats. Data is already paged by home/server.ts. Keep it on the Free plan (only reads the person's own rows) | high | low | low | NEW (GYM-272 option C covers a calendar view of the same data, not a list) |
| 2 | Edit a finished workout and add a past one: change sets, exercises, date and duration from the history list or the GYM-272 day detail; records and stats re-read after a change | high | medium | low | NEW (GYM-90 edits only the workout in progress; GYM-201 only restores removed saved workouts) |
| 3 | Muscle group coverage: on each of the seven Home tiles a small line "Last trained 9 days ago" or "Not this week", and on Stats sets per group this week against about 10 a week. Doubles as "what should I do today" when bored. Uses the existing exercise-to-group map (GYM-06.1) | high | low | low | NEW (related to IDEA-03 recovery heat map, needs approval; AI coach weekly summary in GYM-19 mentions neglected groups) |
| 4 | Per-exercise past sessions: on the Exercise page and Stats, the last 10 sessions with every set and a record marker | high | low | low | partly COVERED by GYM-33.4 and GYM-61 (charts and numbers); the session list is NEW |
| 5 | My records: per exercise, the best ever heaviest, heaviest for each rep count and most in one set, with dates, reusing set_records | medium | low | low | NEW as a screen (detection COVERED by GYM-203, GYM-226, GYM-10.1; IDEA-07) |
| 6 | Weekly streak card: consecutive weeks with at least one workout, plus workouts this week; forgiving of rest days | medium | low | low | NEW as a personal card (streak exists only as a leaderboard column, GYM-21 area) |
| 7 | Year heatmap as GYM-272 option C's Year view, shaded by minutes | medium | low | low | COVERED by GYM-272 option C if built that way; suggest it as the Year view |
| 8 | Warm-up flag on a set: kept out of records, 1RM and weight moved | medium | low | low | NEW (IDEA-08 is only a calculator) |
| 9 | 1RM rule: don't estimate above 12 reps, skip warm-ups (gymbro's oneRepMax uses Epley on any reps) | low | low | none | COVERED by GYM-61 (formula still to be picked); note openGym's rule |
| 10 | Export the whole log (JSON or CSV), done on the phone | medium | low | none | COVERED by IDEA-09 (needs approval) |
| 11 | Import from Strong, Hevy, FitNotes | medium for Ryan if he has old logs | medium | low | COVERED by IDEA-09 (needs approval) |
| 12 | Compute history stats on the device from the paged rows, and call the stats RPCs only for long ranges and the leaderboard, to keep Supabase use near zero | medium (cost) | low | lowers cost | NEW (data.ts already does the sums; GYM-61.5 does it only offline) |
| 13 | Monthly recap and year recap | low | medium | low | NEW (gap noted in research/stats-benchmark.md) |
| 14 | Structural Balance ratios | low | medium | none | NEW, not recommended now |
| 15 | Body-weight chart with a goal line | low | low | low | COVERED by GYM-12 / profile body weight trend (goal line NEW) |

Flag for Ryan (a decision, not reopened here): GYM-94 puts Stats and the Last session card behind Pro, and Home's "All history" link goes to that locked Stats screen. openGym gives all history free, and tracking what you did is Ryan's number two goal. A cheap middle path: keep the plain history list (idea 1), past sessions per exercise (idea 4) and records (idea 5) on Free, since they only read the person's own rows; keep charts, ranges, the score and leaderboards on Pro. At minimum, Free's "All history" should not land on a paywall.

Top picks to copy first (all low cost, near-free to run): idea 1, idea 3, idea 4, then idea 2.
