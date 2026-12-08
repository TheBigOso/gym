-- Accounts stream, part 3: the plan (Free or Pro), paid periods, billing events and Pro end notices
-- (GYM-42.2, GYM-75.1, GYM-94.2, GYM-117, GYM-151, GYM-200).

-- One row per person: which plan they are on now. The app never writes it; RevenueCat tells the Rust service,
-- which calls service_set_entitlement below (GYM-42.3).
-- Row level security in plain words: a person reads only their own row. Nobody but the service writes it,
-- so nobody can make themselves Pro.
create table public.entitlements (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  billing_period text check (billing_period in ('monthly', 'yearly')),
  store text check (store in ('app_store', 'play_store', 'web')),
  -- Cancelled plans run to the end of the paid period (GYM-117).
  will_renew boolean not null default false,
  renews_at timestamptz,
  -- When Pro ends (set once a plan is cancelled). The worker turns the plan to Free at this time.
  ends_at timestamptz,
  -- A renewal payment failed: Pro is off until it goes through (GYM-117).
  payment_problem boolean not null default false,
  -- Start of the current Pro stretch, null on Free.
  pro_since timestamptz,
  updated_at timestamptz not null default now(),
  check (plan = 'pro' or (billing_period is null and pro_since is null))
);
create trigger entitlements_updated_at before update on public.entitlements
  for each row execute function private.set_updated_at();
alter table public.entitlements enable row level security;
revoke all on public.entitlements from public, anon, authenticated;
grant select on public.entitlements to authenticated;
grant select, insert, update, delete on public.entitlements to service_role;
create policy "read own plan" on public.entitlements for select to authenticated
  using (user_id = auth.uid());

-- Each stretch of paid Pro. The worker stamps logged sets as logged on Pro by comparing the time a set was
-- lifted with these periods (GYM-151). Opened and closed by service_set_entitlement.
-- Row level security in plain words: service only. App users cannot read or write it.
create table public.pro_periods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz,
  billing_period text check (billing_period in ('monthly', 'yearly')),
  store text check (store in ('app_store', 'play_store', 'web')),
  created_at timestamptz not null default now(),
  check (ended_at is null or ended_at >= started_at)
);
-- At most one open period per person.
create unique index pro_periods_one_open on public.pro_periods (user_id) where ended_at is null;
create index pro_periods_user_time on public.pro_periods (user_id, started_at);
alter table public.pro_periods enable row level security;
revoke all on public.pro_periods from public, anon, authenticated;
grant select, insert, update, delete on public.pro_periods to service_role;

-- Every raw RevenueCat event, kept for audit. The id is RevenueCat's event id, so a repeated webhook is a no-op.
-- Row level security in plain words: service only.
create table public.billing_events (
  id text primary key,
  user_id uuid references public.profiles (id) on delete cascade,
  kind text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);
create index billing_events_user on public.billing_events (user_id, received_at);
alter table public.billing_events enable row level security;
revoke all on public.billing_events from public, anon, authenticated;
grant select, insert, update, delete on public.billing_events to service_role;

-- Which "Pro ends" messages were sent, so each goes out once (GYM-200).
-- Row level security in plain words: service only.
create table public.pro_end_notices (
  user_id uuid not null references public.profiles (id) on delete cascade,
  period_ends_at timestamptz not null,
  days_before smallint not null check (days_before in (30, 14, 3)),
  channel text not null check (channel in ('email', 'push')),
  sent_at timestamptz not null default now(),
  primary key (user_id, period_ends_at, days_before, channel)
);
alter table public.pro_end_notices enable row level security;
revoke all on public.pro_end_notices from public, anon, authenticated;
grant select, insert, update, delete on public.pro_end_notices to service_role;

-- The six Pro features (GYM-94). Everything else is Free.
-- Row level security in plain words: every signed-in person reads it; nobody writes it from the app.
create table public.plan_features (
  feature text primary key,
  needs_pro boolean not null default true,
  label text not null
);
insert into public.plan_features (feature, needs_pro, label) values
  ('stats', true, 'Stats'),
  ('leaderboards', true, 'Leaderboards'),
  ('photo_compare', true, 'Progress photo comparison'),
  ('profile_picture', true, 'Uploading a profile picture'),
  ('custom_tag', true, 'Choosing your own number after your name'),
  ('ai_coach', true, 'The AI coach')
on conflict (feature) do nothing;
alter table public.plan_features enable row level security;
revoke all on public.plan_features from public, anon, authenticated;
grant select on public.plan_features to authenticated;
grant select, insert, update, delete on public.plan_features to service_role;
create policy "everyone signed in reads the feature list" on public.plan_features for select to authenticated
  using (true);

insert into private.account_data (table_name, user_column, delete_order, storage_bucket, storage_path_column, stream) values
  ('public.pro_end_notices', 'user_id', 900, null, null, 'accounts'),
  ('public.billing_events', 'user_id', 901, null, null, 'accounts'),
  ('public.pro_periods', 'user_id', 902, null, null, 'accounts'),
  ('public.entitlements', 'user_id', 903, null, null, 'accounts')
on conflict (table_name, user_column) do nothing;

-- Pro now: plan is pro and its end time, if any, has not passed.
create or replace function private.is_pro(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select e.plan = 'pro' and (e.ends_at is null or e.ends_at > now())
    from public.entitlements e where e.user_id = uid
  ), false)
$$;
revoke execute on function private.is_pro(uuid) from public;
grant execute on function private.is_pro(uuid) to authenticated, service_role;

-- May the signed-in person use this feature now? Unknown features are refused.
create or replace function public.has_feature(feature text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select (not f.needs_pro) or private.is_pro(auth.uid())
    from public.plan_features f where f.feature = has_feature.feature
  ), false)
$$;
revoke execute on function public.has_feature(text) from public, anon;
grant execute on function public.has_feature(text) to authenticated, service_role;

-- The one way to change a plan, for the Rust service only (RevenueCat webhook, expiry job, restore).
-- Going to Pro opens a paid period and gives one number choice free of the 30 day limit (OP20a).
-- Going to Free closes the open period. Nothing else is deleted (GYM-94).
create or replace function public.service_set_entitlement(
  target uuid,
  new_plan text,
  new_billing_period text default null,
  new_store text default null,
  new_will_renew boolean default false,
  new_renews_at timestamptz default null,
  new_ends_at timestamptz default null,
  new_payment_problem boolean default false,
  at_time timestamptz default now()
) returns public.entitlements
language plpgsql security definer set search_path = '' as $$
declare
  was text;
  result public.entitlements;
begin
  if new_plan not in ('free', 'pro') then
    raise exception 'Unknown plan: %', new_plan using hint = 'bad_plan';
  end if;
  if not exists (select 1 from public.profiles p where p.id = target) then
    raise exception 'No profile for this account' using hint = 'no_profile';
  end if;
  select e.plan into was from public.entitlements e where e.user_id = target for update;
  insert into public.entitlements as e (user_id, plan, billing_period, store, will_renew, renews_at, ends_at, payment_problem, pro_since)
  values (
    target, new_plan,
    case when new_plan = 'pro' then new_billing_period end,
    new_store, new_will_renew, new_renews_at, new_ends_at, new_payment_problem,
    case when new_plan = 'pro' then at_time end
  )
  on conflict (user_id) do update set
    plan = excluded.plan,
    billing_period = excluded.billing_period,
    store = excluded.store,
    will_renew = excluded.will_renew,
    renews_at = excluded.renews_at,
    ends_at = excluded.ends_at,
    payment_problem = excluded.payment_problem,
    pro_since = case
      when excluded.plan = 'pro' and e.plan = 'pro' then e.pro_since
      when excluded.plan = 'pro' then at_time
    end
  returning * into result;

  if new_plan = 'pro' and coalesce(was, 'free') <> 'pro' then
    insert into public.pro_periods (user_id, started_at, billing_period, store)
    values (target, at_time, new_billing_period, new_store);
    update public.profiles set free_tag_choice = true where id = target;
  elsif new_plan = 'pro' then
    update public.pro_periods set billing_period = new_billing_period, store = new_store
    where user_id = target and ended_at is null;
  elsif new_plan = 'free' and was = 'pro' then
    update public.pro_periods set ended_at = greatest(at_time, started_at)
    where user_id = target and ended_at is null;
    update public.profiles set free_tag_choice = false where id = target;
  end if;
  return result;
end $$;
revoke execute on function public.service_set_entitlement(uuid, text, text, text, boolean, timestamptz, timestamptz, boolean, timestamptz)
  from public, anon, authenticated;
grant execute on function public.service_set_entitlement(uuid, text, text, text, boolean, timestamptz, timestamptz, boolean, timestamptz)
  to service_role;
