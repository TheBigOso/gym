# Push order for a real Supabase project

How to put the wave 1 database on a real Supabase project (first `gymbro-dev`, ref nxoizixzlerzxqfoaosx). Only the integrator pushes, and only after `supabase/scripts/db-test.sh <database>` passes on the same commit.

Never apply `supabase/tests/auth-stub.sql` or any `supabase/tests/*.test.sql` file to a real project: the stub replaces Supabase's own `auth` functions and the tests make and change rows.

## 1. Connection
Use the project's direct connection (or session pooler) as the `postgres` role, from an environment variable, never a file in the repo:

```
export DATABASE_URL='postgresql://postgres:<password>@db.<ref>.supabase.co:5432/postgres'   # typed in the shell only
```

## 2. Migrations, in this exact order
Every file in `supabase/migrations`, sorted by its number (the same order `db-test.sh` uses, `ls | sort -V`). Each file runs in its own transaction and stops at the first error:

1. `migrations/1000_accounts_base.sql`
2. `migrations/1010_profiles.sql`
3. `migrations/1020_plan.sql`
4. `migrations/1030_profile_cards.sql`
5. `migrations/1040_account_roles.sql`
6. `migrations/1050_ad_views.sql`
7. `migrations/1060_workout_settings.sql`
8. `migrations/1070_notifications.sql`
9. `migrations/1080_profile_functions.sql`
10. `migrations/1090_delete_account.sql`
11. `migrations/2000_training_helpers.sql`
12. `migrations/2010_workout_sessions.sql`
13. `migrations/2020_favorites.sql`
14. `migrations/2030_saved_workouts.sql`
15. `migrations/2040_training_functions.sql`
16. `migrations/3000_catalog.sql`
17. `migrations/3010_catalog_search.sql`
18. `migrations/3020_exercise_youtube_videos.sql`
19. `migrations/4000_social_helpers.sql`
20. `migrations/4001_notifications.sql`
21. `migrations/4010_friendships.sql`
22. `migrations/4020_contacts_and_invites.sql`
23. `migrations/4030_progress_photos.sql`
24. `migrations/4040_activity_posts.sql`
25. `migrations/4050_exercise_comments.sql`
26. `migrations/4060_exercise_feedback.sql`
27. `migrations/4070_leaderboard.sql`
28. `migrations/4080_coach.sql`
29. `migrations/4090_dev_tickets.sql`
30. `migrations/9000_join_account_data_training.sql`
31. `migrations/9010_join_foreign_keys.sql`
32. `migrations/9020_join_friend_reads.sql`
33. `migrations/9030_join_friend_search_and_developer.sql`
34. `migrations/9040_join_library_search_live_rows.sql`
35. `migrations/9050_join_social_seams.sql`
36. `migrations/9060_fix_photos_switch.sql`
37. `migrations/9070_fix_delete_account.sql`
38. `migrations/9080_fix_definer_search_path.sql`
39. `migrations/9090_fix_logged_at_and_record_posts.sql`
40. `migrations/9990_fix_function_grants.sql`

Added after the first dev push (2026-12-08). On a fresh project they run in number order, before 9990. On the dev project, where 9990 is already applied, push them on their own: `supabase db push --include-all` (the CLI refuses versions older than the newest applied one without it), or psql each file in this order:

41. `migrations/9100_fix_exercises_no_delete_search_path.sql`
42. `migrations/9110_coach_message_usage.sql`
43. `migrations/9120_body_weight_logs.sql`

They add no functions, so 9990's grant sweep has nothing to redo for them.

With psql:

```
cd supabase
for f in $(ls migrations/*.sql | sort -V); do
  echo "== $f"
  psql "$DATABASE_URL" -X -q -1 -v ON_ERROR_STOP=1 -f "$f" || { echo "STOPPED at $f"; break; }
done
```

Or with the Supabase CLI from the repo root (`supabase link --project-ref <ref>`, then `supabase db push`): the CLI reads `<number>_<what>.sql` names as versions and applies them in the same order. Use one way only, so the CLI's migration history stays true; if psql was used, record the versions with `supabase migration repair --status applied <number>` for each file.

Why this order matters:
- 1000 to 1090 (accounts) first: `private` schema, `private.account_data`, `profiles`, `private.is_pro`, `private.is_developer`.
- 2000 to 2040 (training) and 3000 to 3020 (catalog) next; 3000 enables `pg_trgm` in the `extensions` schema.
- 4000 to 4090 (social) after accounts, because its seams and rules call the accounts functions. 4030 makes the private `progress-photos` bucket and its file rules only where `storage.buckets` exists, which is true on a real project.
- 9000 to 9090 (integrator joins and validation fixes) after that: they need every stream's tables. 9010 adds the foreign keys to `public.exercises`; on an empty project they validate at once.
- 9990 (function grants) must stay the last file: it removes the EXECUTE that Supabase gives anon and authenticated on every new function. Any later migration must revoke for itself; test 9990 checks every function.

## 3. Catalog seed (right after the migrations, before any app traffic)
Training rows must name a real exercise (9010), so load the catalog before anyone signs in:

```
psql "$DATABASE_URL" -X -q -v ON_ERROR_STOP=1 -f supabase/scripts/catalog/seed.sql
psql "$DATABASE_URL" -X -Atc "select count(*) from public.exercises where removed_at is null; select public.catalog_version();"
```

Expect 2871 live exercises. Loading the same seed again must leave `catalog_version()` unchanged (the seed is safe to rerun). Regenerate it with `supabase/scripts/catalog/make_seed.py` whenever the animation files change, then load it the same way.

## 4. The Rust service's database login
Migrations do not make a `gymbro_service` login role: on Supabase, login roles are managed in the dashboard, not by migrations. The Rust service (services/crates/db) connects with the project's database connection string (the `postgres` user, from an environment variable such as `DATABASE_URL`, never a file) and, for every request made for a person, runs inside one transaction:

```
select set_config('request.jwt.claims', '<the checked token claims, role forced to authenticated>', true);
set local role authenticated;
```

so row level security applies exactly as for the app. Jobs that must see everyone's rows use `set local role service_role` the same way. On Supabase `postgres` is a member of `authenticated` and `service_role` (Supabase's own pgTAP helpers, `tests.authenticate_as`, switch roles like this as `postgres`). Check it once after the push in the SQL editor:

```
select pg_has_role('postgres', 'authenticated', 'member') as can_act_as_user,
       pg_has_role('postgres', 'service_role', 'member') as can_act_as_service;
begin; set local role authenticated; select current_user; rollback;
```

Both must be true and `current_user` must read `authenticated`. Delete account: the endpoint calls `public.delete_account()` (no arguments) inside that transaction; it deletes only the caller (`auth.uid()`), refuses calls that come straight through the Supabase API (PostgREST logs in as `authenticator`), and returns `storage_files`, which the service deletes through the Storage API (with SUPABASE_SECRET_KEY); then, after `reset role`, it deletes the caller's auth.users row in the same transaction and commits only if every step worked. Check on the real project that the service login may delete from auth.users.

## 5. After the push
1. Run the Supabase advisors (security and performance) and fix anything they raise before the app uses the project.
2. Check the API grants (PostgREST): Supabase grants every new table to `anon` and `authenticated` by default. The migrations revoke what is not needed; confirm with
   `select table_name, grantee, privilege_type from information_schema.role_table_grants where table_schema = 'public' and grantee = 'anon';`
   Only the catalog tables (`exercises`, `muscle_groups`, `muscle_group_nicknames`, `catalog_state`) and approved YouTube links should be readable by `anon`.
3. Check that the `private` schema is not in the API's exposed schemas (Settings, API: only `public`).
4. Storage: confirm the `progress-photos` bucket is private with its three file rules (4030). The `avatars` bucket (accounts, GYM-94) is not made by any migration yet: make it private with upload under `<user id>/` only, and read through signed links.
5. Owner row: after Ryan's account exists, set it by hand in the SQL editor (snippet in `1040_account_roles.sql`). Giving developer status then needs a two-factor session (`aal2`) and a friend (9030).
6. Smoke checks as a real signed-in user: `select public.ad_status();`, `select * from public.library_search('bench');`, `select public.catalog_version();`.
