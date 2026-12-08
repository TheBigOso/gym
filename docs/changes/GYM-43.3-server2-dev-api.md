# GYM-43.3, GYM-77.3: developer panel api (server wave 2, stream s5)

## What changed
- `services/crates/api/src/routes/developer.rs`: the four developer panel routes, each behind `TwoFactorDeveloper`.
  - `GET /v1/dev/tickets?limit=20` (1 to 100): newest tickets first, read as the user (row rules: developers only), and `next_number` (the larger of the newest row plus one and, when GitHub is set up, the tickets file's next number; a hint, the real number is taken on create).
  - `POST /v1/dev/tickets/draft` `{text, kind?, attached_screen?}`: Claude turns the words into `{title, description, kind}`. Nothing is saved. A kind chosen in the form wins over Claude's guess. The description holds the "How to build it" and "How it is tested" parts under their own lines.
  - `POST /v1/dev/tickets` `{client_id, title, description, kind, attached_screen?}`: GitHub first (tickets file entry with the file's sha, retried on a conflict, then the issue), then the `dev_tickets` row as `service_role`. The same `client_id` answers the first ticket and never opens a second issue, even when two arrive at once (a lock on the client_id for the whole step). If GitHub fails nothing is saved (503 `unavailable`).
  - `GET /v1/dev/costs?days=30` (1 to 366): every day in the range, empty days 0, oldest first, days in UTC, from `coach_usage` (everyone's, row rules allow developers), with `total_cents`.
  - Kinds: the app's words `Bug`, `Change`, `New idea`; the database words `bug`, `change`, `new_idea` are accepted too. Bad input is 400 `bad_request`; a missing Claude or GitHub setting is 503 `not_configured`.
- `services/crates/clients/src/github.rs`: `draft_description`, `NewTicket::from_description` (splits the panel's one description back into the three ticket parts; a missing part says "Not written yet.") and `GitHubClient::next_number`.
- `supabase/migrations/10300_dev_panel.sql`: `dev_tickets.client_id` (unique), `dev_tickets.github_url`, grants for `service_role`, and `public.dev_whoami()` returning one row `(is_developer, is_owner)` for the signed-in person (the owner counts as a developer). Signed-out callers cannot run it.
- Grant and remove developer stay the database functions `grant_developer` and `remove_developer`.

## Contract for stream s2 (TwoFactorDeveloper)
Token aal must be `aal2` (else 403 `needs_two_factor`), then inside `gymbro_db::begin_as_user` run
`select is_developer from public.dev_whoami()`; false is 403 `not_developer`. The test stand-in in
`services/crates/api/tests/developer.rs` does exactly this and can be copied.

## How to test
- `supabase/scripts/db-test.sh gym_w2s5` (adds `supabase/tests/10300_dev_panel.test.sql`).
- `cargo test --locked -p gymbro-api --test developer` (local Postgres 16; builds `gym_w2s5_api_tpl` with every migration and one copy per test). The route handlers are compiled a second time in the test from the same file against a test `TwoFactorDeveloper`, because the real one refuses everyone until s2 lands; the real router's refusals (aal1, person with no role) are tested too.

## What is left
- Once s2's extractor lands, the test stand-in can stay (it still tests the handlers) or the tests can switch to the real router.
- Ryan: `GITHUB_TOKEN`, `GITHUB_REPO` and `ANTHROPIC_API_KEY` at deploy (wiremock until then). Draft calls are logged with their tokens and cost but not stored.
