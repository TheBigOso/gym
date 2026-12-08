# GYM-83 training schema (server wave 1, stream 2)

Tickets: GYM-01.2, 01.6, 08.2, 44.1, 55.3, 83.1, 89.4, 192, 201, 10.1, 33.1, 33.5, 61.1, 65.2, 203.

## What changed
Five migrations in `supabase/migrations` (range 2000 to 2999). Nothing in the app changed; the stand-ins stay.

| File | What it adds | Replaces in the app |
|---|---|---|
| 2000_training_helpers.sql | `training_is_client()` (true for the app's roles), `training_touch()` (stamps updated_at) | |
| 2010_workout_sessions.sql | `workout_sessions`, `session_exercises`, `set_logs` | session.pickedExercises, selectedGroups, workoutInProgress, unfinishedEarlier; today-workout.ts; workout/store.ts swappedOut |
| 2020_favorites.sql | `favorites(user_id, exercise_id)`, `starred_groups(user_id, group_name)` | session.starredExercises, starredGroups |
| 2030_saved_workouts.sql | `saved_workouts`, `saved_workout_exercises`, `recently_removed_workouts()`, `restore_saved_workout(id)`, `purge_removed_saved_workouts()` (server only) | pick/saved/saved-store.ts |
| 2040_training_functions.sql | view `training_done_sets`; `get_last_session`, `compare_with_last`, `stats_exercise`, `stats_total`, `stats_total_exercises`, `stats_exercise_periods`, `weight_moved_by_range`, `set_records`, `training_convert` | workout/store.ts lastTime, home/history.ts, stats/data.ts |

How the app's state maps:
- Today's picks before Start workout are a `planned` session for the person's own day (`day`, the phone's date in their time zone; GYM-44.1). A new day has no planned row yet, which is the rollover. One planned session per person per day, one `in_progress` per person. Finish sets `finished`, Stop sets `stopped`. An in-progress session with an earlier day is "unfinished from an earlier day".
- `session_exercises` keeps the order picked (`position`), the swapped-out flag, rest and a note (GYM-55.3). Its key is (session, exercise).
- `set_logs`: one row per set row, planned or checked: weight numeric(5,1) with its `unit` as typed (GYM-202), reps numeric(4,1), `done`, `half`, `drop_set`, `logged_at` (filled with now() if checked without one), `target_reps`. Ids are made on the phone. `logged_on_pro` and `held_for_review` are server only: an app write to either raises error 42501. Limits match the app: 9,999 lb, 4,500 kg, reps 1 to 999, rows 1 to 10.
- Saved workouts keep their `unit`, muscle groups, the day saved, exercises in order and their sets (a checked JSON list, only the last row a half set). Saving the same finished workout twice keeps one copy (`source_session_id` unique in the list). One coach row. Remove sets `removed_at` with the server's clock. For 30 days the person sees it in Recently removed with days left and can restore it; after that it is hidden and cannot be restored; at 90 days the server deletes it.
- Every table: row level security on, own rows only, rules in plain words above the policies; nothing for signed-out callers. Every function runs with the caller's rights and takes no user id, so it only ever sees the caller's sets.
- Sums over weights convert each set exactly to the unit asked for; the app rounds to one decimal. Ranges end on the phone's day and count back the given days (null is all time). Stats include the workout in progress.

## How to test
`supabase/scripts/db-test.sh gym_v2` makes a fresh database, applies the migrations and runs the tests. Result: migrations ok, 4 test files passed, 0 failed (about 165 checks):
- 2000_training_privacy: user B reads none of A's rows through the tables, the view or any function, cannot change, delete or restore them, cannot add rows as A or hang rows on A's session or saved workout; signed-out callers are refused.
- 2001_training_server_columns_and_retries: the app cannot write logged_on_pro or held_for_review (insert, update or upsert); the server can; the same id sent three times leaves one row; B resending A's id cannot overwrite it; value limits.
- 2002_training_last_time_and_stats: last time, compare with last time, ranges, unit conversion, months, weight moved per range, records (ties, first set, bodyweight and removed sets are not records).
- 2003_training_saved_and_removed: one copy, one coach row, remove with the server's clock, 30 days left, restore, coach restore rules, hidden after 30 days, purge at 90 days.
Five deliberate breakages (no guard trigger, open reads on set_logs, open inserts on set_logs, open reads on favorites, no 30 day limit on saved workouts) each made a test fail.

## For the integrator
- Foreign keys to the catalog go in a 9xxx migration (exercise ids are only shape checked here): `session_exercises.exercise_id`, `set_logs.exercise_id`, `saved_workout_exercises.exercise_id`, `favorites.exercise_id` to `public.exercises(id)`.
- `user_id` references `auth.users(id)` so this range stands alone; it is the same uuid as `public.profiles(id)`.
- Readers of `favorites` and `set_logs` (for example the catalog's library_search) should skip rows with `deleted_at` set; for set_logs, checked sets that count are `done and deleted_at is null` (or read `training_done_sets`).
- The Pro stamping job (stream 6) judges sets by `set_logs.logged_at`, not `checked_at` as the plan says.

## What is left
- `workout_settings` (standard sets and reps, the two choices, style, units; GYM-89.4) is in stream 1's accounts migration per the plan, not here.
- World records for GYM-203 come from the leaderboard (approved lifts only); `set_records` gives best ever and 90 days.
- The overall weight score formula (GYM-33.5) is open; `weight_moved_by_range` gives the sums it should use. The ticket's ranges list 1d to 5y plus all time without 3y and 4y; the function follows the app's eleven slider stops plus all time.
- One-rep max uses Epley like the app's stand-in until GYM-61 picks a formula.
- Share links for saved workouts (90 days) belong to the social stream; it must read removed rows through the server.
- Body weight logs and private workout notes on Stats beyond `workout_sessions.note` are not built here.
