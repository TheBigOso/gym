# Server wave 2, stream s1: database (GYM-89.5, GYM-94, GYM-100, GYM-192, GYM-208)

Branch server2-db. Migrations 10000 to 10030, their tests, push.sh and test-push.sh.

## What changed
- `10000_workout_settings_use_flags.sql` (GYM-89.5): `workout_settings.use_last_time` and `use_standard`, boolean, not null, default true; insert and update grants to authenticated so the sync can upsert them; new `save_workout_choices(new_use_last_time, new_use_standard)` (a null leaves that switch alone). `save_workout_settings` is unchanged and leaves the switches alone.
- `10010_service_role.sql` (GYM-100): the `gymbro_service` login (noinherit, no password, no special powers), member of authenticated and service_role, usage on public, private and auth, may read `auth.users.id` and delete `auth.users` rows. Made only when missing. A grant postgres may not give on the real project prints a WARNING with the statement to run by hand instead of stopping the push. Ryan sets the password by hand.
- `10020_avatars_bucket.sql` (GYM-94, GYM-208): private `avatars` bucket, 2 MB, JPEG, PNG, WebP; four file rules (see SHAPES.md). Add and replace: Pro now, only `<own id>/<plain name>.<jpg|jpeg|png|webp>`. Read: the picture on someone's card now, or the person's own folder. Delete: own folder on any plan.
  `account_storage_files` (used by `delete_account`) now also returns every object in the person's own folder in each registered bucket, so pictures that were replaced are deleted too, not only the current one. It already returned the current avatar (profiles is registered with `avatars`, `avatar_path`).
- `10030_saved_exercises_soft_delete.sql` (GYM-192, for s8): `saved_workout_exercises.deleted_at`; the server stamps its own time (the app's time is ignored, a second removal keeps the first time); update grant to authenticated; row level security unchanged; index on live rows.
- `tests/auth-stub.sql`: a Storage stand-in (`storage.buckets`, `storage.objects` with row level security, `storage.foldername`, `filename`, `extension` written as Supabase writes them). With it, 4030's progress-photos rules now also run locally.
- `scripts/push.sh`: applies missing migrations in `sort -V` order, one transaction per file together with its version record in `supabase_migrations.schema_migrations` (made if missing), `--dry-run`, `--baseline <version>` for a database whose earlier files were applied by hand. `scripts/test-push.sh` proves it. `push-order.md` bans `supabase db push` and describes the new files and gymbro_service. `SHAPES.md` has the new shapes.

## Choices to check
- The plan said avatar delete "only while Pro". Deleting is allowed in the person's own folder on any plan, so someone who is no longer Pro can still take their picture down (a privacy choice). One line to change in 10020 if Ryan wants the plan as written.
- The read rule also lets a person read their own folder (needed so an upsert from Storage works and so a Free person can see their kept picture).

## How to test
```
supabase/scripts/db-test.sh gym_w2s1        # 36 tests, 0 failed
supabase/scripts/test-push.sh gym_w2s1_push # 5 checks
```

## What is left
- `gymbro/src/sync/rules.ts` (integrator): add `deleted_at` to the `saved_workout_exercises` columns.
- Push 10000 to 10030 to gymbro-dev with push.sh (needs Ryan); run `--dry-run` first, and `--baseline 9120` if the wave 1 versions were never recorded.
- Ryan: set the gymbro_service password by hand and put the connection string in Fly secrets.
