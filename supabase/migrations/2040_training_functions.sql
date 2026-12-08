-- Training stream: "Last time", stats and personal records, all worked out from the caller's own sets.
-- Tickets: GYM-08.2, GYM-55.3, GYM-89.4 (get_last_session), GYM-01.6 and GYM-10.1 (views, compare with last time,
-- personal records), GYM-33.1 (totals by week, month, quarter, year), GYM-33.5 (weight moved per range),
-- GYM-61.1 (one exercise for a range), GYM-65.2 (total workout for a range), GYM-203 (records a set beats).
--
-- Every function here runs with the caller's rights (security invoker), so row level security on the tables
-- decides what it can see: a person only ever gets numbers from their own sets. None takes a user id.
-- Weights keep the unit they were typed in; functions that add weights together convert each set exactly to the
-- unit asked for (p_unit) and leave rounding to one decimal to the app (GYM-202).
-- Days are the person's own days (workout_sessions.day). Ranges end on p_today, the phone's date, and count
-- p_days days back including it (1 is today only). A null p_days means all time.

-- A weight in another unit, exactly (no rounding).
create or replace function public.training_convert(p_weight numeric, p_from text, p_to text) returns numeric
language sql immutable
set search_path = ''
as $$
  select case
    when p_from = p_to then p_weight
    when p_from = 'lb' then p_weight * 0.45359237
    else p_weight / 0.45359237
  end
$$;

-- Every checked set that counts: not removed, in a workout that is going, finished or stopped (planned ones are not
-- lifted yet), and its exercise not removed from the workout. Swapped-out exercises count (Ryan, 2026-12-07).
create view public.training_done_sets with (security_invoker = true) as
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
  and s.status in ('in_progress', 'finished', 'stopped');

comment on view public.training_done_sets is 'The caller''s checked sets that count for stats and Last time. Reads through row level security.';

-- "Last time" (GYM-08.2, GYM-89.4): the checked sets of one exercise from the caller's most recent finished or stopped
-- workout that has any, in set order. p_exclude_session leaves out the workout open now.
create or replace function public.get_last_session(p_exercise_id text, p_exclude_session uuid default null)
returns table (session_id uuid, day date, finished_at timestamptz, set_number integer, weight numeric, unit text,
               reps numeric, half boolean, drop_set boolean, logged_at timestamptz)
language sql stable
security invoker
set search_path = ''
as $$
  with last as (
    select d.session_id
    from public.training_done_sets d
    where d.user_id = (select auth.uid())
      and d.exercise_id = p_exercise_id
      and d.status in ('finished', 'stopped')
      and d.session_id is distinct from p_exclude_session
    order by d.day desc, coalesce(d.finished_at, d.logged_at) desc, d.logged_at desc
    limit 1
  )
  select d.session_id, d.day, d.finished_at, d.set_number, d.weight, d.unit, d.reps, d.half, d.drop_set, d.logged_at
  from public.training_done_sets d
  join last on last.session_id = d.session_id
  where d.exercise_id = p_exercise_id
  order by d.set_number
$$;

-- Per-set comparison with the previous session (GYM-10.1): every checked set of a workout next to the same set number
-- of the same exercise in the caller's previous workout that had it. prev_* are null when there is none.
create or replace function public.compare_with_last(p_session_id uuid)
returns table (exercise_id text, set_number integer, weight numeric, unit text, reps numeric,
               prev_session_id uuid, prev_weight numeric, prev_unit text, prev_reps numeric)
language sql stable
security invoker
set search_path = ''
as $$
  with this as (
    select s.id, s.day, coalesce(s.started_at, s.created_at) as began
    from public.workout_sessions s
    where s.id = p_session_id and s.user_id = (select auth.uid())
  ),
  prev as (
    select distinct on (d.exercise_id) d.exercise_id, d.session_id
    from public.training_done_sets d, this
    where d.user_id = (select auth.uid())
      and d.session_id <> this.id
      and (d.day, coalesce(d.started_at, d.logged_at)) < (this.day, this.began)
      and d.exercise_id in (select x.exercise_id from public.training_done_sets x where x.session_id = this.id)
    order by d.exercise_id, d.day desc, coalesce(d.started_at, d.logged_at) desc
  )
  select c.exercise_id, c.set_number, c.weight, c.unit, c.reps,
         prev.session_id, p.weight, p.unit, p.reps
  from public.training_done_sets c
  join this on this.id = c.session_id
  left join prev on prev.exercise_id = c.exercise_id
  left join public.training_done_sets p
    on p.session_id = prev.session_id and p.exercise_id = c.exercise_id and p.set_number = c.set_number
  order by c.exercise_id, c.set_number
$$;

-- One exercise over a range, one row per workout (GYM-61.1), including the workout in progress. The app adds the rows
-- up: best set, sessions, change, and one bar per workout. Weights in p_unit. one_rep_max is Epley
-- (weight times (1 + reps / 30)), the same as the app's stand-in until GYM-61 settles the formula.
create or replace function public.stats_exercise(p_exercise_id text, p_days integer, p_unit text, p_today date default current_date)
returns table (session_id uuid, day date, status text, top_weight numeric, top_reps numeric, sets numeric,
               reps numeric, moved numeric, one_rep_max numeric)
language sql stable
security invoker
set search_path = ''
as $$
  select d.session_id, d.day, min(d.status),
         (array_agg(public.training_convert(d.weight, d.unit, p_unit) order by d.weight_kg desc, d.reps desc))[1],
         (array_agg(d.reps order by d.weight_kg desc, d.reps desc))[1],
         sum(case when d.half then 0.5 else 1 end),
         sum(d.reps),
         sum(public.training_convert(d.weight, d.unit, p_unit) * d.reps),
         max(public.training_convert(d.weight, d.unit, p_unit) * (1 + d.reps / 30.0))
  from public.training_done_sets d
  where d.user_id = (select auth.uid())
    and d.exercise_id = p_exercise_id
    and d.day <= p_today
    and (p_days is null or d.day > p_today - p_days)
  group by d.session_id, d.day
  order by d.day, d.session_id
$$;

-- Total workout over a range, one row per workout (GYM-65.2), including the workout in progress: weight moved,
-- sets (a half set counts 0.5), reps, minutes training (finished workouts with a start time) and the heaviest set.
create or replace function public.stats_total(p_days integer, p_unit text, p_today date default current_date)
returns table (session_id uuid, day date, status text, name text, groups text[], minutes numeric, sets numeric,
               reps numeric, moved numeric, best_lift numeric)
language sql stable
security invoker
set search_path = ''
as $$
  select s.id, s.day, s.status, s.name, s.groups,
         case when s.finished_at is not null and s.started_at is not null
              then round(extract(epoch from (s.finished_at - s.started_at)) / 60.0, 1) end,
         sum(case when d.half then 0.5 else 1 end),
         sum(d.reps),
         sum(public.training_convert(d.weight, d.unit, p_unit) * d.reps),
         max(public.training_convert(d.weight, d.unit, p_unit))
  from public.workout_sessions s
  join public.training_done_sets d on d.session_id = s.id
  where s.user_id = (select auth.uid())
    and s.day <= p_today
    and (p_days is null or s.day > p_today - p_days)
  group by s.id
  order by s.day, s.id
$$;

-- The per-exercise bars of the total workout view (GYM-65.2): weight moved, reps and sets per exercise in the range.
create or replace function public.stats_total_exercises(p_days integer, p_unit text, p_today date default current_date)
returns table (exercise_id text, sessions bigint, sets numeric, reps numeric, moved numeric, top_weight numeric)
language sql stable
security invoker
set search_path = ''
as $$
  select d.exercise_id, count(distinct d.session_id),
         sum(case when d.half then 0.5 else 1 end),
         sum(d.reps),
         sum(public.training_convert(d.weight, d.unit, p_unit) * d.reps),
         max(public.training_convert(d.weight, d.unit, p_unit))
  from public.training_done_sets d
  where d.user_id = (select auth.uid())
    and d.day <= p_today
    and (p_days is null or d.day > p_today - p_days)
  group by d.exercise_id
  order by d.exercise_id
$$;

-- One exercise by week, month, quarter or year (GYM-33.1): top weight, sessions, weight moved, and the change in top
-- weight from the period before (null for the first). Periods start on Monday for weeks.
create or replace function public.stats_exercise_periods(p_exercise_id text, p_period text, p_unit text)
returns table (period_start date, top_weight numeric, sessions bigint, sets numeric, moved numeric, change numeric)
language sql stable
security invoker
set search_path = ''
as $$
  with periods as (
    select date_trunc(p_period, d.day::timestamp)::date as period_start,
           max(public.training_convert(d.weight, d.unit, p_unit)) as top_weight,
           count(distinct d.session_id) as sessions,
           sum(case when d.half then 0.5 else 1 end) as sets,
           sum(public.training_convert(d.weight, d.unit, p_unit) * d.reps) as moved
    from public.training_done_sets d
    where d.user_id = (select auth.uid())
      and d.exercise_id = p_exercise_id
      and p_period in ('week', 'month', 'quarter', 'year')
    group by 1
  )
  select p.period_start, p.top_weight, p.sessions, p.sets, p.moved,
         p.top_weight - lag(p.top_weight) over (order by p.period_start)
  from periods p
  order by p.period_start
$$;

-- Weight moved for each of the eleven slider ranges of the app (GYM-65: 1d, 7d, 30d, 90d, 180d, 275d, 1y, 2y, 3y,
-- 4y, 5y) and all time (GYM-33.5). The leaderboard's weight score must use the same sums so the numbers match;
-- how the score is made from them is still open (see docs/changes/GYM-83-training-schema.md).
create or replace function public.weight_moved_by_range(p_unit text, p_today date default current_date)
returns table (range_key text, days integer, workouts bigint, sets numeric, moved numeric)
language sql stable
security invoker
set search_path = ''
as $$
  with ranges(range_key, days, ord) as (
    values ('1d', 1, 1), ('7d', 7, 2), ('30d', 30, 3), ('90d', 90, 4), ('180d', 180, 5), ('275d', 275, 6),
           ('1y', 365, 7), ('2y', 730, 8), ('3y', 1095, 9), ('4y', 1460, 10), ('5y', 1825, 11), ('all', null, 12)
  )
  select r.range_key, r.days,
         count(distinct d.session_id),
         coalesce(sum(case when d.half then 0.5 else 1 end), 0),
         coalesce(sum(public.training_convert(d.weight, d.unit, p_unit) * d.reps), 0)
  from ranges r
  left join public.training_done_sets d
    on d.user_id = (select auth.uid())
   and d.day <= p_today
   and (r.days is null or d.day > p_today - r.days)
  group by r.range_key, r.days, r.ord
  order by r.ord
$$;

-- Personal records a checked set beats (GYM-203, GYM-10.1). Three kinds: heaviest weight for the exercise at any
-- reps, heaviest weight for that number of reps, most total weight in one set (weight times reps). Two levels here:
-- best ever and best in the 90 days before the set. Compared with the caller's own earlier checked sets of the same
-- exercise (held lifts included: own records still celebrate). A tie is not a record, a bodyweight set (weight 0)
-- never is, and a first ever set of an exercise is not one either (nothing to beat). Biggest first: best ever, then
-- 90 days. The world level comes from the leaderboard (stream 4 and 6), using approved lifts only.
create or replace function public.set_records(p_set_id uuid)
returns table (kind text, scope text, value numeric, previous_best numeric, unit text)
language sql stable
security invoker
set search_path = ''
as $$
  with this as (
    select d.* from public.training_done_sets d
    where d.id = p_set_id and d.user_id = (select auth.uid()) and d.weight > 0
  ),
  earlier as (
    select d.weight_kg, d.reps, d.logged_at, this.logged_at as at
    from public.training_done_sets d, this
    where d.user_id = this.user_id
      and d.exercise_id = this.exercise_id
      and d.id <> this.id
      and d.logged_at < this.logged_at
  ),
  scopes(scope, ord, since) as (
    select 'best_ever', 1, '-infinity'::timestamptz from this
    union all
    select '90_days', 2, this.logged_at - interval '90 days' from this
  ),
  bests as (
    select sc.scope, sc.ord,
           (select max(e.weight_kg) from earlier e where e.logged_at >= sc.since) as heaviest,
           (select max(e.weight_kg) from earlier e, this where e.logged_at >= sc.since and e.reps = this.reps) as heaviest_for_reps,
           (select max(e.weight_kg * e.reps) from earlier e where e.logged_at >= sc.since) as most_volume
    from scopes sc
  ),
  candidates as (
    select b.scope, b.ord, k.kind, k.kord, k.value_kg, k.prev_kg
    from bests b, this,
    lateral (values
      ('heaviest', 1, this.weight_kg, b.heaviest),
      ('heaviest_for_reps', 2, this.weight_kg, b.heaviest_for_reps),
      ('most_volume', 3, this.weight_kg * this.reps, b.most_volume)
    ) as k(kind, kord, value_kg, prev_kg)
  )
  select c.kind, c.scope,
         public.training_convert(c.value_kg, 'kg', this.unit),
         public.training_convert(c.prev_kg, 'kg', this.unit),
         this.unit
  from candidates c, this
  where c.prev_kg is not null and c.value_kg > c.prev_kg
  order by c.ord, c.kord
$$;

revoke all on function public.training_convert(numeric, text, text) from public;
revoke all on function public.get_last_session(text, uuid) from public;
revoke all on function public.compare_with_last(uuid) from public;
revoke all on function public.stats_exercise(text, integer, text, date) from public;
revoke all on function public.stats_total(integer, text, date) from public;
revoke all on function public.stats_total_exercises(integer, text, date) from public;
revoke all on function public.stats_exercise_periods(text, text, text) from public;
revoke all on function public.weight_moved_by_range(text, date) from public;
revoke all on function public.set_records(uuid) from public;

grant execute on function public.training_convert(numeric, text, text) to authenticated, service_role;
grant execute on function public.get_last_session(text, uuid) to authenticated, service_role;
grant execute on function public.compare_with_last(uuid) to authenticated, service_role;
grant execute on function public.stats_exercise(text, integer, text, date) to authenticated, service_role;
grant execute on function public.stats_total(integer, text, date) to authenticated, service_role;
grant execute on function public.stats_total_exercises(integer, text, date) to authenticated, service_role;
grant execute on function public.stats_exercise_periods(text, text, text) to authenticated, service_role;
grant execute on function public.weight_moved_by_range(text, date) to authenticated, service_role;
grant execute on function public.set_records(uuid) to authenticated, service_role;

revoke all on public.training_done_sets from anon, authenticated;
grant select on public.training_done_sets to authenticated, service_role;
