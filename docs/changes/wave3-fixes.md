# Wave 3 fixes: four follow-ups from server wave 2

Branch `wave3-fixes` from main 2e28978. Not pushed, not deployed. Tickets: GYM-223, GYM-224, GYM-225, GYM-226
(feature tickets GYM-203 and GYM-61 for the record message).

## What changed

### GYM-223: a developer ticket is made once, even after a timeout at GitHub

`POST /v1/dev/tickets` held one database transaction open while it waited on GitHub. If the 20 second route
timeout fired after GitHub had made the issue, the transaction rolled back, no `dev_tickets` row was kept, and a
resend opened a second issue.

- New migration `supabase/migrations/10600_dev_ticket_creates.sql`: `public.dev_ticket_creates`, one row per Create
  tap (`client_id`), service only (RLS on, no policies, revoked from public, anon and authenticated; no functions).
  Test `supabase/tests/10600_dev_ticket_creates.test.sql`.
- `services/crates/api/src/routes/developer.rs`, three steps with no transaction open while GitHub works:
  1. reserve the `client_id` (short transaction with the advisory lock);
  2. GitHub: tickets file entry and issue, both carrying a hidden marker `<!-- gymbro-client-id: ... -->`;
  3. fill in the reservation and write `dev_tickets` (short transaction, `on conflict do nothing`).
- A resend: a row in `dev_tickets` is answered; a reservation with an issue is answered and its missing row
  written; a fresh pending one is waited on for up to 5 seconds, then 503 `unavailable` (try again); one pending
  past 3 minutes is taken over and first looks through the latest 50 `developer-panel` issues for the marker.
  After a GitHub error the reservation is made stale at once, so the next resend looks up right away.
- `services/crates/clients/src/github.rs`: `create_ticket_once` and `find_issue_with_marker`. A tickets file entry
  that already has the marker keeps its number (the first try wrote the file but never made the issue).
  `create_ticket` is unchanged for other callers.

### GYM-224: the coach prompt lists library ids that fit the person

`library_ids()` in `services/crates/clients/src/coach.rs` replaces "the first 400 ids by name". Still capped at
400, removed exercises left out, in this order: exercises picked in a workout in the last 90 days (newest first),
starred exercises, the about exercise, up to 120 of its muscle group, then the rest spread over all seven muscle
groups by fit (equipment the person has used, equipment and types that suit their goal from workout settings,
curated rows with a difficulty, "Other" equipment last). Plan ids are still checked against the whole library.
There is no equipment setting in the database, so "the person's equipment" means the equipment of exercises they
picked or starred.

### GYM-225: Leaderboard weight class from the newest weigh-in

- Switch on: the class marked "yours" on the Leaderboard and the Weight class sheet comes from the newest
  `body_weight_logs` row, read through the Stats adapter (`useLatestWeighIn` in `src/stats/store.ts`), and read
  again when Profile logs a weigh-in. With none logged, the Leaderboard shows "Log your body weight in Profile to
  see your weight class." with a link to Profile, and the sheet shows a matching line; no class is marked.
- Switch off: the stand-in body weight, unchanged.
- `src/leaderboard/my-class.ts` (pure, `classFor` moved here and re-exported from `data.ts`) and its node test.

### GYM-226: record message after a checked set

- The wire diagram's screen 5 has "Record message after a set (new world, best ever, 90 day)" (GYM-203). With the
  server on, checking a set saves the workout at once, sends it, and asks `set_records` about that set
  (`recordsAfterCheck` in `src/workout/server.ts`). A record beaten shows above the sets card: the biggest one
  named, "Plus N more records" opens the rest, it closes after 8 seconds or on a tap, and the next set stays usable.
- Switch off: nothing is asked and no message shows, as before.
- Compare with last is not wired. Screen 5 shows only the "Last time" line on each set, which `get_last_session`
  already fills with the server on. The design does not show the per-set `compare_with_last` comparison on the
  Workout screen, so that read stays unused.
- `set_records` covers best ever and 90 days only. The world record level, "Possible world record. Pending review."
  and the Free plan Go Pro line need a world check on the server first, so they are not shown.

## Checks (final commit)

| Check | Result |
| --- | --- |
| supabase/scripts/db-test.sh gym_fixes | 39 passed, 0 failed |
| cargo fmt --all --check | clean |
| cargo clippy --locked --workspace --all-targets -D warnings | clean |
| cargo test --locked --workspace | 137 passed, 0 failed (was 132) |
| npx tsc --noEmit, npx eslint . --max-warnings 0 | clean |
| check-sync.py 3 --bundle dist (fresh switch-off test export) | 645 checks, 105 unit tests, bundle has no supabase, 0 failed |
| check-auth / coach-dev / plan / profile / social / stats -server.py | 28 / 25 / 24 / 25 / 24 / 29 checks, 0 failed |
| check-workout.py phone / tablet / desktop | 197 / 197 / 197, 0 failed |
| check-leaderboard.py phone / tablet / desktop | 187 / 186 / 186, 0 failed |
| check-developer.py phone / tablet / desktop | 94 / 94 / 94, 0 failed |

New tests: three wiremock GitHub tests in `services/crates/api/tests/developer.rs` (the issue answered after a
1 second route timeout, then a fresh resend gets 503 and a stale one finds the issue by its marker, one issue only;
a stale reservation reusing its file entry; a GitHub error then an immediate lookup), one GitHub client unit
test, one coach test (`library_ids`), node tests `src/leaderboard/my-class.test.ts` and
`src/workout/records-text.test.ts`, and check-workout checks of the record message through a test build hook
(`window.__gymShowRecords`, test builds only).

## Not done here

- No switch-on browser run against a live server (the record message and the weigh-in line were checked with
  unit tests and the test build hook).
- Push 10600 to gymbro-dev with `supabase/scripts/push.sh` (listed in push-order.md).
