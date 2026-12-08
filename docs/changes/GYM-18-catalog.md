# GYM-18 catalog: exercise catalog on the server (server wave 1, stream 3)

Tickets: GYM-01.7, GYM-18.1, GYM-54.3, GYM-13.1, GYM-70.1, GYM-96.2, GYM-40.1, GYM-135.

## What changed
- `supabase/migrations/3000_catalog.sql`
  - `muscle_groups`: the nine groups in app order (Cardio and Stretching marked coming soon).
  - `exercises`: slug id, name, nicknames (the library aliases), muscle group (one of the nine), equipment (Barbell, Dumbbell, Cable, Machine, Bodyweight, Other) plus the raw equipment list, body part text, secondary body parts, type, difficulty, target muscles, and media references (GYM-54.3): `model_path`, `model_sha256`, `length_seconds`, `still_path`, `preview_path`, `rig`. Exercises are never deleted (a trigger refuses it); one that leaves the library gets `removed_at`.
  - `muscle_group_nicknames`: everyday words for each group (pecs, lats, abs, quads, delts, bi, tri and the words in `src/search-all/filter.ts`).
  - `catalog_state` and the version functions (GYM-18.1): `catalog_version()` is the number the app polls; `catalog_changes(since)` returns every exercise changed after that number, oldest first, including rows removed since (so the app drops them). A fresh install (`since = 0`) gets the live library. All changes in one transaction share one version, so a full seed run is one version, and a row whose content did not change keeps its version (apps download nothing for it). Writers wait for each other on one row lock, so versions commit in order and a poller never misses a change.
- `supabase/migrations/3010_catalog_search.sql`
  - `search_catalog(q, max_exercises = 8, fuzzy = false)` for Home and the top bar (GYM-13.1, GYM-96.2): muscle groups first (name contains the text, or a nickname starts with it), then exercises where every typed word starts a word of the name or a nickname, ranked like `src/home/search.ts` (name starts with the text, then name has every word, then nickname only; shorter names first). `total_exercises` gives the full count for "N more". `fuzzy = true` adds close spellings (pg_trgm word similarity) only when nothing matched exactly; the app's current behaviour is `fuzzy = false`.
  - `library_search(q, groups)` for Search all exercises and the Leaderboard picker (GYM-70.1, GYM-129, GYM-132): narrowed by the checked groups (null = all) and the words (group words count too, so "pecs" lists Chest exercises), in three sections: `starred` A to Z, `recent` (sets logged in the last 30 days, newest first, a starred one only under Starred), `all` A to Z.
- `supabase/migrations/3020_exercise_youtube_videos.sql` (GYM-40.1, GYM-56, GYM-135): `exercise_youtube_videos` with exercise, link, YouTube video id, thumbnail, title, channel, length, start time, match rating, order, added by, status, reviewed and checked dates. `youtube_video_id(link)` and `youtube_start_seconds(link)` read links (watch, youtu.be, shorts, embed, live, nocookie, time stamps, playlists).
- `supabase/scripts/catalog/make_seed.py`: reads `src/exercises/*.json`, sorts each exercise with the `group()` and `equipment()` rules read straight out of `gymbro/scripts/make-exercise-groups.py` (one set of rules), and writes the seed SQL or prints counts (`--dry-run`). It compares its sorting with `gymbro/src/data/exercise-groups.json`: 2871 of 2871 match.
- `supabase/scripts/catalog/seed.sql`: the generated seed (2871 exercises, 1.97 MB, so it is committed). Regenerate it whenever animation files change; `model_sha256` changes with every file edit.
- `supabase/scripts/catalog/check-seed.sh`: builds the seed, runs `db-test.sh`, loads the seed twice and checks the second load changes nothing.

## Who can do what (row level security, in plain words)
- Catalog tables: anyone, signed in or not, reads every row. Only the service role (the app team) writes. Nobody deletes exercises.
- YouTube links: anyone sees approved links. A signed-in user also sees every link they added, with its status ("Waiting for review", or turned down). A user can add a link only as themselves: the database grants users only the exercise and link columns, the trigger forces status pending, and users cannot change or delete rows. At most 5 pending links per user; the same video twice on one exercise is refused. Approval needs a match rating of exact or variation (GYM-40). Only the service role approves, rejects, rates, orders and edits. Messages match the app's box: "Paste a YouTube link first.", "That is not a YouTube link.", "That video is already on this exercise.", "You have 5 links waiting for review. You can add more once they are checked."

## How to test
- `supabase/scripts/db-test.sh gym_v3`: migrations plus three test files, `3000_catalog`, `3010_catalog_search`, `3020_exercise_youtube_videos`.
- `supabase/scripts/catalog/check-seed.sh gym_v3 <path to src/exercises>`: the real library loads, a second load changes nothing.
- `python3 supabase/scripts/catalog/make_seed.py --src <path to src/exercises> --dry-run`: counts only.
- Search speed: the search test adds 3,000 extra exercises and runs 40 searches; average about 5 ms (limit 150 ms). Over the real 2871 exercises single searches take 6 to 11 ms; fuzzy about 65 ms.

## Loading the dev project (integrator)
After the migrations are pushed: `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/scripts/catalog/seed.sql` with a connection that writes as the service role or the owner (the anon key cannot write).

## What is left
- Starred and recent in `library_search` read `public.favorites (user_id, exercise_id)` and `public.set_logs (user_id, exercise_id, created_at)` from the training stream when those tables exist (checked at call time). They are tested here with stand-in tables that are rolled back; once stream 2's tables are in, confirm the column names and add a test against the real tables. GYM-129 mentions joining `workout_sessions`; not done (sets of a deleted session would still count as recent).
- `still_path` and `preview_path` hold the planned Storage keys (`stills/<id>.webp`, `previews/<id>.mp4`; models at `models/<id>.json`). The files do not exist until the upload pipeline (GYM-18.2) writes them to those keys.
- Notices when a link is approved or turned down (GYM-135) belong to the notifications table (stream 4); the status change here is what should trigger them.
- `added_by` on approved links is readable by everyone (a user id, no name). If that should be hidden, add a view or function without it.
- Not built here: `exercise_steps`, `exercise_sources` (the plan's catalog list); the animation files already hold cues, mistakes and sources for a later seed. Offline search (GYM-13.3) and the app side (GYM-18.3) are later waves.
