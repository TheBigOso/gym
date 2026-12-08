-- Server wave 1, after the dev push: body weight over time (GYM-11 height and weight tracking, GYM-21 weight classes,
-- GYM-151 lift checks). The ranks job and the AI coach (services/crates/worker jobs/mod.rs, clients coach.rs) read the
-- latest row per person and the change over 7 days. Weight is kept as typed with its unit, like set_logs (GYM-202).
-- profiles.body_weight_lb (1010) stays as it is; the app can keep it in step with the newest row.
--
-- Row rules in plain words:
-- * A person reads, adds, changes and removes only their own rows.
-- * A friend reads a person's rows only while that person has the Body weight sharing switch on (off by default),
--   they are accepted friends and nobody blocked anybody (public.friend_can_see(owner, 'body_weight'), 4010).
--   Strangers, pending or declined requests and anyone signed out read nothing.
-- * Friends never change anything. The server (service_role) bypasses these rules for its jobs.

create table public.body_weight_logs (
  -- Made on the phone, so a weigh-in saved offline and sent again is kept once.
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- As typed, one decimal, in its own unit.
  weight numeric(5, 1) not null,
  unit text not null check (unit in ('lb', 'kg')),
  -- When the person weighed in (the phone's clock).
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (weight > 0 and ((unit = 'lb' and weight <= 1500) or (unit = 'kg' and weight <= 680)))
);

comment on table public.body_weight_logs is
  'Body weight over time, as typed with its unit. Own rows; friends read only with the Body weight sharing switch on.';

create index body_weight_logs_user_logged on public.body_weight_logs (user_id, logged_at desc);

alter table public.body_weight_logs enable row level security;

create policy "Own body weight: read" on public.body_weight_logs for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Friends: read shared body weight" on public.body_weight_logs for select to authenticated
  using (user_id <> (select auth.uid()) and public.friend_can_see(user_id, 'body_weight'));
create policy "Own body weight: add" on public.body_weight_logs for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Own body weight: change" on public.body_weight_logs for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own body weight: delete" on public.body_weight_logs for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.body_weight_logs from public, anon, authenticated;
grant select, delete on public.body_weight_logs to authenticated;
grant insert (id, weight, unit, logged_at) on public.body_weight_logs to authenticated;
grant update (weight, unit, logged_at) on public.body_weight_logs to authenticated;
grant all on public.body_weight_logs to service_role;

-- Delete account (GYM-208) removes these rows with the rest of the account.
insert into private.account_data (table_name, user_column, delete_order, storage_bucket, storage_path_column, stream)
values ('public.body_weight_logs', 'user_id', 945, null, null, 'accounts')
on conflict (table_name, user_column) do nothing;
