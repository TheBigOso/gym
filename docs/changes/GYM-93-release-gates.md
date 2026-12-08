# GYM-93.3, GYM-80.1, GYM-80.2, GYM-82.3, GYM-22.4: release gates and CI (server wave 1, stream 8)

## What changed
- `scripts/release/release-check.sh`: exports the release web build (no `EXPO_PUBLIC_TEST_BUILD`, `NODE_ENV=production`, `--clear`) into a temp folder under `flock -o /tmp/gym-heavy.lock`, then scans every file of `dist/client` and `dist/server`. `--native` also exports and scans the iPhone and Android bundles. `--scan <folder>` scans an existing export without building. It refuses to run if a `.env` file in `gymbro/` sets the test flag. Exit 0 clean, 1 on any hit, 3 if the export fails.
- `scripts/release/scan_bundles.py` (Python standard library): the scanner. Test strings: "Skip (test only)", "Test only" or "test only", "Test build" or "test build", StandInSwitches, standInPurchase, "Try a failed purchase", EXPO_PUBLIC_TEST_BUILD. Secret shapes: Supabase service_role keys (the JWT payload is decoded, so the allowed anon key passes), `sb_secret_` keys, `sk-` and `sk-ant-` keys, GitHub `ghp_` style tokens and `github_pat_` tokens, private key blocks, Stripe live keys, AWS access keys, and a plain `"role":"service_role"` claim. Secret values are never printed in full.
- `scripts/release/test-scan.sh`: scanner self-test (a clean folder with an anon key passes; each test string and each secret shape fails). Fake secrets are built at run time, so nothing secret-looking is committed.
- `scripts/release/proposed-gym-93.3.patch`: the proposed app fix (not applied; `gymbro/` is not owned by this stream). See below.
- `.github/workflows/server-ci.yml`: new pull request workflow beside `ci.yml` (which is unchanged). Jobs: app (eslint with zero warnings, tsc), database (`supabase/scripts/db-test.sh` against a `postgres:16` service with user and password claude), Rust (cargo fmt, clippy with warnings as errors, test, against a Postgres service with `DATABASE_URL` set; skipped with a notice while `services/crates/` has no crates), and the release check (self-test, then the full export and scan; marked `continue-on-error` until the fix below lands).

## The leak today, and the proof it is caught
A release export of the current code (`scripts/release/release-check.sh`) fails with 43 hits in 3 files:
- `server/_expo/server/render.js`: 26 hits (the sign-in Test only box, ad "Skip (test only)", StandInSwitches, standInPurchase, "Try a failed purchase", 13 runtime `process.env.EXPO_PUBLIC_TEST_BUILD` checks), plus 16 in `render.js.map`.
- `client/_expo/static/js/web/developer-<hash>.js`: 1 hit. The StandInSwitches component itself ships in the client bundle, because `developer-screen.tsx` imports it with a plain `import`; only its use is removed.

Why: Expo inlines `EXPO_PUBLIC_` variables in client bundles only. In the web server bundle `process.env.EXPO_PUBLIC_TEST_BUILD` stays a runtime check, so every test branch and every conditional `require` it guards is bundled.

## Proposed fix (for the owner of gymbro/)
Apply `scripts/release/proposed-gym-93.3.patch` (`git apply` checks clean on this branch):
1. `gymbro/babel.config.js` (new): `babel-preset-expo` plus a small local plugin, with Babel's cache keyed on the flag.
2. `gymbro/build-tools/inline-test-flag.js` (new, about 15 lines, no package): replaces `process.env.EXPO_PUBLIC_TEST_BUILD` with its build-time string in every bundle, the server bundle included. With `__DEV__` already false in production, Metro's constant folding then drops each test branch and its `require` before dependencies are collected, so the test files never enter any bundle.
3. `gymbro/src/developer/developer-screen.tsx`: load StandInSwitches with the same conditional `require` the sign-in, ad and Go Pro screens already use.

Tested on a scratch copy of gymbro with the patch: the release export passes (51 files scanned, 0 hits), eslint and tsc pass, and a test build (`EXPO_PUBLIC_TEST_BUILD=1`) still carries the test code in client and server bundles, so test builds keep working. The other choice, `web.output: "static"`, also removes the server bundle, but it changes hosting and any later API routes, so the build-time constant is the smaller change. After the fix lands, delete the `continue-on-error` line in `server-ci.yml`.

## How to test
- `scripts/release/test-scan.sh` (17 checks, about a second).
- `scripts/release/release-check.sh` (about 1.5 minutes on 2 CPUs). Today it fails as described above; with the patch it passes. `KEEP=1` keeps the export folder.
- `scripts/release/release-check.sh --scan <export folder>` scans any existing export.

## What is left
- GYM-80.1 rest: refuse tickets whose check task is not closed and validated, write `docs/reviews/release-date.md`, and the production recheck. These need the ticket data source settled first.
- Native bundles: `--native` is built but not run here (heavy; no native release yet). Run it before the first store build.
- CI has not run on GitHub yet (nothing pushed). The extensions the auth stand-in needs (pgcrypto, citext, pg_trgm) are in the `postgres:16` image; a stream that needs another extension must add it to the CI image.

## Integration (2026-12-08)
The proposed patch is applied (`gymbro/babel.config.js`, `gymbro/build-tools/inline-test-flag.js`, the StandInSwitches `require` in `developer-screen.tsx`). The release check passes: 51 files scanned, 0 hits. `continue-on-error` is removed from the release check job, and clippy and test now run with `--locked` (the lock file is committed).
