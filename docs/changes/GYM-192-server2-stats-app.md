# Server wave 2, stream s8: Stats, saved workouts and workout settings on the server

Branch server2-stats-app. Everything new runs only in a server build (EXPO_PUBLIC_USE_SERVER=1 with the Supabase
address and key) with someone signed in. With the switch off each store keeps its stand-in and the screens behave
exactly as on main (`live` is null and the minifier drops the server code).

## What changed
- `gymbro/src/sync/domain-saved.ts` (new): saved workouts on the sync engine. Save writes the saved_workouts row,
  then its saved_workout_exercises rows in order (sets cleaned to what training_valid_saved_sets accepts). Saving
  the same id again changes it in place; an exercise taken out gets `deleted_at` (s1's 10000 column). Remove sets
  `removed_at` (the server puts in its own clock), once. Recently removed from `recently_removed_workouts()`, plus
  removals still in the outbox. Restore with `restore_saved_workout(p_id)`, after first sending a removal that is
  still waiting (so its resend can never remove the workout again).
- `gymbro/src/pick/saved/server.ts` (new) and `saved-store.ts`: with the switch on, no stand-in rows and no address
  overrides; the list and Recently removed load from the server when a screen using the store opens (once per 10
  seconds per person); Save as a workout, accepted coach workouts, Remove and Restore write through. The coach row
  is changed in place on the server (same id), so the "one coach row" rule always holds.
- `gymbro/src/stats/adapter.ts`, `server.ts` (new), `store.ts`, `stats-screen.tsx`: the Total workout tiles and bars
  from `stats_total` and `stats_total_exercises`, one exercise from `stats_exercise`, for the range shown (p_today
  is the day of the workout shown, p_days the slider stop). Until the answer comes the screen shows the numbers it
  adds up on the device, so nothing flickers. Body weight for best lift divided by body weight is the newest of
  the person's own body_weight_logs rows (0 when none is logged), in place of `standInBodyWeightKg`.
  `stats_exercise_periods` and `weight_moved_by_range` are in the adapter, tested, for the Exercise page Your stats
  card and the score ranges (no screen of this stream shows them yet).
- `gymbro/src/workout-settings/adapter.ts`, `server.ts` (new), `store.ts`: Save calls `save_workout_settings(new_goal,
  new_style)` with the database keys (one-rep-max is one_rep_max, five-by-five is five_by_five, and so on). With no
  signal the screen says "Not saved: no connection" at once and the goal and style go into the outbox through the
  person's workout_settings row (with the style's standard when the style changed), which sends them when the
  signal is back. A call that finds no connection after the screen moved on is queued the same way and the note
  changes; a refusal says "Not saved. Your picks are kept. Tap Save to try again." Opening reads the saved row:
  goal, style, standard sets and reps and the two use flags. A goal the database does not know goes as
  muscle_size with a log line (pending Ryan); every goal on the screen today has a key.
- `gymbro/scripts/check-stats-server.py` (new): compiles and runs the three node unit tests.

## Tests
- `src/sync/domain-saved.test.ts` (8 tests, real engine and transport, fake Supabase), `src/stats/adapter.test.ts`
  (7), `src/workout-settings/adapter.test.ts` (6): `python3 scripts/check-stats-server.py`.
- Results: check-stats-server.py 21 of 21 tests passed. Switch off: check-stats phone, tablet, desktop 193, 178 and
  182 checks; check-saved-search 124 at each size; check-workout-settings 88, 93 and 94; all 0 failed.
  check-sync.py 3 --bundle dist: 550 checks, 0 failed, bundle_checked true (no supabase or gotrue). tsc and eslint
  are clean.
- Switch read at the require site: the Phase 0 pattern `serverBuild ? require('./server') : null` kept the server
  code in the switch-off bundle (Metro does not fold an imported constant). Each store now writes
  `process.env.EXPO_PUBLIC_USE_SERVER === '1' ? require('./server') : null`. The doc comment in
  src/server/gate.ts still shows the old pattern and needs fixing (integrator).

## Needed elsewhere
- `src/sync/rules.ts` (integrator): add `'deleted_at'` to the saved_workout_exercises columns, after `'sets'`. Until
  then an exercise taken out of a saved workout is hidden on this device only (the unit test adds it for itself
  and prints a note).
- s1: the 10000 block adds `saved_workout_exercises.deleted_at timestamptz` with update granted to authenticated,
  and the read policy or the app filters it (the app filters it). For workout_settings, insert is granted only on
  (user_id, goal, style, standard_sets, standard_reps, units): an outbox upsert that carries use_last_time or
  use_standard (s7's saveStandard) needs insert on those two columns too, or the insert half of the upsert fails.
- Integrator: call `loadWorkoutSettings(userId)` from src/workout-settings/store.ts right after sign in, so Home
  shows the saved goal before Workout settings, Profile or the menu is opened.

## Open questions for Ryan
- With the switch on and no body weight logged, best lift divided by body weight shows 0.00. A line asking to log
  body weight may be better.
- Clearing the coach row (setCoachWorkout(null)) now puts it in Recently removed on the server; the stand-in just
  dropped it.
