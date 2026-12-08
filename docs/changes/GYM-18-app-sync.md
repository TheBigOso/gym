# GYM-18.6 (with 08.3, 44.2, 89.5, 92.3, 63.3): app data layer and sync

**Ticket:** GYM-18 and the offline-sync tasks of GYM-08, 44, 89, 92, 63 · **Skill lane:** `skill:offline-sync` · **Branch:** server1-app-sync (server wave 1, stream 7)
**Date:** 2026-12-08

## What changed
The app now has its own data layer, ready but switched off. When the integrator turns it on, every set, comment, suggestion, today's picks, the standard sets and reps, and the workout in progress are saved on the device first (so they show at once and survive no signal and a restart), then sent to Supabase when there is a signal, once each, with no duplicates. While the switch is off (the default) no screen uses it, nothing of it is in the app bundle, and every screen keeps its stand-in store.

## Why
- GYM-18.6: offline write queue for sets, comments and suggestions that syncs without duplicates.
- GYM-08.3: sets logged offline are queued.
- GYM-63.3: a comment written offline shows as Sending and posts once on reconnect.
- GYM-44.2: today's groups and picks kept on the device and synced.
- GYM-89.5: per-set results and the standard saved offline and synced later.
- GYM-92.3: the workout in progress survives restarts, sign-ins and other devices; stopping it saves the checked sets.
- Ryan, 2026-12-07: with no signal, retry automatically later once the server exists.

## How it works, in plain words
- **The switch** (`src/server/switch.ts`): off unless `EXPO_PUBLIC_USE_SERVER=1` AND both `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are set. `getSync()` and `getSupabase()` return null while it is off; callers must then keep their stand-in.
- **Supabase client** (`src/server/client.ts`): made on first use from the address and publishable key only. Sign-in kept in AsyncStorage on phones and browser storage on the web; refreshes only while the app is on screen.
- **Local store**: expo-sqlite (`gymbro-sync.db`) on phones; localStorage on the web (expo-sqlite's web build needs a WebAssembly worker and special server headers); memory when neither exists (export render, tests).
- **Ids made on the device**: every row gets its uuid before it is saved or sent, and keeps it on the server. A set saved when a workout stops gets an id made from workout, exercise and set number, so two devices or two taps agree on it.
- **Outbox**: unsent changes, kept in the local store. Removed only after the server says yes. Waiting edits to the same row are folded into one send. An edit made while its row is being sent is sent again afterwards.
- **Retry with growing waits**: 2 s, 4 s, 8 s ... up to 5 minutes, with a little random spread. Coming back online sends at once. A change the server refuses for good (a privacy rule, a bad value) is kept as "stuck" for the developer panel and not retried.
- **Conflict rules** (`src/sync/rules.ts`): set logs, comments, likes, suggestions and photos are added only (insert, ignore if the id is there; never overwritten). Other rows: newest change wins (insert if new, otherwise update only where the server's `updated_at` is older). Server facts (entitlements, pro periods, account roles, and columns like `plan`, `is_developer`, `pro_until`, `held_for_review`) are never sent and the server's value always replaces the device's.
- **Network status** (`src/sync/network.ts`): NetInfo; `useOnline()` for the Offline badge, `useSyncStatus()` for pending, stuck and last error.
- **Ticket helpers** (`src/sync/domain.ts`): `logSet`, `postComment` and `commentState` (sending or posted), `likeComment`, `unlikeComment`, `sendSuggestion`, `saveTodayPicks`, `saveStandard`, `saveWorkoutInProgress`, `workoutInProgress`, `stopWorkout`.

## How it was tested
- `python3 scripts/check-sync.py 10`: `{"checks": 813, "unit_tests_passed": 270, "runs": 10, "failed": 0}` (27 unit tests, 10 runs). The unit tests use a fake Supabase that drops the signal, answers busy, and saves a row and then loses the answer. They include 10 runs of 30 sets logged offline and sent through a signal that fails about half the time (each with a different random pattern): exactly 30 rows every time. Also: lost answers, the same set logged twice, growing waits, stuck changes, newest wins both ways, folding 5 edits into one send, an edit during a send, server facts, added-only never overwritten, Sending then posted, workout in progress across a restart and a double stop and a second device, picks and standard pulled on a second device, and the switch staying off with a half-filled .env.
- Mutation check: turning off "ignore duplicates" in the transport, or making a new id on each write, makes the tests fail (2 and 4 failures), so they catch the duplicates they claim to.
- The check also proves no file outside src/sync and src/server imports them (so nothing changes for the app while the switch is off), .env.example has only empty EXPO_PUBLIC_ values, and no service key name or key-like text is in src.
- `npx tsc --noEmit` and `npx eslint .`: clean.
- Web checks on a fresh test export (port 8150): see the results at the end of this file.

## Files touched
- `gymbro/src/server/switch.ts`, `client.ts`, `transport.ts`: switch, Supabase client, sending and pulling.
- `gymbro/src/sync/`: `types.ts`, `ids.ts`, `rules.ts`, `backoff.ts`, `outbox.ts`, `engine.ts`, `domain.ts`, `network.ts`, `index.ts`, `store/` (sqlite, localStorage, memory), `sync.test.ts`.
- `gymbro/scripts/check-sync.py`, `gymbro/.env.example`.
- `gymbro/package.json`, `package-lock.json`: @supabase/supabase-js ^2.120.0, expo-sqlite ~58.0.18, @react-native-community/netinfo 12.0.1, @react-native-async-storage/async-storage 2.2.0 (the last three at Expo 58's bundledNativeModules versions; supabase-js is not in that list, so latest).

## Not done / follow-ups
- **Screens are not wired yet** (by design: the switch stays off). Wiring is wave 2, one stream per area.
- **Table and column names now match the real schema** (integration, 2026-12-08): `TABLES` and `SHAPES` in `src/sync/rules.ts` give each table's key, the columns the app may send (its grants) and the time column pulls page by; `domain.ts` uses the real columns. Today's picks are the person's `planned` row in `workout_sessions` (id made from the person and day) with the exercises in `session_exercises`; the workout in progress is the same table with `in_progress`; every set row, planned or checked, is a `set_logs` row (weight as typed with its unit, `done`, `logged_at`), so set rows are now "newest wins" (still never two copies). Comments go to `exercise_comments`, suggestions to `exercise_feedback` (with a category), likes to `comment_likes` keyed by the comment. Still to do: "Use last time" and "Use standard" have no server columns, so they stay on the phone; a set row needs its exercise in `session_exercises` first (the screen picks it before logging).
- **Tables must have** `id uuid primary key` (the app makes it, so no server default is needed but one is fine), `updated_at timestamptz`, and `user_id`. Recommended for the training streams: a trigger so an update with an older `updated_at` keeps the newer row (the app already only updates older rows, the trigger makes it hold for any client).
- **Phones need `react-native-url-polyfill`** per Supabase's Expo guide (React Native's URL is incomplete). It is not on the approved package list, so it is not installed; add it before turning the switch on for phones. The web does not need it.
- Pulling is per table for the signed-in person's rows (row level security decides). Public comments per exercise will need a narrower pull when the comment screen is wired.
- The web store is localStorage (fine for a day's logs and settings, not for the catalog or media).

## Web check results (test export, served on port 8150, phone size, under the shared lock)
- check-home phone 1: 177 checks, 0 failed.
- check-pick phone 1: 85 checks, 0 failed.
- check-shell phone 1: 402 checks, 0 failed.
- The exported JavaScript has no trace of supabase, expo-sqlite or the sync store (grep of dist/_expo/static/js finds nothing), which confirms the app is unchanged while the switch is off.
