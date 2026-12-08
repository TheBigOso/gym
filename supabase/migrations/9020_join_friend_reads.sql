-- Server wave 1 joining (integrator): what friends can see of a person's training (GYM-20, GYM-46.1).
--
-- GYM-20: sharing is opt-in and off by default. In Profile, Sharing, each person turns on exactly what friends see:
--   "Workouts done (dates and exercises)"  -> kind 'workouts'
--   "Stats (weights, reps, personal records)" -> kind 'stats'
-- public.friend_can_see(owner, kind) (social stream, 4010) is true only for the owner, or for an accepted friend
-- when nobody blocked anybody and the owner turned that kind on. A stranger, a pending or declined request, a
-- blocked person and anyone signed out always get false, so nothing here opens anything to them.
--
-- Rules in plain words:
-- * Sets (stats): a friend may read a person's checked, live sets (weight, reps, unit, when) only while the person
--   has Stats sharing on. Planned rows, removed rows and lifts held for review are never shown to friends (a held
--   lift is seen only by its owner, GYM-21). Friends never change anything: the add, change and delete rules stay
--   own rows only.
-- * Workouts (dates and exercises): sessions and picked exercises carry private notes (GYM-140, GYM-55.3), and a row
--   rule cannot hide one column, so friends do not read those tables directly. They call friend_workouts(friend),
--   which checks friend_can_see(friend, 'workouts') and returns only the day, name, muscle groups, times and the
--   exercises in order, for finished or stopped workouts that are not removed. Notes never leave.
-- * Saved workouts, stars and starred groups stay own rows only (not in the GYM-20 sharing list).

create policy "Friends: read shared stats" on public.set_logs for select to authenticated
  using (done and deleted_at is null and not held_for_review
         and user_id <> (select auth.uid())
         and public.friend_can_see(user_id, 'stats'));

comment on policy "Friends: read shared stats" on public.set_logs is
  'Accepted friends read checked, live, not-held sets only while the owner has Stats sharing on (off by default).';

-- training_done_sets reads through row level security; now that friends can read some sets, it keeps only the
-- caller's own (every stats and Last time function already filters by auth.uid() as well).
create or replace view public.training_done_sets with (security_invoker = true) as
select l.id, l.user_id, l.session_id, l.exercise_id, l.set_number, l.weight, l.unit, l.reps, l.half, l.drop_set,
       l.logged_at, l.held_for_review, l.logged_on_pro,
       public.training_convert(l.weight, l.unit, 'kg') as weight_kg,
       s.day, s.status, s.started_at, s.finished_at
from public.set_logs l
join public.workout_sessions s on s.id = l.session_id
join public.session_exercises e on e.session_id = l.session_id and e.exercise_id = l.exercise_id
where l.done
  and l.deleted_at is null
  and s.deleted_at is null
  and e.deleted_at is null
  and s.status in ('in_progress', 'finished', 'stopped')
  and l.user_id = (select auth.uid());

comment on view public.training_done_sets is
  'The caller''s own checked sets that count for stats and Last time. Friends'' shared sets are never mixed in.';

-- A friend's finished workouts: dates and exercises only (GYM-20 "Workouts done"). No notes, no sets.
-- Returns no rows unless the caller may see the friend's workouts. Newest first; p_days counts back from today
-- (null is all time); at most 200 rows.
create or replace function public.friend_workouts(friend uuid, p_days integer default 90)
returns table (id uuid, day date, name text, groups text[], status text, started_at timestamptz,
               finished_at timestamptz, exercises text[])
language sql stable security definer set search_path = '' as $$
  select s.id, s.day, s.name, s.groups, s.status, s.started_at, s.finished_at,
         coalesce((select array_agg(e.exercise_id order by e.position, e.exercise_id)
                     from public.session_exercises e
                    where e.session_id = s.id and e.deleted_at is null
                      -- A swapped-out exercise is listed only when it has a checked set (its sets still count).
                      and (not e.swapped_out or exists (
                        select 1 from public.set_logs l
                         where l.session_id = e.session_id and l.exercise_id = e.exercise_id
                           and l.done and l.deleted_at is null))), '{}')
  from public.workout_sessions s
  where s.user_id = friend
    and friend <> auth.uid()
    and public.friend_can_see(friend, 'workouts')
    and s.status in ('finished', 'stopped')
    and s.deleted_at is null
    and (p_days is null or s.day > current_date - p_days)
  order by s.day desc, s.started_at desc nulls last
  limit 200
$$;

revoke execute on function public.friend_workouts(uuid, integer) from public, anon;
grant execute on function public.friend_workouts(uuid, integer) to authenticated, service_role;
