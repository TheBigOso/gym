# GYM-241: exercise models from Supabase Storage, downloaded and saved for offline use

**Ticket:** GYM-241 (GYM-241.0, `skill:expo-app`, `skill:postgres`, `skill:offline-sync`) · **Branch:** `t250-storage` from `top250-exercises` (78a76cc) · **Date:** 2026-12-09

## What Ryan said
Bundling the models does not scale: the top 50 are already about 72 MB, over the 50 MB install budget. The models of the top 250 go to a public Supabase Storage bucket, the app downloads each one the first time its exercise is opened and saves it for offline use, with a way to save today's exercises ahead of time for gyms with no signal. Ryan approved expo-file-system on 2026-12-09.

## What changed
- **Bucket (database):** `supabase/migrations/10700_exercise_models_bucket.sql` makes the public bucket `exercise-models` (5 MB a file, `model/gltf-binary` only) with one read rule for anon and authenticated and no add, change or delete rule, so only the service uploads. It is guarded like 10020 (skipped where there is no Storage schema) and safe to run twice. Not pushed: the push to Ryan's project gets its own Approve.
- **Manifest:** `gymbro/src/data/model-manifest.json`, made by `gymbro/scripts/make-model-manifest.py` straight from git (`git -C /home/claude/work/gym show 78a76cc:exports/<slug>.glb`): version 1, 250 models (the top 50 and the next 200), each with slug, path, bytes and sha256, 364.2 MB in all (1.3 to 2.1 MB each). The path is `<slug>/<first 12 of sha256>.glb`, so a changed model gets a new path and an old saved copy is never used for it (the ticket's "path that includes its version"). The version goes up by one whenever a line changes.
- **Model source (app):** `gymbro/src/exercises/model-core.ts` (the rules, no phone code), `model-source.ts` (wiring and the shared downloads state), `model-store.ts` (phones, expo-file-system) and `model-store.web.ts` (browsers).
  - Test builds and builds with the server switch off keep the bundled top 50 (no network needed for the check scripts). Server builds download from `<EXPO_PUBLIC_SUPABASE_URL>/storage/v1/object/public/exercise-models/<path>` on first open, check size and sha256, and save.
  - Phones: saved in `<document folder>/exercise-models/<slug>-<sha12>.glb`. The download goes to the cache folder first and is moved in only after it checks out, so a saved file is never half a file; older versions of the same exercise are removed. Saved files are checked by size each time they are used and fetched again if broken.
  - Web: expo-file-system stores nothing there, so the browser keeps the files: `fetch` with `cache: 'force-cache'`, plus the browser's Cache Storage (where the page is https or localhost) so the app can count them, find them offline and clear them.
  - A file that arrives broken (wrong size or sha256) is fetched once more, skipping the browser cache; broken twice shows an error with Try again. Two opens of the same model share one download.
- **3D player:** `gymbro/src/workout/model-player.tsx` asks the model source for the file. While downloading it shows the still picture with "Downloading the 3D animation, 45% of 1.4 MB" and a thin progress bar. Offline and not saved it shows "Not saved for offline yet" with "No connection, and this exercise is not saved on this device yet. Connect to the internet and press Try again." and Try again.
- **Save for offline:** a card under Picked for today on the Workout screen (`gymbro/src/workout/save-offline.tsx`): "3 of 5 of today's 3D animations are saved on this device", Save for offline, progress while saving ("Saving 2 of 5, 40% of 1.4 MB") and a result line. Shown only in builds that download models.
- **Downloaded exercises:** in the Settings card on Profile (the wire diagram sends the Settings menu line to Profile; Workout settings holds only goal and style): "Downloaded exercises: 6 exercises, 8.0 MB" with Clear (`gymbro/src/profile/downloads-line.tsx`). Clear removes every saved model; each downloads again the next time it is opened (on the web the next download also skips the browser's HTTP cache once).
- **Top 50 no longer bundled in server builds:** the bundled requires moved from `src/exercises/assets.ts` to `src/exercises/model-assets.ts`, which `model-source.ts` requires behind an inline build flag test. `build-tools/inline-test-flag.js` now also writes `EXPO_PUBLIC_MODEL_SOURCE` into every bundle (and `babel.config.js` caches by it), so the minifier drops the 50 .glb files from a server build. `EXPO_PUBLIC_MODEL_SOURCE=bundle|storage` forces either way (documented in `.env.example`); `scripts/make-top50.py` writes both files.
- **Upload script:** `scripts/storage/upload-models.ps1` for Ryan's PC (not run). It checks every `exports/<slug>.glb` against the manifest (size and SHA256) before sending anything, asks for the Supabase secret key in a hidden prompt (kept only in memory, never saved, logged or put on the command line; sent in the `apikey` header, and also as Bearer only for a legacy JWT key), uploads with `x-upsert: true` and `cache-control: max-age=31536000` (safe because the paths never change content), checks the public address reports the right size, retries 3 times, skips models already there unless `-Force`, and logs to `scripts/storage/logs/` (git ignored). `-DryRun` checks the files and lists what is already in the bucket without asking for the key. `-Only push-up,pull-up` uploads a few.

## Size (web export, client folder)
| Build | Models in the bundle | Client folder |
|---|---|---|
| Test build (switch off, unchanged) | 50 .glb, 72.5 MB | 77.0 MB |
| Server build (`EXPO_PUBLIC_USE_SERVER=1`, release settings) | none | 4.9 MB (9.7 MB with the web server bundle) |
| Storage-mode test build used by the check | none | about 5 MB (13 MB with the web server bundle) |

The phone apps follow the same flag, so a server build of the app no longer carries the 72 MB of models. Each model is downloaded only when its exercise is opened or saved for offline (1.3 to 2.1 MB each).

## How to test
- `python3 scripts/check-model-source.py 10` (from gymbro/): the model source rules with a fake store and network, 14 tests, 10 runs.
- `supabase/scripts/db-test.sh <db>`: includes `supabase/tests/10700_exercise_models_bucket.test.sql`.
- `scripts/check-model-storage.py <size>`: a storage-mode test build against the local Storage stand-in `scripts/storage-stand-in.py` (how to build and serve is in the script's header).
- The usual checks on a test build (`check-top50.py`, `check-workout.py`, `check-pick.py`) and `check-sync.py 3 --bundle` on a fresh switch-off export, then `scripts/release/release-check.sh`.

## Checks run
- `check-model-source.py 10`: 14 unit tests, 10 runs, 140 passed, 0 failed (mutation check: with the retry removed, the sha mismatch test fails).
- `db-test.sh gym_fxstore`: all migrations, 40 of 41 test files pass including the new 10700 (bucket public, 5 MB, glb only; anon and signed in read but cannot add, rename, change or delete; the read rule reaches no other bucket; the service upserts and deletes; a second run keeps one bucket and one rule). The one failure is `2002_training_last_time_and_stats.test.sql` ("That set time is before the workout"), which uses fixed dates in December 2026 and fails the same way without this change; not touched here.
- `check-model-storage.py` on a storage-mode test build against the Storage stand-in: phone 54 checks, tablet 54, desktop 54, 0 failed (no .glb in the bundle; first open fetches the exact manifest path with progress shown and plays; offline reopen plays with no request; unsaved offline shows the message and Try again plays it once online; a damaged download is fetched again; Save for offline saves 3 picks and they then play offline; Profile shows 6 exercises, Clear goes to 0 MB and the next open downloads again; no console errors).
- Fresh switch-off test export: `check-top50.py phone` all 50: 757 checks, 0 failed (on the first commit; nothing on the bundled path changed after it) and `tablet 10`: 159 checks, 0 failed on the final code; `check-workout.py phone 1`: 197 checks, 0 failed; `check-pick.py phone 1`: 85 checks, 0 failed; `check-sync.py 3 --bundle dist`: 691 checks, 117 unit tests, bundle checked, 0 failed.
- `npx tsc --noEmit` and `npx eslint . --max-warnings 0`: clean.
- `scripts/release/release-check.sh`: passed (61 files scanned, 0 hits); `--scan` of the server build: 0 hits.
- `upload-models.ps1` was not run (no PowerShell here, and the upload needs Ryan's Approve).

Screenshots of the storage-mode build (phone, tablet, desktop): `media/GYM-241-model-storage/` (downloading, offline, save-offline, profile-downloads).

## Open questions for Ryan
- Downloads on mobile data: the ticket says Wi-Fi only unless the person turns mobile data on. Telling Wi-Fi from mobile data needs a network info package (for example `@react-native-community/netinfo`), which is not approved, so downloads use any connection for now. Approve the package, or keep it this way?
- Resume when the connection comes back: Try again restarts the download (never a half file). An automatic resume also needs a network info package to hear when the connection is back.
- The next 200 are in the manifest and will be in the bucket, but the player plays an exercise only once it has a framing (camera angles, `top50-frames.json`), which only the top 50 have. Framing the 200 is a natural part of GYM-242 (render-thumbs.py).
- A server build with the switch on but no `EXPO_PUBLIC_SUPABASE_URL` shows "This build has no server address" in the player instead of a model. Fine for now?

## Not done here
- The upload to Ryan's project (needs his Approve, then `upload-models.ps1` on his PC) and the migration push (with the next server push).
- Phones through Expo Go (no device here): the expo-file-system path (download, move, digest, saved file read by fiber's loader through its `file:` address) is type checked and follows the library's documented API, but has not run on a phone. GYM-241.1 asks for it on Ryan's Pixel.
- The catalog row columns for model path, size and version (server plan) are not added: the app reads the bundled manifest. When the catalog upload (GYM-54) runs, the manifest lines can be copied into those columns.
- Download all for the exercises in a saved workout (ticket line): only today's picks have Save for offline.

## How to undo
Revert the GYM-241 commits on `t250-storage`, then `npm ci` in gymbro to drop expo-file-system.
