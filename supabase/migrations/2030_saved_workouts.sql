-- Training stream: saved workouts and Recently removed workouts (GYM-192, GYM-201, GYM-125 to GYM-128, GYM-177).
-- Replaces src/pick/saved/saved-store.ts (saved, coachWorkout, removed).
--
-- * A row is written only by Save as a workout on Stats (GYM-192) or by accepting a coach workout (GYM-177).
--   Saving the same finished workout twice keeps one copy: source_session_id is unique among the saved list.
-- * One coach row per person (is_coach). A new accepted coach workout replaces it (the app removes the old one first).
-- * Remove sets removed_at (the server puts its own clock in, whatever the app sends). The person still sees the row
--   for 30 days in Recently removed and can restore it. After 30 days it is hidden from the person and cannot be
--   restored; it is kept only so its share link works until 90 days after removal (GYM-127), then
--   purge_removed_saved_workouts() deletes it.
-- * Weights are kept in the unit they were saved in (unit). Loading converts them to today's unit in the app.
-- INTEGRATOR: do not add these here (the catalog's 3xxx runs later). In a 9xxx migration, add
--   alter table public.saved_workout_exercises add constraint saved_workout_exercises_exercise_fk foreign key (exercise_id) references public.exercises(id);

create table public.saved_workouts (
  -- Made on the phone, so a retry never makes a second row.
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  -- Empty when no name was given: the row then shows its muscle groups and date.
  name text not null default '' check (length(name) <= 80),
  groups text[] not null default '{}' check (cardinality(groups) <= 20),
  -- The person's day it was saved.
  saved_on date not null,
  unit text not null check (unit in ('lb', 'kg')),
  -- The one workout accepted from the AI coach (GYM-177).
  is_coach boolean not null default false,
  -- The finished workout it was saved from, if any. Saving it again keeps one copy.
  source_session_id uuid,
  removed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (source_session_id, user_id) references public.workout_sessions (id, user_id) on delete set null (source_session_id)
);

comment on table public.saved_workouts is
  'Saved workouts and the coach row. removed_at starts the 30 day Recently removed window. Own rows only.';

create unique index saved_workouts_one_copy_per_session on public.saved_workouts (user_id, source_session_id)
  where source_session_id is not null and removed_at is null;
create unique index saved_workouts_one_coach on public.saved_workouts (user_id)
  where is_coach and removed_at is null;
create index saved_workouts_user_updated on public.saved_workouts (user_id, updated_at);
create index saved_workouts_removed on public.saved_workouts (removed_at) where removed_at is not null;

-- A saved exercise's sets as a list of rows: [{"weight": 155, "reps": 8, "half": false, "drop_set": false}, ...].
-- 1 to 10 rows, weight 0 to 9999 (the unit is the saved workout's), reps 1 to 999, one decimal, only the last row a half set.
create or replace function public.training_valid_saved_sets(sets jsonb) returns boolean
language sql immutable
set search_path = ''
as $$
  select jsonb_typeof(sets) = 'array'
    and jsonb_array_length(sets) between 1 and 10
    and not exists (
      select 1
      from jsonb_array_elements(sets) with ordinality as e(row, n)
      where jsonb_typeof(e.row) <> 'object'
         or jsonb_typeof(e.row -> 'weight') is distinct from 'number'
         or jsonb_typeof(e.row -> 'reps') is distinct from 'number'
         or (e.row -> 'weight')::numeric < 0 or (e.row -> 'weight')::numeric > 9999
         or (e.row -> 'reps')::numeric < 1 or (e.row -> 'reps')::numeric > 999
         or round((e.row -> 'weight')::numeric, 1) <> (e.row -> 'weight')::numeric
         or round((e.row -> 'reps')::numeric, 1) <> (e.row -> 'reps')::numeric
         or (e.row ? 'half' and jsonb_typeof(e.row -> 'half') <> 'boolean')
         or (e.row ? 'drop_set' and jsonb_typeof(e.row -> 'drop_set') <> 'boolean')
         or (coalesce((e.row ->> 'half')::boolean, false) and e.n <> jsonb_array_length(sets))
    )
$$;

create table public.saved_workout_exercises (
  saved_workout_id uuid not null,
  exercise_id text not null check (exercise_id ~ '^[a-z0-9][a-z0-9-]{0,99}$'),
  user_id uuid not null default auth.uid(),
  position integer not null check (position between 0 and 999),
  sets jsonb not null check (public.training_valid_saved_sets(sets)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (saved_workout_id, exercise_id),
  foreign key (saved_workout_id, user_id) references public.saved_workouts (id, user_id) on delete cascade
);

comment on table public.saved_workout_exercises is 'The exercises of a saved workout, in order, with their sets. Own rows only.';

create index saved_workout_exercises_user_updated on public.saved_workout_exercises (user_id, updated_at);

-- The app may mark a row removed, but the time always comes from the server, and a removed time is never moved.
create or replace function public.training_guard_saved() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.training_is_client() then
    if tg_op = 'INSERT' then
      if new.removed_at is not null then new.removed_at := now(); end if;
    elsif new.removed_at is not null then
      new.removed_at := case when old.removed_at is null then now() else old.removed_at end;
    end if;
  end if;
  return new;
end $$;

revoke all on function public.training_guard_saved() from public;

create trigger saved_workouts_guard before insert or update on public.saved_workouts
  for each row execute function public.training_guard_saved();
create trigger saved_workouts_touch before update on public.saved_workouts
  for each row execute function public.training_touch();
create trigger saved_workout_exercises_touch before update on public.saved_workout_exercises
  for each row execute function public.training_touch();

-- Row level security, in plain words:
-- * A signed-in person reads and changes only their own saved workouts, and only while each is in the saved list or
--   removed less than 30 days ago. Older removed workouts are out of sight and cannot be restored or changed.
-- * They add saved workouts only as themselves. They never delete one outright: Remove sets removed_at, and the
--   server deletes it 90 days after removal.
-- * The exercises of a saved workout follow the same rules as the workout they belong to.
-- * Nobody signed out reads or writes anything. Share links (social stream) read removed workouts through the
--   server only, up to 90 days after removal.
alter table public.saved_workouts enable row level security;
alter table public.saved_workout_exercises enable row level security;

create policy "Own saved workouts: read" on public.saved_workouts for select to authenticated
  using (user_id = (select auth.uid()) and (removed_at is null or removed_at > now() - interval '30 days'));
create policy "Own saved workouts: add" on public.saved_workouts for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Own saved workouts: change" on public.saved_workouts for update to authenticated
  using (user_id = (select auth.uid()) and (removed_at is null or removed_at > now() - interval '30 days'))
  with check (user_id = (select auth.uid()));

create policy "Own saved exercises: read" on public.saved_workout_exercises for select to authenticated
  using (user_id = (select auth.uid())
         and exists (select 1 from public.saved_workouts s where s.id = saved_workout_id));
create policy "Own saved exercises: add" on public.saved_workout_exercises for insert to authenticated
  with check (user_id = (select auth.uid())
              and exists (select 1 from public.saved_workouts s where s.id = saved_workout_id));
create policy "Own saved exercises: change" on public.saved_workout_exercises for update to authenticated
  using (user_id = (select auth.uid())
         and exists (select 1 from public.saved_workouts s where s.id = saved_workout_id))
  with check (user_id = (select auth.uid()));
create policy "Own saved exercises: delete" on public.saved_workout_exercises for delete to authenticated
  using (user_id = (select auth.uid())
         and exists (select 1 from public.saved_workouts s where s.id = saved_workout_id));

revoke all on public.saved_workouts, public.saved_workout_exercises from anon, authenticated;
grant select, insert, update on public.saved_workouts to authenticated;
grant select, insert, update, delete on public.saved_workout_exercises to authenticated;
grant all on public.saved_workouts, public.saved_workout_exercises to service_role;

-- Recently removed workouts on Profile (GYM-201): removed in the last 30 days, newest first, with whole days left.
create or replace function public.recently_removed_workouts()
returns table (id uuid, name text, groups text[], saved_on date, unit text, is_coach boolean, removed_at timestamptz, days_left integer)
language sql stable
security invoker
set search_path = ''
as $$
  select s.id, s.name, s.groups, s.saved_on, s.unit, s.is_coach, s.removed_at,
         greatest(0, 30 - floor(extract(epoch from (now() - s.removed_at)) / 86400)::integer) as days_left
  from public.saved_workouts s
  where s.user_id = (select auth.uid())
    and s.removed_at is not null
    and s.removed_at > now() - interval '30 days'
  order by s.removed_at desc
$$;

-- Restore from Recently removed (GYM-201): back in the saved list with the same exercises and numbers.
-- A restored coach workout goes back to the coach row only when that row is empty, else it joins the list.
-- Fails when the workout is not the caller's or was removed 30 or more days ago.
create or replace function public.restore_saved_workout(p_id uuid)
returns public.saved_workouts
language plpgsql
security invoker
set search_path = ''
as $$
declare
  restored public.saved_workouts;
begin
  update public.saved_workouts s
     set removed_at = null,
         is_coach = s.is_coach and not exists (
           select 1 from public.saved_workouts c
           where c.user_id = s.user_id and c.is_coach and c.removed_at is null),
         source_session_id = case when exists (
           select 1 from public.saved_workouts c
           where c.user_id = s.user_id and c.source_session_id = s.source_session_id and c.removed_at is null)
           then null else s.source_session_id end
   where s.id = p_id
     and s.user_id = (select auth.uid())
     and s.removed_at is not null
     and s.removed_at > now() - interval '30 days'
  returning s.* into restored;
  if restored.id is null then
    raise exception 'This workout cannot be restored' using errcode = 'P0002';
  end if;
  return restored;
end $$;

-- Server only: deletes saved workouts removed 90 or more days ago (their share links stop). Returns how many.
-- The worker (stream 6) calls it once a day.
create or replace function public.purge_removed_saved_workouts(p_now timestamptz default now())
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  gone integer;
begin
  delete from public.saved_workouts where removed_at is not null and removed_at <= p_now - interval '90 days';
  get diagnostics gone = row_count;
  return gone;
end $$;

revoke all on function public.training_valid_saved_sets(jsonb) from public;
revoke all on function public.recently_removed_workouts() from public;
revoke all on function public.restore_saved_workout(uuid) from public;
revoke all on function public.purge_removed_saved_workouts(timestamptz) from public;
grant execute on function public.training_valid_saved_sets(jsonb) to authenticated, service_role;
grant execute on function public.recently_removed_workouts() to authenticated;
grant execute on function public.restore_saved_workout(uuid) to authenticated;
grant execute on function public.purge_removed_saved_workouts(timestamptz) to service_role;
