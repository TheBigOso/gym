# GYM-222: local switch-on end to end stack and test

Branch `wave3-e2e` from main 2e28978. Nothing in wave 2 had run with `EXPO_PUBLIC_USE_SERVER=1` against a real
stack. This adds a local stand-in (Supabase Auth v2.195.0 and PostgREST v14.5 from their GitHub releases, a
gateway, the Rust api) and a browser test that drives the switch-on web export through it. Ticket created by the
ticket audit; nothing was committed under GYM-NEW-e2e.

## Bugs found and fixed

1. Sync: Finish never reached the server (6e1b0b5). The server stamps `updated_at` with its own clock, and the
   newest-wins update compared it with the device's time, so a second edit right after the device's own write
   (save the sets, then Finish) matched no row and was dropped without an error. The transport now also accepts
   the update when the server copy is still the one this device last wrote or pulled. Node test.
2. Delete account kept the login (9e78fea). Supabase Auth turns row level security on for `auth.users`;
   `gymbro_service` bypasses none, so its delete matched no row and the api still answered `deleted`, leaving a
   login to an emptied account. Migration 10400 adds `private.delete_login` (security definer, only the acting
   person's login, only `gymbro_service` may call it); the api calls it and refuses to commit unless exactly one
   login was deleted (fails closed). SQL test with row level security on, Rust tests.
3. Sync: a `sync()` that joined a running send returned before a change queued meanwhile was sent (8c526dd), so
   Home read its history before the Finish was sent. Node test.
4. Sync: an edit folded into a change waiting out a retry time kept that wait (9a9a8bc), the same symptom after a
   failed send. Node test.

## Fixes after validation

- 49f1b35: the copy a device last pulled counted for any waiting edit, so an older offline edit still in the
  outbox replaced another device's newer row that the pull had just brought down (and the device showed the other
  row). The transport now also keeps the device time each seen copy was known from, and only an edit made at or
  after that time may replace it; older edits keep the plain time rule. Node test.
- 805a5e5: after a send that failed with a storage error, the shared extra send was never cleared, so later
  joined calls got the old failure back without sending. Node test.
- 46713c0: removed a committed Python cache file (scripts/e2e/__pycache__).

## How to test

See `scripts/e2e/README.md`. `check-e2e.py` at phone, tablet and desktop: 58 checks each, 0 failed, five runs in a
row after the fixes (before them: Finish, history, Delete account failed).

## Checks after the fixes

See the report; tsc, eslint, check-sync.py 3 (switch-off export), check-home, check-workout, db-test.sh,
cargo fmt, clippy and tests.

## Needs Ryan

- Push 10400 with the other migrations. On gymbro-dev, check that `postgres` may delete from `auth.users` and
  bypasses row level security (Supabase's `postgres` role normally does); if not, Delete account answers an error
  and deletes nothing, by design.

## Open questions

- Friend search by name#number finds only people who turned on "Let people find me", which is off by default and
  whose hint speaks of phone number or email only. So nobody can be added by name#number until they turn it on.
  Intended?

## Not tested

Storage (avatars, progress photos, Delete account with files), the coach's answers (no Claude key), billing,
email links and reset mail, OAuth, two-step sign in, worker jobs, phones. The test build (`EXPO_PUBLIC_TEST_BUILD=1`)
was driven, not the production build.
