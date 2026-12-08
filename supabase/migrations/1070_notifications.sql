-- Accounts stream, part 8: notification settings and phone push tokens (GYM-66, GYM-136, GYM-200).

-- One row per person: which notices they get. Every switch starts on (Ryan, 2026-12-07).
-- push_enabled is the master switch for phone notifications; email about the plan still goes out (GYM-200).
-- Row level security in plain words: a person reads, adds and changes only their own row. Nobody else reads it.
create table public.notification_prefs (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  push_enabled boolean not null default true,
  friend_request boolean not null default true,
  request_accepted boolean not null default true,
  friend_record boolean not null default true,
  comment_replies boolean not null default true,
  pro_ending boolean not null default true,
  updated_at timestamptz not null default now()
);
create trigger notification_prefs_updated_at before update on public.notification_prefs
  for each row execute function private.set_updated_at();
alter table public.notification_prefs enable row level security;
revoke all on public.notification_prefs from public, anon, authenticated;
grant select on public.notification_prefs to authenticated;
grant insert (user_id, push_enabled, friend_request, request_accepted, friend_record, comment_replies, pro_ending)
  on public.notification_prefs to authenticated;
grant update (push_enabled, friend_request, request_accepted, friend_record, comment_replies, pro_ending)
  on public.notification_prefs to authenticated;
grant select, insert, update, delete on public.notification_prefs to service_role;
create policy "read own notification settings" on public.notification_prefs for select to authenticated
  using (user_id = auth.uid());
create policy "add own notification settings" on public.notification_prefs for insert to authenticated
  with check (user_id = auth.uid());
create policy "change own notification settings" on public.notification_prefs for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Expo push tokens, one row per device. A token belongs to one account at a time: signing in as someone else on
-- the same phone moves it (register_push_token).
-- Row level security in plain words: a person reads and removes only their own tokens and adds tokens only for
-- themselves. Nobody else reads them. Only the service sends pushes.
create table public.push_tokens (
  token text primary key check (char_length(token) between 1 and 300),
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('ios', 'android', 'web')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index push_tokens_user on public.push_tokens (user_id);
alter table public.push_tokens enable row level security;
revoke all on public.push_tokens from public, anon, authenticated;
grant select, delete on public.push_tokens to authenticated;
grant select, insert, update, delete on public.push_tokens to service_role;
create policy "read own push tokens" on public.push_tokens for select to authenticated
  using (user_id = auth.uid());
create policy "remove own push tokens" on public.push_tokens for delete to authenticated
  using (user_id = auth.uid());

-- Save this device's token for the signed-in person, moving it from any earlier account on the same device.
create or replace function public.register_push_token(new_token text, new_platform text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'Sign in first.' using hint = 'not_signed_in';
  end if;
  if not exists (select 1 from public.profiles p where p.id = caller) then
    raise exception 'Pick a profile name first.' using hint = 'no_profile';
  end if;
  insert into public.push_tokens (token, user_id, platform) values (new_token, caller, new_platform)
  on conflict (token) do update set user_id = excluded.user_id, platform = excluded.platform, last_seen_at = now();
end $$;
revoke execute on function public.register_push_token(text, text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;

insert into private.account_data (table_name, user_column, delete_order, storage_bucket, storage_path_column, stream) values
  ('public.push_tokens', 'user_id', 940, null, null, 'accounts'),
  ('public.notification_prefs', 'user_id', 941, null, null, 'accounts')
on conflict (table_name, user_column) do nothing;
