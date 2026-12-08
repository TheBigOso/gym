-- AI coach conversation and daily usage (GYM-19.1, GYM-78, GYM-178, server plan part 7).
-- Replaces coach/store.ts messages and limitReached, and coach/stand-in.ts. The service (never the app)
-- calls the Claude API, writes both sides of the conversation and counts every message against the daily
-- cap: 30 messages a day on Pro, none on Free. The draft in the message box stays on the phone.

create table public.coach_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'coach')),
  body text not null check (length(body) between 1 and 8000),
  -- The proposed next workout on the card (GYM-178), when the coach made one.
  suggested_plan jsonb check (suggested_plan is null or jsonb_typeof(suggested_plan) = 'object'),
  created_at timestamptz not null default now()
);
create index coach_messages_user on public.coach_messages (user_id, created_at);

-- Row rules in plain words: a person reads and deletes only their own conversation. Only the service writes it.
alter table public.coach_messages enable row level security;
create policy coach_messages_read_own on public.coach_messages for select to authenticated using (user_id = auth.uid());
create policy coach_messages_delete_own on public.coach_messages for delete to authenticated using (user_id = auth.uid());
revoke all on public.coach_messages from anon, authenticated;
grant select, delete on public.coach_messages to authenticated;

-- One row per person per day (the day in the person's time zone, worked out by the service).
create table public.coach_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  messages integer not null default 0 check (messages >= 0),
  tokens_in bigint not null default 0,
  tokens_out bigint not null default 0,
  cost_cents numeric(10, 4) not null default 0,
  primary key (user_id, day)
);

-- Row rules in plain words: a person reads only their own usage; developers read everyone's (cost in the
-- Developer panel). Only the service writes, through coach_take_message and coach_record_usage.
alter table public.coach_usage enable row level security;
create policy coach_usage_read on public.coach_usage for select to authenticated
  using (user_id = auth.uid() or public.social_i_am_developer());
revoke all on public.coach_usage from anon, authenticated;
grant select on public.coach_usage to authenticated;

-- The daily cap: 30 on Pro, 0 on Free.
create or replace function public.coach_daily_cap(uid uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select case when public.social_is_pro(uid) then 30 else 0 end
$$;

-- The service calls this before each coach call. It counts the message and returns how many are left
-- today, or raises pro_only or daily_limit. Safe when two messages arrive at once.
create or replace function public.coach_take_message(uid uuid, on_day date) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  cap integer := public.coach_daily_cap(uid);
  used integer;
begin
  if cap <= 0 then
    raise exception 'pro_only';
  end if;
  insert into public.coach_usage as u (user_id, day, messages) values (uid, on_day, 1)
  on conflict (user_id, day) do update set messages = u.messages + 1 where u.messages < cap
  returning u.messages into used;
  if used is null then
    raise exception 'daily_limit';
  end if;
  return cap - used;
end $$;

-- After the reply: the real token counts and cost of that message.
create or replace function public.coach_record_usage(uid uuid, on_day date, used_in bigint, used_out bigint, cents numeric)
returns void language sql security definer set search_path = '' as $$
  insert into public.coach_usage as u (user_id, day, tokens_in, tokens_out, cost_cents)
  values (uid, on_day, used_in, used_out, cents)
  on conflict (user_id, day) do update
    set tokens_in = u.tokens_in + excluded.tokens_in,
        tokens_out = u.tokens_out + excluded.tokens_out,
        cost_cents = u.cost_cents + excluded.cost_cents
$$;

revoke execute on function public.coach_daily_cap(uuid), public.coach_take_message(uuid, date),
  public.coach_record_usage(uuid, date, bigint, bigint, numeric) from public, anon, authenticated;
grant execute on function public.coach_daily_cap(uuid), public.coach_take_message(uuid, date),
  public.coach_record_usage(uuid, date, bigint, bigint, numeric) to service_role;

-- What the app shows: messages left today for the signed-in person.
create or replace function public.coach_messages_left(on_day date) returns integer
language sql stable security definer set search_path = '' as $$
  select greatest(public.coach_daily_cap(auth.uid())
                  - coalesce((select u.messages from public.coach_usage u where u.user_id = auth.uid() and u.day = on_day), 0), 0)
$$;
revoke execute on function public.coach_messages_left(date) from public, anon;
grant execute on function public.coach_messages_left(date) to authenticated;

-- Delete account (GYM-208): this file's tables in private.account_data (supabase/SHAPES.md; social uses 400 to 499).
do $$ begin
  perform public.social_register_account_data(t, c, o, b, p) from (values
  ('public.coach_messages', 'user_id', 440, null, null),
  ('public.coach_usage', 'user_id', 441, null, null)
  ) as r (t, c, o, b, p);
end $$;
