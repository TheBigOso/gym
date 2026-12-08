-- Training stream: workout sessions, the exercises picked for them in order, and every set row.
-- Tickets: GYM-01.2, GYM-01.6, GYM-08.2, GYM-44.1, GYM-55.3, GYM-83.1.
-- Replaces the app stand-ins: session.pickedExercises, selectedGroups, workoutInProgress and unfinishedEarlier
-- (src/state/session.ts); today-workout.ts (name, sets, currentExercise, startedAt, finished); workout/store.ts swappedOut.
--
-- How the app's day maps here:
-- * Today's picks before Start workout are a session with status 'planned' for the person's own day (`day`, the date
--   on the phone in the person's time zone, GYM-44.1). A new day simply has no planned row yet; yesterday's planned
--   row is left as it was. At most one planned session per person per day.
-- * Start workout turns it to 'in_progress' (at most one per person). Finish turns it to 'finished', Stop to 'stopped'.
--   An in-progress session whose day is before today is the "unfinished from an earlier day" case (GYM-93).
-- * Ids of sessions and set rows are made on the phone (UUIDs), so sending the same write again never makes a second row.
-- * Rows are never hard deleted by the app: deleted_at marks a removed row so other devices learn about it.
--
-- Exercise ids are text slugs, the same ids as the app's exercise index (for example 'barbell-bench-press').
-- The catalog stream owns public.exercises; for now the id is only checked for shape.
-- INTEGRATOR: do not add these here (the catalog's 3xxx runs later). In a 9xxx migration, add
--   alter table public.session_exercises add constraint session_exercises_exercise_fk foreign key (exercise_id) references public.exercises(id);
--   alter table public.set_logs add constraint set_logs_exercise_fk foreign key (exercise_id) references public.exercises(id);
-- (and the same for public.saved_workout_exercises and public.favorites, see 2030 and 2020).
--
-- user_id references auth.users directly so this range stands alone; public.profiles(id) is the same uuid.

create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  status text not null default 'planned' check (status in ('planned', 'in_progress', 'finished', 'stopped')),
  -- The person's own day (their time zone) the workout belongs to.
  day date not null,
  -- The person's time zone when the session was made, for example 'America/Los_Angeles'. Kept for the record only.
  time_zone text check (time_zone is null or length(time_zone) between 1 and 64),
  -- Optional name typed on Your workout (GYM-192). Empty means it is listed by its muscle groups and date.
  name text not null default '' check (length(name) <= 80),
  -- Muscle groups ticked for the day (GYM-44, GYM-86).
  groups text[] not null default '{}' check (cardinality(groups) <= 20),
  -- The exercise open on the Workout screen. Empty means the first picked one.
  current_exercise text not null default '' check (length(current_exercise) <= 100),
  started_at timestamptz,
  finished_at timestamptz,
  -- Private note on the finished workout (GYM-140). Never shared.
  note text not null default '' check (length(note) <= 2000),
  -- The person's switch to let friends see this workout (social stream reads it through its own functions).
  shared boolean not null default false,
  -- Server only: filled by the Pro stamping job (GYM-151). The app can never write it.
  logged_on_pro boolean,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  -- Lets child tables prove they belong to the same person (see the foreign keys below).
  unique (id, user_id),
  check (status not in ('in_progress', 'finished') or started_at is not null),
  check (status <> 'finished' or finished_at is not null),
  check (finished_at is null or started_at is null or finished_at >= started_at)
);

comment on table public.workout_sessions is
  'One workout per row: planned (today''s picks), in progress, finished or stopped. Own rows only.';

-- One workout in progress per person, and one planned workout per person per day.
create unique index workout_sessions_one_in_progress on public.workout_sessions (user_id)
  where status = 'in_progress' and deleted_at is null;
create unique index workout_sessions_one_planned_per_day on public.workout_sessions (user_id, day)
  where status = 'planned' and deleted_at is null;
create index workout_sessions_user_day on public.workout_sessions (user_id, day desc);
create index workout_sessions_user_updated on public.workout_sessions (user_id, updated_at);

-- The exercises of a session in the order picked (GYM-44, GYM-83), with swapped-out ones kept (their checked sets count).
create table public.session_exercises (
  session_id uuid not null,
  exercise_id text not null check (exercise_id ~ '^[a-z0-9][a-z0-9-]{0,99}$'),
  user_id uuid not null default auth.uid(),
  -- 0 is the first picked. Not unique, so the app can rewrite the order one row at a time.
  position integer not null check (position between 0 and 999),
  -- Swapped out during the workout (Ryan, 2026-12-07). Its checked sets still count at Finish.
  swapped_out boolean not null default false,
  -- Rest between sets and a note for this exercise in this workout (GYM-55.3).
  rest_seconds integer check (rest_seconds is null or rest_seconds between 0 and 3600),
  note text not null default '' check (length(note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (session_id, exercise_id),
  foreign key (session_id, user_id) references public.workout_sessions (id, user_id) on delete cascade
);

comment on table public.session_exercises is
  'Exercises picked for a workout, in order. Keyed by session and exercise, so a resend never duplicates. Own rows only.';

create index session_exercises_user_updated on public.session_exercises (user_id, updated_at);

-- Every set row of every exercise, planned or checked off (GYM-08, GYM-88, GYM-138).
create table public.set_logs (
  -- Made on the phone, so a retry never makes a second row.
  id uuid primary key,
  user_id uuid not null default auth.uid(),
  session_id uuid not null,
  exercise_id text not null,
  -- Row number within the exercise, 1 to 10 (up to 10 sets; a half set is the last row).
  set_number integer not null check (set_number between 1 and 10),
  -- Weight as typed, one decimal, in the unit it was typed in (GYM-202). 0 is bodyweight.
  weight numeric(5, 1) not null default 0,
  unit text not null check (unit in ('lb', 'kg')),
  -- Reps as typed, one decimal (GYM-138), 1 to 999.
  reps numeric(4, 1) not null check (reps >= 1 and reps <= 999),
  -- The reps the row started with, before the person changed it (optional).
  target_reps numeric(4, 1) check (target_reps is null or (target_reps >= 1 and target_reps <= 999)),
  -- Checked off on the Workout screen.
  done boolean not null default false,
  -- The last row of a half set, like the 5th row of 4.5 sets (GYM-138).
  half boolean not null default false,
  -- Marked as a drop set (Drop sets style, Ryan 2026-12-05).
  drop_set boolean not null default false,
  -- When it was checked off, from the phone's clock. Filled with now() if the phone leaves it empty.
  -- The Pro stamping job judges each set by this time, so a set synced days later still counts when it was lifted.
  logged_at timestamptz,
  -- Server only (GYM-151): was the person Pro at logged_at. The app can never write it.
  logged_on_pro boolean,
  -- Server only (GYM-21): the lift is held for review by the 20 lb rule. The app can never write it.
  held_for_review boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (weight >= 0 and ((unit = 'lb' and weight <= 9999) or (unit = 'kg' and weight <= 4500))),
  check (not done or logged_at is not null),
  foreign key (session_id, user_id) references public.workout_sessions (id, user_id) on delete cascade,
  foreign key (session_id, exercise_id) references public.session_exercises (session_id, exercise_id) on delete cascade
);

comment on table public.set_logs is
  'Each set row: weight with its unit, reps, done, half set, drop set, logged_at. logged_on_pro and held_for_review are server only. Own rows only.';
comment on column public.set_logs.logged_on_pro is 'Server only. Filled by the Pro stamping job from pro_periods and logged_at.';

-- One live row per set number of an exercise in a session.
create unique index set_logs_one_per_number on public.set_logs (session_id, exercise_id, set_number) where deleted_at is null;
-- GYM-01.6: last session and stats read by person, exercise and time.
create index set_logs_user_exercise_created on public.set_logs (user_id, exercise_id, created_at);
create index set_logs_user_exercise_logged on public.set_logs (user_id, exercise_id, logged_at) where done and deleted_at is null;
create index set_logs_user_updated on public.set_logs (user_id, updated_at);

-- Guards for the server-only columns and for logged_at. Raises instead of quietly ignoring, so a wrong app write is seen.
create or replace function public.training_guard_set_logs() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.training_is_client() then
    if tg_op = 'INSERT' then
      if new.logged_on_pro is not null then
        raise exception 'logged_on_pro is set by the server only' using errcode = '42501';
      end if;
      if new.held_for_review then
        raise exception 'held_for_review is set by the server only' using errcode = '42501';
      end if;
    else
      if new.logged_on_pro is distinct from old.logged_on_pro then
        raise exception 'logged_on_pro is set by the server only' using errcode = '42501';
      end if;
      if new.held_for_review is distinct from old.held_for_review then
        raise exception 'held_for_review is set by the server only' using errcode = '42501';
      end if;
    end if;
  end if;
  if new.done and new.logged_at is null then
    new.logged_at := now();
  end if;
  return new;
end $$;

create or replace function public.training_guard_sessions() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.training_is_client() then
    if tg_op = 'INSERT' and new.logged_on_pro is not null then
      raise exception 'logged_on_pro is set by the server only' using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and new.logged_on_pro is distinct from old.logged_on_pro then
      raise exception 'logged_on_pro is set by the server only' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

revoke all on function public.training_guard_set_logs() from public;
revoke all on function public.training_guard_sessions() from public;

create trigger set_logs_guard before insert or update on public.set_logs
  for each row execute function public.training_guard_set_logs();
create trigger workout_sessions_guard before insert or update on public.workout_sessions
  for each row execute function public.training_guard_sessions();
create trigger workout_sessions_touch before update on public.workout_sessions
  for each row execute function public.training_touch();
create trigger session_exercises_touch before update on public.session_exercises
  for each row execute function public.training_touch();
create trigger set_logs_touch before update on public.set_logs
  for each row execute function public.training_touch();

-- Row level security, in plain words:
-- * A signed-in person reads, adds, changes and removes only their own sessions, picked exercises and sets.
-- * A row can only be added or changed with the person's own user_id, and the foreign keys make every picked
--   exercise and set belong to a session of that same person.
-- * Nobody signed out reads or writes anything. Friends never read these tables directly; the social stream
--   shares workouts only through its own functions that check the share switches.
-- * The server (service_role) bypasses these rules for its jobs (Pro stamping, held lifts, ranks, clean-up).
alter table public.workout_sessions enable row level security;
alter table public.session_exercises enable row level security;
alter table public.set_logs enable row level security;

create policy "Own sessions: read" on public.workout_sessions for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Own sessions: add" on public.workout_sessions for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Own sessions: change" on public.workout_sessions for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own sessions: delete" on public.workout_sessions for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "Own picked exercises: read" on public.session_exercises for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Own picked exercises: add" on public.session_exercises for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Own picked exercises: change" on public.session_exercises for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own picked exercises: delete" on public.session_exercises for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "Own sets: read" on public.set_logs for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Own sets: add" on public.set_logs for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Own sets: change" on public.set_logs for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own sets: delete" on public.set_logs for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.workout_sessions, public.session_exercises, public.set_logs from anon, authenticated;
grant select, insert, update, delete on public.workout_sessions, public.session_exercises, public.set_logs to authenticated;
grant all on public.workout_sessions, public.session_exercises, public.set_logs to service_role;
