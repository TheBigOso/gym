-- Server wave 2, stream s1: taking an exercise out of a saved workout through the sync (GYM-192, for stream s8).
--
-- saved_workout_exercises is keyed by (saved_workout_id, exercise_id) and had no deleted_at, so the sync, which only
-- ever upserts, had no way to tell a person's other devices that an exercise was taken out. Now it works like
-- session_exercises and favorites: taking an exercise out sets deleted_at; adding the same exercise back is an
-- upsert with deleted_at null. Readers that want the live exercises filter on deleted_at is null.
--
-- * The time comes from the server, whatever the app sends: any non-null deleted_at from the app becomes now(),
--   and a row already taken out keeps its first time until it is put back (deleted_at null).
-- * Row level security does not change (2030): a person reads, adds, changes and deletes only their own saved
--   exercises, only while the saved workout itself is visible to them. The table-wide update grant to
--   authenticated (2030) already covers the new column.
-- * Hard delete stays allowed for the person (2030) and the service, but the sync never uses it.

alter table public.saved_workout_exercises add column if not exists deleted_at timestamptz;

comment on column public.saved_workout_exercises.deleted_at is
  'Set when the exercise is taken out of the saved workout (server time). Null while it is in the workout.';

create or replace function public.training_guard_saved_exercise() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.training_is_client() and new.deleted_at is not null then
    if tg_op = 'UPDATE' and old.deleted_at is not null then
      new.deleted_at := old.deleted_at;
    else
      new.deleted_at := now();
    end if;
  end if;
  return new;
end $$;
revoke all on function public.training_guard_saved_exercise() from public, anon, authenticated;

drop trigger if exists saved_workout_exercises_guard on public.saved_workout_exercises;
create trigger saved_workout_exercises_guard before insert or update on public.saved_workout_exercises
  for each row execute function public.training_guard_saved_exercise();

-- Live exercises of a saved workout in order (used by loading a saved workout).
create index if not exists saved_workout_exercises_live on public.saved_workout_exercises (saved_workout_id, position)
  where deleted_at is null;

grant update (deleted_at) on public.saved_workout_exercises to authenticated;
