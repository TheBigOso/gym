-- Leaderboard (GYM-21.3, GYM-21.4, GYM-46.1, GYM-68.1, GYM-71.1, GYM-148, GYM-149, GYM-150, GYM-191).
-- Replaces leaderboard/data.ts (standInLifters, liftsFor, rank) and leaderboard/store.ts saved parts, and
-- profile/store.ts world switches and leaderboardSort.
-- leaderboard_rows is filled only by the ranks job (service). The app reads ranks only through the
-- leaderboard() function, which applies every privacy switch at read time, so turning a switch off hides
-- the row at once, before the job runs again.

-- The person's leaderboard choices. The four switches are all off by default (GYM-46, GYM-148).
create or replace function public.social_valid_classes(classes integer[]) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(bool_and(c between 100 and 500 and c % 10 = 0), true) from unnest(classes) c
$$;

create table public.leaderboard_prefs (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  -- "Show me to the whole world": everyone on World sees your name, tag and how much you lifted.
  world boolean not null default false,
  -- "Show me in weight class rankings": off means you never appear inside a class.
  weight_class boolean not null default false,
  -- "Show my lift divided by body weight": off means others get a dash, never the number.
  ratio boolean not null default false,
  -- Off means you never appear inside an age group.
  age_group boolean not null default false,
  ticked_classes integer[] not null default '{}' check (public.social_valid_classes(ticked_classes)),
  starred_classes integer[] not null default '{}' check (public.social_valid_classes(starred_classes)),
  opening_sort text not null default 'moved' check (opening_sort in ('moved', 'ratio')),
  updated_at timestamptz not null default now()
);
create trigger leaderboard_prefs_touch before update on public.leaderboard_prefs
  for each row execute function public.social_touch_updated_at();

-- Row rules in plain words: own row only. Nobody reads another person's switches; leaderboard() checks them.
alter table public.leaderboard_prefs enable row level security;
create policy leaderboard_prefs_own on public.leaderboard_prefs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.leaderboard_prefs from anon, authenticated;
grant select, insert, update, delete on public.leaderboard_prefs to authenticated;

-- One row per person, exercise ('all' for all exercises added together) and time range. Weights in lb.
-- The job counts only sets that may count for others (GYM-151) and leaves held lifts out (counting them
-- in held_count, which only the owner ever gets back).
create table public.leaderboard_rows (
  user_id uuid not null references auth.users (id) on delete cascade,
  exercise_id text not null,
  range_key text not null check (range_key in ('1d', '7d', '30d', '90d', '180d', '275d', '1y', '2y', '3y', '4y', '5y')),
  best_weight numeric(6, 1) not null default 0,
  best_reps integer not null default 0,
  moved numeric(14, 1) not null default 0,
  body_weight_lb numeric(5, 1),
  weight_class integer check (weight_class between 100 and 500 and weight_class % 10 = 0),
  birth_year integer check (birth_year between 1900 and 2100),
  held_count integer not null default 0,
  refreshed_at timestamptz not null default now(),
  primary key (exercise_id, range_key, user_id)
);

-- Row rules in plain words: nobody reads or writes this table from the app, not even their own rows.
-- Only the ranks job writes it, and people read ranks through leaderboard().
alter table public.leaderboard_rows enable row level security;
revoke all on public.leaderboard_rows from anon, authenticated;

create or replace function public.social_age_group(birth_year integer) returns text
language sql stable set search_path = '' as $$
  select case
    when birth_year is null then null
    when extract(year from current_date)::int - birth_year < 20 then 'u20'
    when extract(year from current_date)::int - birth_year >= 100 then '100'
    else ((extract(year from current_date)::int - birth_year) / 10 * 10)::text || 's'
  end
$$;

-- The ranking call (GYM-68.1). A Free caller, or nobody signed in, gets no rows at all (GYM-150).
-- Your own row is always there for you. Others appear only when:
--   friends board: accepted friends, no block, and their "leaderboards" sharing switch is on;
--   world board: their world switch is on and no block;
--   weight classes picked: their weight class switch is on and their class is picked;
--   age group picked (world only): their age group switch is on and their age is in the group.
-- A hidden ratio comes back as null with ratio_hidden true. Body weight, class and birth year never leave.
-- Held lifts are counted only on your own row (GYM-149). On All exercises the sort is always weight moved.
create or replace function public.leaderboard(scope text, exercise text default 'all', range_name text default '90d',
                                              classes integer[] default '{}', age_group_key text default 'all',
                                              sort text default 'moved', direction text default 'desc')
returns table (rank bigint, user_id uuid, is_me boolean, best_weight numeric, best_reps integer, moved numeric,
               ratio numeric, ratio_hidden boolean, held_count integer)
language sql stable security definer set search_path = '' as $$
  with me as (
    select auth.uid() as id,
           case when leaderboard.exercise = 'all' then 'moved' else leaderboard.sort end as eff_sort,
           case when leaderboard.direction = 'asc' then -1 else 1 end as sign
    where public.social_is_pro(auth.uid())
      and leaderboard.scope in ('friends', 'world')
  ), pool as (
    select r.*, (r.user_id = me.id) as mine,
           coalesce(p.world, false) as p_world, coalesce(p.weight_class, false) as p_class,
           coalesce(p.ratio, false) as p_ratio, coalesce(p.age_group, false) as p_age
    from public.leaderboard_rows r
    cross join me
    left join public.leaderboard_prefs p on p.user_id = r.user_id
    where r.exercise_id = leaderboard.exercise and r.range_key = leaderboard.range_name and r.moved > 0
  ), allowed as (
    select pool.* from pool cross join me
    where pool.mine or (
      not public.social_blocked_between(me.id, pool.user_id)
      and case when leaderboard.scope = 'friends'
               then public.social_are_friends(me.id, pool.user_id) and public.social_setting(pool.user_id, 'leaderboards')
               else pool.p_world end
      and (coalesce(cardinality(leaderboard.classes), 0) = 0
           or (pool.p_class and pool.weight_class = any (leaderboard.classes)))
      and (leaderboard.scope = 'friends' or leaderboard.age_group_key = 'all'
           or (pool.p_age and public.social_age_group(pool.birth_year) = leaderboard.age_group_key)))
  ), shaped as (
    select a.user_id, a.mine, a.best_weight, a.best_reps, a.moved,
           case when leaderboard.exercise = 'all' then null
                when a.mine or a.p_ratio then round(a.best_weight / nullif(a.body_weight_lb, 0), 2) end as ratio,
           (leaderboard.exercise <> 'all' and not a.mine and not a.p_ratio) as ratio_hidden,
           case when a.mine then a.held_count else 0 end as held
    from allowed a
  )
  select row_number() over (order by
           case when me.eff_sort = 'ratio' then (s.ratio is null)::int else 0 end,
           case when me.eff_sort = 'ratio' then s.ratio * me.sign end desc nulls last,
           case when me.eff_sort = 'moved' then s.moved * me.sign end desc,
           s.moved desc, s.user_id),
         s.user_id, s.mine, s.best_weight, s.best_reps, s.moved, s.ratio, s.ratio_hidden, s.held
  from shaped s cross join me
  order by 1
$$;
revoke execute on function public.leaderboard(text, text, text, integer[], text, text, text) from public, anon;
grant execute on function public.leaderboard(text, text, text, integer[], text, text, text) to authenticated;

-- ---- No-cheating checks (GYM-21.3, GYM-149) ----

-- Why a logged set should be held from every leaderboard, as a list of reasons (empty means it counts).
-- Starting limits, for Ryan to confirm:
--   over_previous_best: more than 20 lb over the person's previous best on the exercise (exactly 20 is fine);
--   weight_out_of_range: over 1,500 lb, or over 5 times body weight;
--   reps_out_of_range: over 100 reps, or 20 or more reps at 2 or more times body weight;
--   too_fast: checked less than 1 second per rep (and under 5 seconds) after the previous set;
--   body_weight_jump: body weight changed more than 10 lb in 7 days.
-- The ranks job calls this when it stamps sets and writes a lift_reviews row for each held set.
create or replace function public.lift_hold_reasons(weight_lb numeric, reps numeric, previous_best_lb numeric,
                                                    body_weight_lb numeric, seconds_since_previous_set numeric,
                                                    body_weight_change_7d_lb numeric)
returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(reason order by n), '{}') from (values
    (1, 'over_previous_best', previous_best_lb is not null and weight_lb > previous_best_lb + 20),
    (2, 'weight_out_of_range', weight_lb > 1500 or (body_weight_lb > 0 and weight_lb > body_weight_lb * 5)),
    (3, 'reps_out_of_range', reps > 100 or (reps >= 20 and body_weight_lb > 0 and weight_lb >= body_weight_lb * 2)),
    (4, 'too_fast', seconds_since_previous_set is not null and seconds_since_previous_set < greatest(5, reps)),
    (5, 'body_weight_jump', abs(coalesce(body_weight_change_7d_lb, 0)) > 10)
  ) as checks (n, reason, hit)
  where hit
$$;
grant execute on function public.lift_hold_reasons(numeric, numeric, numeric, numeric, numeric, numeric) to authenticated, service_role;

-- The review queue for held lifts. The set itself is in the training stream's set_logs (set_log_id).
-- No video field: video proof is not in the first build (GYM-149).
create table public.lift_reviews (
  id uuid primary key default gen_random_uuid(),
  set_log_id uuid not null unique,
  user_id uuid not null references auth.users (id) on delete cascade,
  exercise_id text not null,
  reasons text[] not null check (cardinality(reasons) > 0),
  status text not null default 'held' check (status in ('held', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id) on delete set null
);
create index lift_reviews_queue on public.lift_reviews (status, created_at);
create index lift_reviews_user on public.lift_reviews (user_id, status);

-- Row rules in plain words: a person sees only their own held lifts ("Pending review"); nobody else ever
-- sees them. Only the service (the ranks job and the app team's review) writes.
alter table public.lift_reviews enable row level security;
create policy lift_reviews_read_own on public.lift_reviews for select to authenticated using (user_id = auth.uid());
revoke all on public.lift_reviews from anon, authenticated;
grant select on public.lift_reviews to authenticated;

-- Delete account (GYM-208): this file's tables in private.account_data (supabase/SHAPES.md; social uses 400 to 499).
do $$ begin
  perform public.social_register_account_data(t, c, o, b, p) from (values
  ('public.leaderboard_prefs', 'user_id', 430, null, null),
  ('public.leaderboard_rows', 'user_id', 431, null, null),
  ('public.lift_reviews', 'user_id', 432, null, null)
  ) as r (t, c, o, b, p);
end $$;
