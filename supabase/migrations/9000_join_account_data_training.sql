-- Server wave 1 joining (integrator): Delete account reaches every training table (GYM-208).
-- The training stream (2000 to 2999) ran before it knew about private.account_data, so its tables are registered
-- here, as supabase/SHAPES.md asks. Training uses delete orders 200 to 299, children before their parents:
-- sets point at picked exercises, picked exercises point at sessions, saved exercises point at saved workouts.
-- Most of these also cascade from auth.users, but delete_account runs before the login is deleted, so every
-- table must be listed for the person's rows to go in that one transaction.

insert into private.account_data (table_name, user_column, delete_order, storage_bucket, storage_path_column, stream)
values
  ('public.set_logs', 'user_id', 200, null, null, 'training'),
  ('public.session_exercises', 'user_id', 210, null, null, 'training'),
  ('public.workout_sessions', 'user_id', 220, null, null, 'training'),
  ('public.saved_workout_exercises', 'user_id', 230, null, null, 'training'),
  ('public.saved_workouts', 'user_id', 240, null, null, 'training'),
  ('public.favorites', 'user_id', 250, null, null, 'training'),
  ('public.starred_groups', 'user_id', 260, null, null, 'training')
on conflict (table_name, user_column) do nothing;
