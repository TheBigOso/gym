# GYM-92.3 and GYM-44.2: training connected to the server (server wave 2, stream s7)

## What changed
- `gymbro/src/sync/domain.ts`
  - `saveStandard` sends `use_last_time` and `use_standard` (no underscore prefix any more; the columns come with s1's migration 10000). Sets and reps are rounded and kept inside the table's limits (1 to 10 sets, 1 to 100 reps).
  - `saveWorkoutInProgress` takes `order` (today's picks) and `swappedOut`. A swapped-out exercise stays in the session with `swapped_out` true, so its checked sets still count. Set rows past the last one are marked removed with `deleted_at`. A checked set keeps the time it was first checked (migration 9090 refuses any change to it); a newly checked set gets the current time. Rows that did not change are not sent again.
  - New: `ensurePicked` and `logPickedSet` (the exercise always goes into `session_exercises` before a set row), `workoutOnDevice` (rebuilds a workout from the device after a sign-in pull), `pullTraining`, favorites (`setStar`, `syncStars`, `starredExercises`, `favoriteId`), history paging (`loadHistory`, `historyFromSessions`), `lastTimeFromRows` (get_last_session), `compareFromRows` (compare_with_last), `recordsFromRows` (set_records), and `localDay` and `daysBetween`.
- `gymbro/src/sync/engine.ts` (a fix): the outbox clock never gives the same time twice. Before this, changes made in the same millisecond (a session row and its first set, say) were sent in random order, so a set row could reach the server before its session and be refused by the foreign key.
- `gymbro/src/workout/server.ts` (new): the training adapter.
  - Sign in: pulls sessions, picked exercises, sets, stars and the standard, then fills the stores. A workout in progress comes back with every set and check. If it is from an earlier day, it shows the Unfinished workout card. Otherwise today's picks come back. Stars and history replace the stand-ins.
  - After that it mirrors changes: picks and groups, stars, the workout in progress (saved 0.5 s after each change), the standard, Stop (marked stopped) and Finish (marked finished).
  - The session id is kept by the workout's start time, so Undo on Stats and Back to the workout reopen the same row.
  - It also offers `recordsForSet`, `compareWithLast`, `logOneSet` and `currentSessionId` for screens.
- `gymbro/src/pick/server.ts` (new): today's picks and stars. `gymbro/src/home/server.ts` (new): history, 20 finished or stopped workouts a page, newest first, one line per exercise. It also fills Last time for picked exercises through get_last_session.
- `gymbro/src/state/today-workout.ts`: `subscribeTodayWorkout`; in server builds it starts the adapter.
- `gymbro/src/workout/store.ts`: Finish tells the adapter, so the last sets are saved before the record is cleared. `getSwappedOut` is exported. Last time uses the server's exact weight when it is in the person's unit.
- `gymbro/src/home/history.ts`: optional `weight` and `unit` on a history line, and `entryWeight`. `gymbro/src/pick/your-workout/numbers.ts` uses it.

## Switch off
- Nothing changes. Server code is loaded only behind `process.env.EXPO_PUBLIC_USE_SERVER === '1'`, written into each file.
- Important: `serverBuild ? require(...)` from `@/server/gate` does NOT drop the server code. Metro folds only literal values inside one file, not an imported constant. My first switch-off export had supabase and gotrue in it, and check-sync step 4 failed. Reading the flag directly in the file fixes it.

## How to test
- `python3 scripts/check-sync.py 3` runs the node unit tests: 6 new s7 tests (stars, flags sent, picking before set rows and their order, removed sets and kept set times and swaps, history paging, mapping of the server functions).
- Make a switch-off export, then run `check-sync.py --bundle dist`, then check-pick, check-your-workout, check-workout, check-home and check-joining at phone, tablet and desktop.

## Not done or left
- No switch-on run against a live PostgREST. The history read names its foreign keys (`set_logs!set_logs_session_id_user_id_fkey`, `session_exercises!session_exercises_session_id_user_id_fkey`) to avoid an ambiguous embed. Check this on the local stack.
- The adapter notices session changes by checking every 700 ms, because `session.ts` has no listener for code outside React.
- `set_records` and `compare_with_last` are wired up in the adapter, but no screen shows a record or the comparison yet.
- Your workout keeps planned sets before Start on the device only. Only the picks and the planned session are synced.
- Starred muscle groups (`starred_groups` table) are not in sync/rules.ts, so they stay local.
- The server unit tests cover domain.ts. The adapters import React Native modules and cannot load in the node test.
