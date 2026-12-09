# Server wave 1: database joined (integrator)

**Ticket:** GYM-214 (server base and the wave 1 database join), with the data side of GYM-208. Added by the ticket audit GYM-211 on 2026-12-08. Pull request 834.

Branch: server1-integrate. Joins the four database streams (accounts 1000, training 2000, catalog 3000, social 4000) with migrations 9000 to 9050 and tests 9000 to 9060. Nothing was pushed to Supabase.

## What changed
| File | What it does |
|---|---|
| `supabase/migrations/9000_join_account_data_training.sql` | Registers the seven training tables in `private.account_data` (orders 200 to 260, children first), so Delete account removes every training row (GYM-208). |
| `9010_join_foreign_keys.sql` | `session_exercises`, `set_logs`, `saved_workout_exercises`, `favorites` `.exercise_id` to `public.exercises(id)`; `lift_reviews.set_log_id` to `set_logs(id)` (on delete cascade). Added NOT VALID, then validated. |
| `9020_join_friend_reads.sql` | Friend reads (GYM-20, sharing off by default). Stats switch: friends read checked, live, not-held sets through a row rule on `set_logs` using `friend_can_see(user_id, 'stats')`. Workouts switch: `friend_workouts(friend, days)` gives day, name, groups, times and exercises of finished or stopped workouts, never notes (sessions and picked exercises have private notes, which a row rule cannot hide). `training_done_sets` now keeps only the caller's own rows. |
| `9030_join_friend_search_and_developer.sql` | `find_people(q, how_many)`: name prefix or exact name#tag, only people `social_findable_by_me` allows. `grant_developer` now also needs an accepted friend with no block either way (hint `not_friend`). |
| `9040_join_library_search_live_rows.sql` | `library_search` reads the real `favorites` and `set_logs`: live stars only; Recent counts checked, live sets of a workout not removed, in the last 30 days. Same arguments and result. |
| `9050_join_social_seams.sql` | `social_is_pro`, `social_is_developer`, `social_app_team_ids`, `social_register_account_data` call `private.is_pro`, `private.is_developer`, `account_roles` and `private.account_data` directly (no lookup by name, no quiet "no"). |
| `supabase/tests/auth-stub.sql` | `auth.uid()` and `auth.role()` read an empty claims setting as nobody signed in. |
| `supabase/scripts/db-test.sh` | Loads the catalog seed after the migrations (as a real push does); `SKIP_SEED=1` leaves it out. |
| `supabase/scripts/push-order.md` | The exact file order for a real project, the seed step and the checks after. |
| `docs/plans/server-plan.md`, `supabase/README.md` | Wave 1 table uses the real ranges (1000, 2000, 3000, 4000, 9000) and the real harness. |

Small edits to other streams' tests, needed by the joins:
- `1030_roles` and `1090_delete_account`: the owner and the person given developer status are made friends first.
- `1090_delete_account`: the user_id guard looks at tables only, not views (`training_done_sets` has a user_id column but holds no rows).
- `4500_leaderboard`: the held lift points at a real set row instead of a random id.

## How to test
`supabase/scripts/db-test.sh gym_vi`, run 3 times: `migrations ok, tests passed 26, failed 0` each time (19 stream files plus 7 new). New tests:
- 9000: Delete account removes every training row of A and keeps B's.
- 9010: the five keys exist and are validated; the seed covers every exercise id the tests use; unknown exercises and sets are refused; a review goes with its set.
- 9020: off by default nobody sees anything; workouts on gives the list without notes; stats on gives only the checked, live, not-held set; strangers, pending requests, blocked friends and signed-out callers see nothing; friends change nothing; a friend's own stats, Last time and Recent never mix in shared sets; switches off or Remove friend hide everything at once.
- 9030: search hides self, find-me-off and blocked people, exact name#tag works, `%` is not a wildcard; developer status refused for a pending request, a stranger and a friend who blocked the owner.
- 9040: library_search against the real tables.
- 9050: Pro, ended Pro, developer grant and removal reach the social stream (coach cap, developer tickets); the seams register Delete account tables.
- 9060: the auth stand-in with empty, user and service claims.
Mutation checks: removing the training registration, showing held lifts to friends, dropping the findable filter, or keeping removed stars each made a test fail.

## What is left (needs the real project or a decision)
- Storage: the `avatars` bucket and its rules are not in any migration; `progress-photos` rules (4030) are only proven on a real project.
- PostgREST grants, real JWTs (the `aal` claim for grant_developer), the exposed schemas and the advisors: check after the push (push-order.md, section 5 lists them by number).
- `profile_cards` is still readable by every signed-in person (accounts stream rule, needed for comments and leaderboards), so a direct table query can list names that `find_people` hides. Question for Ryan: keep, or allow only card lookups by id plus `find_people`.
- `workout_sessions.shared` (per workout switch) is not used by friend reads; the GYM-20 Workouts switch alone decides. Friend stats functions (totals, records for a friend) and body weight sharing are not built.
- Friends with Stats on can see `logged_on_pro` on a set (when the person was Pro).
- The 4xxx test files commit their rows instead of rolling back; harmless on a fresh test database, but tests after them must not assume an empty database (9030 and 9050 move the owner row inside their own transaction).

## Fixes from validation (second commit)
| File | What it does |
|---|---|
| `9060_fix_photos_switch.sql` | Posted photo comparisons reach a friend only while the poster's Photos sharing switch is on: row rule, `activity_feed` and the service's `photo_post_paths` all check `friend_can_see(user_id, 'photos')` (or the same switch). |
| `9070_fix_delete_account.sql` | `delete_account(id)` also clears the person's id from other people's rows (every single-column "on delete set null" key to a person: `notifications.from_user_id`, `exercise_youtube_videos.added_by`, `dev_tickets.created_by` and others) and reports them under `cleared`. New `delete_account()` for the Rust endpoint: deletes `auth.uid()`, refuses direct API calls (session user `authenticator`), returns the Storage files. |
| `9080_fix_definer_search_path.sql` | The three catalog security definer functions run with `search_path = ''`. |
| `9090_fix_logged_at_and_record_posts.sql` | The app's `set_logs.logged_at` must fall between one day before the workout started and 10 minutes after now, and a checked set keeps its time (uncheck, then check again, gives a new one). Record posts come only from the server. |
| `9990_fix_function_grants.sql` | Last migration: every function in public and private loses EXECUTE for PUBLIC and anon (anon keeps only the catalog calls), trigger functions lose it for authenticated too, and `purge_removed_saved_workouts` is server only. |
| `supabase/tests/auth-stub.sql` | Closer to Supabase: `extensions` schema, `auth.jwt()`, and new tables, functions and sequences granted ALL to anon and authenticated by default, so tests catch a missing revoke. |
| `supabase/scripts/push-order.md` | New section 4: the Rust service connects with the database connection string and uses `set local role authenticated` (no `gymbro_service` role; the check to run once on the project), and how `delete_account()` fits. |

`4300_posts_photos` changed with the rules: the record post is written by the server, and the photo checks turn the poster's Photos switch on first (and prove it hides the post while off).

New tests: 9100 (mentions cleared, nothing points at the deleted person, `delete_account()` deletes only the caller and refuses the `authenticator` login), 9110 (set time window and fixed time, server may correct, records server only, Photos switch on and off at once), 9990 (guard over every function: anon allowlist, no trigger function callable, no PUBLIC EXECUTE, server-only list, definer search_path). Removing 9990 makes its guard fail.

For the Rust stream: `delete_account()` now returns jsonb with `storage_files`; the endpoint should delete those files, then the login.
