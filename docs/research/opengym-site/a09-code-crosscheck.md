# a09-code-crosscheck: openGym's feature list against gymbro's real code

Checked on 2026-12-11. Website pages read: https://opengym.ch/ (home), https://opengym.ch/docs.html, https://opengym.ch/routines/. gymbro code read in /home/user/gym/gymbro/src, /home/user/gym/supabase and /home/user/gym/services (read only, nothing changed).

## How to read the status words

- **BUILT**: real code that works in today's default app build.
- **PARTLY (stand-in)**: the screen exists, but the default build runs on stand-in data that resets on reload. The real path (server adapter, database table, Rust route) is written but only runs with the server switch on.
- **TICKETED**: a ticket or idea exists, no code.
- **ABSENT**: no code and no ticket.
- **REMOVED**: Ryan decided to take it out.

### The one fact that matters most

The server switch is OFF by default (`gymbro/src/server/switch.ts`: "every screen keeps using its stand-in store and the app never talks to Supabase"; `gymbro/.env.example`: `EXPO_PUBLIC_USE_SERVER=` empty). With it off, today's workout and history live in memory and are "Reset on reload" (`gymbro/src/state/today-workout.ts`, `gymbro/src/workout/store.ts`; history is a hard-coded list of six exercises in `gymbro/src/home/history.ts`). There is a real local database and sync queue (`gymbro/src/sync/store/sqlite-store.ts`, `sync/engine.ts`, `sync/outbox.ts`), but it only loads when the switch is on and someone is signed in to Supabase.

So for Ryan's goal number two (track what he has done over time), **today's default app keeps nothing between launches**. The tracking pipeline is written end to end (tables, functions, sync) but needs Supabase plus a sign-in to work. openGym stores everything on the phone with no account and no server (https://opengym.ch/docs.html, "stores data on the phone with no account required").

## 1. What openGym claims (with source)

From https://opengym.ch/ and https://opengym.ch/docs.html unless noted:

Core and pricing
- Free, open source (AGPL-3.0), no subscription, no account needed, no telemetry. Support by Buy me a coffee or Ko-fi only.
- Data stored on the phone; optional self-hosted server (Docker) for sync between devices; offline works.

Planning
- Weekly plan, one routine per weekday; move one day's workout without changing the plan; week starts Monday or Sunday.
- Freestyle sessions with no plan.
- Public routine library: 21 free routines (2 to 6 days, 20 to 75 minutes, gym, home, pull-up bar, kettlebell, dumbbells, bands, hotel room), filter by goal, days, length, equipment, level, muscle focus, split, language; sort by newest, most copied, A to Z, shortest; copy one day into the app or import the whole plan; QR to open in the app; users can submit plans (https://opengym.ch/routines/).
- Muscle preview of which muscles a routine hits while building it.
- Share routines as JSON file or printable PDF.

Library
- 5,632 exercises with animated demos (Gym Visual pictures), typo-tolerant search, body-part and equipment filters, favourites, custom exercises with your own photo, GIF, video or link (location data stripped).

Running a workout
- Pre-filled weights from last session; PR detection while logging.
- Rest timer (pause, plus or minus 15 s, Android notification); separate work timer for timed sets (planks, hangs, carries).
- Supersets, warm-up sets (left out of 1RM, progression and fatigue), cardio, bodyweight, reps per side, per-exercise rest times.
- Progression programs: Linear, Greyskull LP, Double progression, Timed; per routine with per-exercise override; deload flag; "don't count for progression" flag.
- Plate calculator, including plates you own.
- Optional RIR or RPE per set.
- Mid-session add/remove exercises, make supersets.
- Screen stays awake; optional screen flash when a timer ends; up to six photos or videos per workout.

History and stats
- Per-exercise history: best set, estimated 1RM or hold time over time, last ten sessions; PR list.
- Edit saved workouts (weights, sets, date, start time, duration), and backfill paper workouts after the fact (replace, keep both or cancel when the day already has one).
- Copy a workout as text, or save it as a routine.
- Yearly activity heatmap; streaks (training weeks in a row), workouts this week, lifetime totals.
- Estimated 1RM trend and calculator (not above 12 reps).
- Muscle map: Balance (volume, untrained muscles), Fatigue, Strength recency.
- Structural Balance against Poliquin, Thibaudeau and ATG ratios.
- Body-weight chart with goal line; body-weight summary on Home.

Data
- Import from FitNotes, Strong, Hevy, Gravl CSV, custom CSV, Hevy API, Apple Health body weight; repeatable without duplicates; pre-import summary.
- One-tap JSON backup and restore.
- Optional read-only MCP server (8 tools) for Claude Desktop and similar.

Other
- Reminders: workout-day reminder, missed-workout nudge, gym-arrival reminder.
- Opt-in AI coach using the user's own AI key (Anthropic, OpenAI, Gemini, Ollama, Claude Code or Codex); proposals are checkboxes; last change can be undone.
- 27 languages; light and dark themes, eight accents or custom.
- Passkeys, device pairing, guest mode, admin dashboard (self-hosted).
- Android APKs (Standard, Plus, HD, Offline, Wear OS), iPhone and Apple Watch app with widgets and Live Activity, web demo.

## 2. Feature by feature: what gymbro really has

| openGym feature | gymbro status | Evidence |
|---|---|---|
| Free, no account | ABSENT (the opposite) | Sign-in is screen 1 (`gymbro/src/app/sign-in.tsx`); Free plan has ads (`gymbro/src/plan/copy.ts`, `plan/ad-screen.tsx`); Pro gates Stats, leaderboards, AI coach (`supabase/migrations/1020_plan.sql` plan_features rows) |
| Data on the phone, works offline | PARTLY | SQLite store and sync queue written (`gymbro/src/sync/store/sqlite-store.ts`, `sync/outbox.ts`, `sync/engine.ts`) but only with the server switch on and a Supabase sign-in (`sync/index.ts`). Default build resets on reload |
| Server sync between devices | PARTLY | Tables `workout_sessions`, `session_exercises`, `set_logs` with RLS (`supabase/migrations/2010_workout_sessions.sql`); adapter `gymbro/src/workout/server.ts`; switch off |
| Exercise library size | BUILT names, PARTLY animations | 2,871 names with nicknames in `gymbro/src/data/exercise-index.json`; catalog seed of 2,872 lines `supabase/scripts/catalog/seed.sql`. Only 250 exercises have 3D models (`data/model-manifest.json`: 250 models, 364 MB in the `exercise-models` bucket), 50 bundled in the app (`assets/models`), 250 still pictures (`assets/exercises`). The other ~2,620 have no animation in the app yet |
| Animated demos | PARTLY | 3D player `gymbro/src/workout/model-player.tsx` (front, side, back angles, see-through parts); 50 offline, 200 more downloaded in server builds |
| Working muscles shown | PARTLY | Muscle names as text from the top 250 list, the rest a stand-in list by group (`gymbro/src/workout/model-box.tsx` line 52 comment). No highlight on the 3D body yet (GYM-07.2 open) |
| Search | BUILT on device, typo tolerance server only | Word search with nicknames (pecs, lats, abs) `gymbro/src/home/search.ts`, `search-all/filter.ts`; no typo tolerance on the device; server `search_catalog(..., fuzzy)` with trigram similarity in `supabase/migrations/3010_catalog_search.sql` |
| Body-part and equipment filters | BUILT | Muscle group tiles (`home/muscle-groups.tsx`), equipment filter with Barbell, Dumbbell, Cable, Machine, Bodyweight, Other (`pick/library.ts`, `pick/exercise-step.tsx`, `search-all/search-sheet.tsx`) |
| Favourites | PARTLY | Stars in UI (`home/exercise-lists.tsx`); tables `favorites`, `starred_groups` (`supabase/migrations/2020_favorites.sql`) |
| Custom exercises | ABSENT | No table, no screen. CLAUDE.md says "Never rename library exercises"; nothing ticketed for user-made exercises |
| Weekly plan, one routine per weekday | ABSENT | No plan-by-day table or screen. Closest: workout goal and style (`gymbro/src/workout-settings/`, `supabase/migrations/1060_workout_settings.sql`). "This week's focus" switch from CLAUDE.md is not in code (TICKETED GYM-38) |
| Week calendar | TICKETED GYM-272 | Nothing in code yet |
| Saved workouts (routines) | PARTLY | Save, load, remove, recently removed (`gymbro/src/pick/saved/`, `supabase/migrations/2030_saved_workouts.sql`); Save as a workout from Stats (GYM-141) |
| Public routine library to browse | ABSENT | No curated routines anywhere. Sharing between friends is GYM-25 (`social/server.ts` "routine" posts) |
| Muscle preview while building | ABSENT | none |
| Share routine as file or PDF | ABSENT (file/PDF); PARTLY by link | Shared workout posts in the social feed (`gymbro/src/social/stand-in.ts`, `social/server.ts`); QR for profile (`profile/qr-sheet.tsx`). No PDF, no file |
| Pre-filled weights from last time | BUILT (stand-in history), real path written | `startingSets(last, ...)` in `gymbro/src/state/today-workout.ts`; `entryWeight` in `home/history.ts`; server `get_last_session` in `supabase/migrations/2040_training_functions.sql`; "use last time" switch `10000_workout_settings_use_flags.sql` |
| PR detection | PARTLY (server only) | `workout/records.ts`, `record-message.tsx`: "Server builds only: with the switch off nothing is asked and no message shows"; `set_records` function in `2040_training_functions.sql` |
| Rest timer | REMOVED (GYM-85) | `docs/decisions.md` line 223; `session_exercises.rest_seconds` column still exists, GYM-85.2 open to drop it |
| Timed sets with timer | ABSENT for strength; TICKETED for stretch and cardio | `set_logs` has weight and reps only, no duration; stretch hold timer GYM-36.3, cardio timer GYM-34.3 |
| Supersets | PARTLY (label only) | "Supersets" is a set-style choice that writes 3 sets of 10 (`workout-settings/options.ts` line 47); no pairing of exercises in logging |
| Drop sets | PARTLY | `set_logs.drop_set` column; style option |
| Warm-up sets | ABSENT | no column, no UI (IDEA-08 has a warm-up calculator idea) |
| Progression programs, deload | ABSENT | no code; the "go up 5 lb next time" note was REMOVED in GYM-85 |
| Plate calculator | ABSENT; idea IDEA-08 (needs approval) | `research/idea-tickets.md` |
| RIR or RPE | ABSENT | no column; listed as a gap in `research/stats-benchmark.md` |
| Edit sets during today's workout | BUILT | per-set editor, half sets, decimals (`pick/your-workout/`, `workout/sets.ts`, `workout/sets-card.tsx`) |
| Undo or reopen a just-finished workout | BUILT | `stats/actions.ts` reopenWorkout, undoFinish |
| Edit an old saved workout, backfill a paper workout | ABSENT | `set_logs.logged_at` is guarded (`9090_fix_logged_at_and_record_posts.sql`); no screen to pick a past date |
| Copy workout as text | ABSENT | none |
| Per-exercise history and stats | PARTLY, and Pro only | `gymbro/src/stats/` (week, month, quarter, year, slider, bar chart, sets against last time); Epley 1RM stand-in (`stats/data.ts` line 181); server `stats_exercise`, `stats_exercise_periods`, `compare_with_last`; feature `stats` needs Pro (`1020_plan.sql`); Free sees a locked card (`stats/stats-screen.tsx` header, `home/last-session.tsx`) |
| Estimated 1RM | PARTLY | `stats/data.ts` oneRepMax (Epley, "Stand-in until GYM-61 picks the formula"); shown as a tile on Stats |
| Yearly heatmap, streaks, lifetime totals | ABSENT for yourself | Streak only as a friend feed post type (`social/activity.tsx`, `social/stand-in.ts`) |
| Muscle map: balance, fatigue, recency | ABSENT; idea IDEA-03 recovery heat map (needs approval) | `research/idea-tickets.md` |
| Structural Balance ratios | ABSENT | none |
| Body-weight chart | PARTLY | Body card with weigh-ins and trend chart (`profile/body-card.tsx`), table `body_weight_logs` (`supabase/migrations/9120_body_weight_logs.sql`) |
| Body-weight goal line | ABSENT | no goal column |
| Import (Strong, Hevy, CSV, Apple Health) | ABSENT; idea IDEA-09 (needs approval) | `research/idea-tickets.md` |
| JSON backup and restore | ABSENT | delete account exists (`1090_delete_account.sql`) but no data export |
| MCP server | ABSENT | none |
| Reminders and nudges | ABSENT for workouts | push tokens and notification prefs exist (`1070_notifications.sql`, `services/crates/clients/src/expo_push.rs`), used for social and Pro-ending notices (GYM-200) only |
| AI coach | PARTLY, Pro only, Ryan pays | Screen and stand-in (`gymbro/src/coach/`); real Claude call in Rust (`services/crates/api/src/routes/coach.rs`, `services/crates/clients/src/claude.rs`); daily caps and cost tracking (`supabase/migrations/4080_coach.sql`, `9110_coach_message_usage.sql`). openGym makes users bring their own key, so it costs the developer nothing |
| Screen stays awake | ABSENT | no keep-awake package in `gymbro/package.json`, no code |
| Languages | ABSENT | English only |
| Light and dark themes | ABSENT (by decision) | dark only, black, orange, white (`constants/theme.ts`, CLAUDE.md) |
| Passkeys | ABSENT | email, magic link, OAuth, two-factor instead (`auth/server.ts`, `auth/mfa.tsx`) |
| Kg and lb switch converting history | BUILT / PARTLY | GYM-202; `profile/units.ts`, `training_convert` in `2040_training_functions.sql` |
| Watch apps, widgets | ABSENT | none |
| Web demo | PARTLY | Expo web export exists; no public demo |
| Self-host | not applicable | gymbro runs on Supabase plus two Fly.io apps (`services/fly.toml` app gymbro-api, `min_machines_running = 1`; `services/fly.worker.toml` gymbro-worker), which is a standing monthly cost openGym does not have |

### What gymbro has that openGym does not
- Own 3D animations on one character, viewed from three angles (250 working; openGym uses licensed Gym Visual pictures).
- Friends, activity feed, kudos, leaderboards with cheat holds, world ranking (`social/`, `leaderboard/`, `4070_leaderboard.sql`), comments and suggestion box per exercise (`4050_exercise_comments.sql`, `4060_exercise_feedback.sql`), progress photos (`4030_progress_photos.sql`), YouTube form videos (`3020_exercise_youtube_videos.sql`).
- None of these serve Ryan's two core goals directly, and several (leaderboards, coach, ads, Pro billing via RevenueCat in `services/crates/clients/src/revenuecat.rs`) add running cost.

## 3. Ideas, judged against Ryan's goal

| # | Idea | Value for core goal | Cost to build / to run | Status |
|---|---|---|---|---|
| 1 | **Local-first tracking**: save finished workouts and history to the on-device SQLite store even with the server off and nobody signed in; server sync becomes optional. The local store already exists (`sync/store/sqlite-store.ts`), it just is not used without the switch | High (goal 2: today nothing is kept) | Medium / Low (no server needed to track) | NEW (related GYM-18.6 server switch, GYM-89.5, GYM-92.3) |
| 2 | **A "Workout ideas" library**: 20 to 40 hand-made workouts or splits shipped as a static JSON file, filter by days, time, equipment, muscle group; one tap loads it as today's picks (reuse the Saved workouts load path, `pick/saved/`). openGym's /routines page is exactly this, and it is a static page | High (goal 1, the main reason Ryan opens the app when bored) | Low to medium / near zero | NEW (GYM-25 is sharing between friends, not a library) |
| 3 | **"Surprise me" or "something different"**: swap today's exercise for a similar one from the same group and equipment that Ryan has not done in the last N weeks | High (goal 1) | Low / zero (on device) | Partly COVERED by GYM-62 (easier, harder, similar lists, only four demo exercises); the "not done lately" part is NEW |
| 4 | **Free basic history**: keep the per-exercise history and last-session card free, at least for Ryan's own use, while the app is about his goals. Today Stats and Last session are Pro only | High (goal 2) | Low / zero | Decision change, touches GYM-94, GYM-121 (needs Ryan) |
| 5 | **Yearly heatmap plus streak and totals** on Stats or Profile, worked out on the device from finished workouts | Medium (goal 2, motivation) | Low / zero | NEW (GYM-272 covers only the week strip) |
| 6 | **Untrained muscle groups**: a simple list or body view of groups not trained in 7 or 14 days, which also answers "what should I do today" when bored | Medium (goals 1 and 2) | Low / zero | Idea IDEA-03 (recovery heat map, needs approval) |
| 7 | **Edit a past workout and log a forgotten one** with a date picker | Medium (goal 2, keeps history true) | Medium / zero | NEW (GYM-90 only edits today's sets) |
| 8 | **Export and import**: one-tap JSON or CSV export, import from Strong and Hevy | Medium (goal 2: protects years of history, and lets Ryan bring old logs in) | Medium / zero | Idea IDEA-09 (needs approval) |
| 9 | **Keep the screen awake during a workout** (expo-keep-awake) | Low to medium | Very low / zero | NEW |
| 10 | **Bring your own AI key for the coach** instead of paying for Claude calls (openGym's model) | Low for core goals, but removes a running cost | Medium / removes cost | NEW (GYM-50 covers own AI account for photos and videos only) |
| 11 | **Body-weight goal line** on the existing body card | Low | Very low / zero | NEW |
| 12 | Plate calculator, warm-up sets, RPE | Low | Low / zero | IDEA-08 (plate and warm-up), RPE NEW |
| 13 | Rest timer | Not proposed again: Ryan removed it on purpose (GYM-85) | | REMOVED |

### Where openGym does the core cheaply
- No backend at all for the default user: data in an on-device store, a static website, routines as files. The 3D library is gymbro's edge, but the tracking and "ideas" parts do not need Supabase, Fly.io or Rust to work. gymbro already has the on-device database code; pointing it at the phone first (idea 1) and shipping workout ideas as a static file (idea 2) would cover both core goals with near-zero running cost.
- Running cost today if the server is turned on: Supabase project, two always-on Fly.io machines (`min_machines_running = 1` on the api), a Storage bucket of 364 MB for 250 models (growing toward several GB for 2,871), Claude calls for the coach, RevenueCat and Resend clients.
