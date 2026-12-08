# Shared shapes (owned by server stream 1, accounts)

Table, column and function names other streams can rely on. Stream 1 owns this file; ask the integrator for changes. Everything below lives in migrations 1000 to 1999, so it exists before any 2000, 3000 or 4000 migration runs.

## The user key
- Every user table points at the person with a column named `user_id uuid not null`.
- Point it at `public.profiles(id)` with `on delete cascade`, for example:
  `user_id uuid not null references public.profiles(id) on delete cascade`
- `public.profiles.id` is the same uuid as `auth.users.id` (it references `auth.users(id) on delete cascade`). A row in `profiles` exists only after the first-login step (the profile name), so a table that may get rows before that should reference `auth.users(id) on delete cascade` instead.
- Inside row level security use `auth.uid()` for the signed-in user. Write policies `to authenticated`, never to `anon`.

## Tables (stream 1)
| Table | Columns other streams use | Who reads | Who writes |
|---|---|---|---|
| `profiles` | `id`, `profile_name` (text, 1 to 24, letters, numbers, spaces, underscores), `tag_number` (smallint 1 to 9999), `time_zone` (IANA name, default `UTC`), `created_at` | owner only | the owner, a few private columns only; name and number only through the functions below |
| `profile_cards` | `id`, `profile_name`, `tag_number`, `avatar_path` (null unless the person is Pro now and has a picture) | every signed-in user | nobody (kept by triggers) |
| `reserved_names` | `word`, `kind` (`reserved` or `offensive`) | nobody but the service | service |
| `account_roles` | `user_id`, `role` (`owner` or `developer`) | own row; developers read every row | owner (through `grant_developer`, `remove_developer`) or the service; the owner row only by hand in SQL |
| `entitlements` | `user_id`, `plan` (`free` or `pro`), `billing_period` (`monthly`, `yearly`), `store` (`app_store`, `play_store`, `web`), `will_renew`, `renews_at`, `ends_at`, `payment_problem` | own row | service only (`service_set_entitlement`) |
| `pro_periods` | `id`, `user_id`, `started_at`, `ended_at` (null while open) | service only | service only (opened and closed by `service_set_entitlement`) |
| `billing_events` | `id` (the RevenueCat event id), `user_id`, `kind`, `payload` jsonb, `received_at`, `processed_at` | service only | service only |
| `pro_end_notices` | `user_id`, `period_ends_at`, `days_before` (30, 14, 3), `channel` (`email`, `push`), `sent_at` | service only | service only |
| `plan_features` | `feature` (`stats`, `leaderboards`, `photo_compare`, `profile_picture`, `custom_tag`, `ai_coach`), `needs_pro` | every signed-in user | nobody |
| `ad_views` | `user_id`, `day` (date in the person's time zone), `reason` | own rows | owner inserts today only; service |
| `body_weight_logs` (9120) | `id`, `user_id`, `weight` numeric(5,1) as typed, `unit` (`lb`, `kg`), `logged_at` | own rows; friends with the Body weight sharing switch on | own rows (insert `id, weight, unit, logged_at`); service |
| `workout_settings` | `user_id`, `goal`, `style`, `standard_sets`, `standard_reps`, `units` (`lb`, `kg`), `set_at`, `use_last_time`, `use_standard` (10000, both boolean, start true) | own row | own row (all but `set_at` on insert; all but `user_id` on update) |
| `notification_prefs` | `user_id`, `push_enabled`, `friend_request`, `request_accepted`, `friend_record`, `comment_replies`, `pro_ending` (all start true) | own row | own row |
| `push_tokens` | `user_id`, `token` (unique), `platform` (`ios`, `android`, `web`) | own rows | own rows, through `register_push_token` |

Workout settings belongs to stream 1 (the brief moved it from the training stream). Stream 2: do not create it; read it.

### Value spellings (the database uses snake case; the app's kebab keys map one to one)
- goal: `strength`, `endurance`, `hiit`, `one_rep_max`, `muscle_size` (default `muscle_size`)
- style: `straight`, `pyramid`, `reverse_pyramid`, `five_by_five`, `drop`, `super` (default `straight`, 4 sets of 10)
- units: `lb`, `kg`. Height keeps its own unit in `profiles.height_unit` (`in`, `cm`).

## Functions other streams may call
All live in `public` unless named `private.`. Service-only ones can be run only by `service_role`.
- `private.is_pro(uid uuid) returns boolean`: Pro now (plan `pro` and `ends_at` not passed). Use it in leaderboard and photo rules (GYM-151, GYM-94).
- `private.is_developer(uid uuid) returns boolean`: developer or owner. `private.is_owner(uid uuid)`.
- `private.today_for(uid uuid) returns date`: today in the person's time zone.
- `private.set_updated_at()`: trigger function that sets `updated_at = now()`; reuse it with `create trigger ... before update ... execute function private.set_updated_at()`.
- `public.has_feature(feature text) returns boolean`: the signed-in user may use that Pro feature now.
- `public.ad_status()`: whether to show today's video ad and banners, and whether the account is Pro (GYM-74.1, GYM-111).
- `public.delete_account(target uuid) returns jsonb` (service only) and `public.delete_account()` (the service acting as the signed-in person, 9070): removes every row of the person in every registered table and returns the Storage files the service must delete (GYM-208).
- `public.account_storage_files(target uuid)` and `public.account_rows_left(target uuid)` (service only): the files to remove first, and the check that nothing is left. Since 10020 the files are every path the person's rows name plus every object in their own folder (`<user id>/...`) in each registered bucket (`avatars`, `progress-photos`), once each.

## Calls for the app (stream 7) and the service (streams 5 and 6)
Errors carry plain words in `message` and a fixed key in `hint` (for example `bad_name`, `tag_taken`, `too_soon`, `needs_pro`, `not_owner`, `needs_two_factor`, `owner_protected`, `profile_exists`, `name_full`).
- `create_profile(name text, time_zone text default 'UTC') returns profiles`: the first-login step. Gives the number, makes the Free plan row, workout settings, notification settings and today's ad-free record.
- `name_problem(name text) returns text`, `tag_available(name text, tag integer) returns boolean`, `suggest_tags(name text, how_many integer default 5) returns smallint[]`: the live checks.
- `change_profile_name(name text, new_tag integer default null)` returns `(profile_name, tag_number, tag_changed)`. Free on a clash gets a new number; Pro on a clash gets `tag_taken`.
- `choose_tag(new_tag integer) returns profiles`: Pro only.
- `set_avatar(path text)` (Pro only, path starts with the user's id and a slash), `remove_avatar()`.
- `ad_status()` returns `(show_video_ad, show_banners, is_pro, today)`; `record_ad_shown(how text default 'shown')` (`shown` or `go_pro`).
- `save_workout_settings(new_goal text, new_style text) returns workout_settings` (leaves the two switches alone); `style_reps(style text) returns smallint[]`.
- `save_workout_choices(new_use_last_time boolean default null, new_use_standard boolean default null) returns workout_settings` (10000, GYM-89.5): a null leaves that switch as it is. The sync may instead send `use_last_time` and `use_standard` directly in its workout_settings upsert.
- `register_push_token(new_token text, new_platform text)`.
- `grant_developer(target uuid)`, `remove_developer(target uuid)`: owner with a two-factor session only. `developer_list()`: developers only.
- `service_set_entitlement(target, new_plan, new_billing_period, new_store, new_will_renew, new_renews_at, new_ends_at, new_payment_problem, at_time)` (service only): the one way a plan changes; opens and closes `pro_periods`.

## Delete account hook (every stream must do this)
`delete_account` walks a list of tables, `private.account_data`. Every table that holds a person's rows must be in it, in the same migration that creates the table:

```sql
insert into private.account_data (table_name, user_column, delete_order, storage_bucket, storage_path_column, stream)
values ('public.set_logs', 'user_id', 200, null, null, 'training')
on conflict (table_name, user_column) do nothing;
```

- `delete_order`: smaller runs first. Put child tables (rows that point at other user rows) before their parents. Stream ranges: 2000 to 2999 training uses 200 to 299, catalog 300 to 399, social 400 to 499; stream 1 uses 900 to 1000 and `profiles` is last at 1000.
- `storage_bucket` and `storage_path_column`: set both when the rows name files in Storage (progress photos). `delete_account` returns those paths so the service removes the files.
- A table whose rows name two people (friendships: `requester_id`, `addressee_id`) registers once per column. The key is `(table_name, user_column)`.
- Tables with no person column of their own (a child row found through its parent) need no row: give the foreign key to the parent `on delete cascade`.
- The guard test `1090_delete_account.test.sql` fails if any table has a foreign key to `profiles` or `auth.users` that neither cascades nor sets null and is not registered.

## Rules every table follows
- Row level security on, with the rules in a plain-words comment.
- Supabase grants every table to `anon` and `authenticated` by default: revoke what is not needed (`revoke all on public.x from anon;`) and grant only the columns a user may change.
- Functions: `security definer` only when needed, always with `set search_path = ''` and every name schema-qualified; revoke `execute` from `public`, `anon` (and `authenticated` for service-only ones).

## Server wave 2 shapes (stream s1, migrations 10000 to 10090)

### Saved workout exercises: taking one out (10030, for stream s8)
`public.saved_workout_exercises` is keyed by `(saved_workout_id, exercise_id)` and now has `deleted_at timestamptz` (null while the exercise is in the workout). The sync never hard deletes:
- Sync shape: key `['saved_workout_id', 'exercise_id']`, columns `['saved_workout_id', 'exercise_id', 'user_id', 'position', 'sets', 'deleted_at', 'updated_at']`, stamp `updated_at` (`deleted_at` must be added to `sync/rules.ts`, which the integrator owns).
- Take an exercise out: upsert the row with `deleted_at` set to any time (the app's clock). The server writes its own `now()`; sending it again keeps the first time. `updated_at` moves, so other devices pull the removal.
- Put it back (or add it again): upsert with `deleted_at` null.
- Readers that want the live exercises filter `deleted_at is null` and order by `position` (index `saved_workout_exercises_live`).
- Row level security is unchanged (2030): own rows only, only while the saved workout is visible (in the list or removed under 30 days). Removing the whole saved workout still sets `saved_workouts.removed_at`; its exercises stay as they are so Restore brings them back.
- Service roles (service_role, gymbro_service after `set local role service_role`) may set any `deleted_at`.

### Storage buckets
| Bucket | Path | Add or replace | Read | Delete |
|---|---|---|---|---|
| `avatars` (10020) | `<user id>/<name>.<jpg, jpeg, png, webp>`, name letters, numbers, `_`, `-`, up to 64 (the app uses a uuid); no subfolders | signed in, Pro now, own folder only | signed in: the picture on someone's card now (`profile_cards.avatar_path`), or anything in their own folder | signed in, own folder, any plan |
| `progress-photos` (4030) | `<user id>/...` | own folder | own folder (friends through the service's signed links) | own folder |

`avatars` is private, at most 2 MB a file, `image/jpeg`, `image/png`, `image/webp`. After uploading, call `set_avatar('<user id>/<name>.<ext>')` (Pro only). Path traversal (`..`), another person's folder and other endings are refused by the file rules.

### gymbro_service (10010)
The Rust service's login: `login noinherit`, no password in any file (Ryan sets it by hand), member of `authenticated` and `service_role`, usage on `public`, `private`, `auth`, may delete `auth.users` rows. It has no table rights until it runs `set local role authenticated` (with the person's claims) or `set local role service_role` inside a transaction. See `scripts/push-order.md` part 4.

### Pushing
Never `supabase db push` (it sorts 10000 before 2000). Use `scripts/push.sh` (see `scripts/push-order.md`). Every new function revokes EXECUTE from `public` and `anon` itself, and from `authenticated` when it is for the service only.
