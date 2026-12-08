-- Accounts stream, part 7: workout settings (GYM-38.3, GYM-180, GYM-183, GYM-195, GYM-202).

-- The numbers each set style writes into the standard sets and reps (Ryan, 2026-12-05, GYM-180).
-- The length of the list is the number of sets.
create or replace function public.style_reps(style text) returns smallint[]
language sql immutable set search_path = '' as $$
  select case style
    when 'straight' then '{10,10,10,10}'::smallint[]
    when 'pyramid' then '{10,8,6,4,2}'::smallint[]
    when 'reverse_pyramid' then '{2,4,6,8,10}'::smallint[]
    when 'five_by_five' then '{5,5,5,5,5}'::smallint[]
    when 'drop' then '{10,10,10}'::smallint[]
    when 'super' then '{10,10,10}'::smallint[]
  end
$$;
revoke execute on function public.style_reps(text) from public, anon;
grant execute on function public.style_reps(text) to authenticated, service_role;

-- One row per person: the one goal, the one set style, the standard sets and reps and the weight unit.
-- Starts as Muscle size, Straight sets, 4 sets of 10, pounds (GYM-195, GYM-180). No weekly focus (GYM-195).
-- Row level security in plain words: a person reads, adds and changes only their own row. Nobody else reads it.
create table public.workout_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  goal text not null default 'muscle_size'
    check (goal in ('strength', 'endurance', 'hiit', 'one_rep_max', 'muscle_size')),
  style text not null default 'straight'
    check (style in ('straight', 'pyramid', 'reverse_pyramid', 'five_by_five', 'drop', 'super')),
  -- Max 10 sets (Ryan, 2026-12-08); standard reps typeable, 1 to 100 whole numbers (Ryan, 2026-12-08).
  standard_sets smallint not null default 4 check (standard_sets between 1 and 10),
  standard_reps smallint not null default 10 check (standard_reps between 1 and 100),
  -- The weight unit shown everywhere. Weights are stored as typed with their own unit (GYM-202).
  units text not null default 'lb' check (units in ('lb', 'kg')),
  -- When the goal or style was last saved (GYM-195).
  set_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger workout_settings_updated_at before update on public.workout_settings
  for each row execute function private.set_updated_at();

alter table public.workout_settings enable row level security;
revoke all on public.workout_settings from public, anon, authenticated;
grant select on public.workout_settings to authenticated;
grant insert (user_id, goal, style, standard_sets, standard_reps, units) on public.workout_settings to authenticated;
grant update (goal, style, standard_sets, standard_reps, units, set_at) on public.workout_settings to authenticated;
grant select, insert, update, delete on public.workout_settings to service_role;

create policy "read own workout settings" on public.workout_settings for select to authenticated
  using (user_id = auth.uid());
create policy "add own workout settings" on public.workout_settings for insert to authenticated
  with check (user_id = auth.uid());
create policy "change own workout settings" on public.workout_settings for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

insert into private.account_data (table_name, user_column, delete_order, storage_bucket, storage_path_column, stream) values
  ('public.workout_settings', 'user_id', 930, null, null, 'accounts')
on conflict (table_name, user_column) do nothing;

-- The Save call of Workout settings (GYM-38.3): saves goal and style. When the style changes, its numbers fill the
-- standard sets and reps (GYM-183); saving the same style again leaves a standard changed by hand alone.
-- A pyramid's standard reps is its first set's reps; style_reps gives the reps of every set.
create or replace function public.save_workout_settings(new_goal text, new_style text)
returns public.workout_settings
language plpgsql security invoker set search_path = '' as $$
declare
  caller uuid := auth.uid();
  reps smallint[] := public.style_reps(new_style);
  result public.workout_settings;
begin
  if caller is null then
    raise exception 'Sign in first.' using hint = 'not_signed_in';
  end if;
  if reps is null then
    raise exception 'Unknown style: %', new_style using hint = 'bad_style';
  end if;
  insert into public.workout_settings as w (user_id, goal, style, standard_sets, standard_reps)
  values (caller, new_goal, new_style, cardinality(reps), reps[1])
  on conflict (user_id) do update set
    goal = excluded.goal,
    style = excluded.style,
    standard_sets = case when w.style is distinct from excluded.style then excluded.standard_sets else w.standard_sets end,
    standard_reps = case when w.style is distinct from excluded.style then excluded.standard_reps else w.standard_reps end,
    set_at = now()
  returning * into result;
  return result;
end $$;
revoke execute on function public.save_workout_settings(text, text) from public, anon;
grant execute on function public.save_workout_settings(text, text) to authenticated;
