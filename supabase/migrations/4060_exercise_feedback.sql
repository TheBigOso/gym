-- The suggestion box on every exercise (GYM-16.1, GYM-16.4). Private between the person and the app team.
-- Replaces profile/store.ts suggestions. One person can send each category once per exercise per day (UTC).

create table public.exercise_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  exercise_id text not null check (length(exercise_id) between 1 and 200),
  category text not null check (category in ('wrong_name', 'wrong_movement', 'wrong_muscles', 'animation_glitch', 'other')),
  details text not null check (length(btrim(details)) between 1 and 1000),
  -- "Mark the moment": the animation time in seconds, if marked.
  moment_seconds numeric(7, 2) check (moment_seconds >= 0),
  status text not null default 'new' check (status in ('new', 'fixed', 'dismissed')),
  reply text check (length(reply) <= 2000),
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  created_day date not null default ((now() at time zone 'utc')::date),
  unique (user_id, exercise_id, category, created_day)
);
create index exercise_feedback_queue on public.exercise_feedback (status, created_at);

-- Row rules in plain words: a person sends suggestions only as themselves and reads only their own
-- (My suggestions). Nobody else reads them. Status and reply are set only by the app team through the
-- service; the person cannot change or delete a suggestion once sent.
alter table public.exercise_feedback enable row level security;
create policy exercise_feedback_send on public.exercise_feedback for insert to authenticated with check (user_id = auth.uid());
create policy exercise_feedback_read_own on public.exercise_feedback for select to authenticated using (user_id = auth.uid());
revoke all on public.exercise_feedback from anon, authenticated;
grant select on public.exercise_feedback to authenticated;
grant insert (id, exercise_id, category, details, moment_seconds) on public.exercise_feedback to authenticated;

-- A new suggestion notifies the app team; a reply or a status change notifies the person.
create or replace function public.exercise_feedback_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  team uuid;
begin
  if tg_op = 'INSERT' then
    for team in select public.social_app_team_ids() loop
      perform public.social_notify(team, 'feedback_new', new.id, new.user_id, new.exercise_id);
    end loop;
  else
    if new.reply is distinct from old.reply and new.reply is not null then
      delete from public.notifications n where n.kind = 'feedback_reply' and n.source_id = new.id and n.user_id = new.user_id;
      perform public.social_notify(new.user_id, 'feedback_reply', new.id, null, new.exercise_id);
    end if;
    if new.status is distinct from old.status and new.status <> 'new' then
      delete from public.notifications n where n.kind = 'feedback_status' and n.source_id = new.id and n.user_id = new.user_id;
      perform public.social_notify(new.user_id, 'feedback_status', new.id, null, new.exercise_id);
    end if;
  end if;
  return null;
end $$;
create trigger exercise_feedback_notify after insert or update on public.exercise_feedback
  for each row execute function public.exercise_feedback_notify();

create or replace function public.exercise_feedback_reply_time() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.reply is distinct from old.reply then
    new.replied_at := now();
  end if;
  return new;
end $$;
create trigger exercise_feedback_reply_time before update on public.exercise_feedback
  for each row execute function public.exercise_feedback_reply_time();

-- Delete account (GYM-208): this file's tables in private.account_data (supabase/SHAPES.md; social uses 400 to 499).
do $$ begin
  perform public.social_register_account_data(t, c, o, b, p) from (values
  ('public.exercise_feedback', 'user_id', 420, null, null)
  ) as r (t, c, o, b, p);
end $$;
