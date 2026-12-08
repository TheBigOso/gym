-- Server wave 1 fixes from validation: when a set was lifted, and who posts records.
--
-- set_logs.logged_at (GYM-151): the Pro stamping job and the ranks judge each set by logged_at, so the app may not
-- move it freely. Rules in plain words, for the app (signed-in callers; the server's own roles are not limited):
-- * logged_at is set when a set is checked off, from the phone's clock, and must fall between one day before the
--   workout started (or was made, if it has not started) and 10 minutes after the server's now. A phone that was
--   offline for days still syncs: the time only has to fit the workout, not today.
-- * Once a checked set has a time, the app cannot change it. Unchecking a set lets the next check give a new time
--   (still inside the window); unchecking may clear it.
--
-- activity_posts 'record' (GYM-203): a record card is made only by the server, which checks the lift; a person can
-- no longer post a record for themselves. Workout, streak and shared posts are still the person's own.

create or replace function public.training_guard_logged_at() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  earliest timestamptz;
begin
  if not public.training_is_client() then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.done and old.logged_at is not null and new.done
     and new.logged_at is distinct from old.logged_at then
    raise exception 'A checked set keeps the time it was lifted.' using errcode = '42501', hint = 'logged_at_fixed';
  end if;
  if new.logged_at is not null and (tg_op = 'INSERT' or new.logged_at is distinct from old.logged_at) then
    select coalesce(s.started_at, s.created_at) - interval '1 day' into earliest
      from public.workout_sessions s where s.id = new.session_id;
    if new.logged_at > now() + interval '10 minutes' then
      raise exception 'That set time is in the future.' using errcode = '22007', hint = 'logged_at_future';
    end if;
    if earliest is not null and new.logged_at < earliest then
      raise exception 'That set time is before the workout.' using errcode = '22007', hint = 'logged_at_too_early';
    end if;
  end if;
  return new;
end $$;

revoke all on function public.training_guard_logged_at() from public, anon, authenticated;

-- Runs after set_logs_guard (names fire in order), which fills an empty logged_at on a checked set with now().
create trigger set_logs_logged_at_window before insert or update on public.set_logs
  for each row execute function public.training_guard_logged_at();

drop policy activity_posts_add_own on public.activity_posts;
create policy activity_posts_add_own on public.activity_posts for insert to authenticated
  with check (user_id = auth.uid() and kind <> 'record');
comment on policy activity_posts_add_own on public.activity_posts is
  'A person adds only their own workout, streak and shared posts. Record posts come only from the server.';
