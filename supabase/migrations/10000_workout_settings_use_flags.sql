-- Server wave 2, stream s1: "Use last time" and "Use standard" (GYM-89.5).
-- Two switches on Workout settings that decide what a new exercise's sets start with: the numbers from last time,
-- the standard sets and reps, or both (last time first, the standard when there is no last time). Both start on.
-- Before this they lived on the phone only (docs/changes/server-wave-1.md); now they are in the person's one
-- workout_settings row, so every device sees the same choice.
--
-- Row level security does not change (1060): a person reads, adds and changes only their own row. The sync sends
-- the columns directly (upsert on user_id), so both get insert and update grants; save_workout_choices is the same
-- thing as one call for anything that is not the sync.

alter table public.workout_settings
  add column if not exists use_last_time boolean not null default true,
  add column if not exists use_standard boolean not null default true;

comment on column public.workout_settings.use_last_time is
  'Start a new exercise''s sets from last time''s numbers (GYM-89.5). Starts on.';
comment on column public.workout_settings.use_standard is
  'Start a new exercise''s sets from the standard sets and reps (GYM-89.5). Starts on.';

grant insert (use_last_time, use_standard) on public.workout_settings to authenticated;
grant update (use_last_time, use_standard) on public.workout_settings to authenticated;

-- Saves one or both switches. A null leaves that switch as it is. Makes the row when it is missing (the person
-- has a profile but no settings row yet), with every other setting at its default.
create or replace function public.save_workout_choices(new_use_last_time boolean default null,
                                                      new_use_standard boolean default null)
returns public.workout_settings
language plpgsql security invoker set search_path = '' as $$
declare
  caller uuid := auth.uid();
  result public.workout_settings;
begin
  if caller is null then
    raise exception 'Sign in first.' using hint = 'not_signed_in';
  end if;
  insert into public.workout_settings as w (user_id, use_last_time, use_standard)
  values (caller, coalesce(new_use_last_time, true), coalesce(new_use_standard, true))
  on conflict (user_id) do update set
    use_last_time = coalesce(new_use_last_time, w.use_last_time),
    use_standard = coalesce(new_use_standard, w.use_standard)
  returning * into result;
  return result;
end $$;
revoke execute on function public.save_workout_choices(boolean, boolean) from public, anon;
grant execute on function public.save_workout_choices(boolean, boolean) to authenticated;
