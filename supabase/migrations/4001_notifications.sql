-- Notifications inside the app (GYM-16.4, GYM-136, GYM-15.3, friend requests).
-- Rows are made only by the database itself (triggers and functions below and in later files) or by the
-- service. Pushing a notice to the phone, and respecting the Profile notice switches for pushes, is the
-- service's job (it reads notification_prefs from the accounts stream).

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in (
    'comment_reply', 'comment_report', 'feedback_new', 'feedback_reply', 'feedback_status',
    'friend_request', 'request_accepted')),
  -- What the notice is about. source_id is the comment, suggestion or friendship row that made it.
  source_id uuid not null,
  from_user_id uuid references auth.users (id) on delete set null,
  exercise_id text,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  -- One event makes one notice, even when a phone retries (GYM-136: a reply written offline posts once).
  unique (user_id, kind, source_id)
);
create index notifications_user_created on public.notifications (user_id, created_at desc);

-- Row rules in plain words: a person reads, marks read and deletes only their own notices.
-- Nobody makes a notice from the app; the database and the service do.
alter table public.notifications enable row level security;
create policy notifications_read_own on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_mark_own on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifications_delete_own on public.notifications for delete to authenticated using (user_id = auth.uid());
revoke all on public.notifications from anon, authenticated;
grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Used by triggers and functions to add a notice. Repeats of the same event are ignored.
create or replace function public.social_notify(target uuid, what text, source uuid, sender uuid, exercise text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if target is null or target = sender then
    return;
  end if;
  insert into public.notifications (user_id, kind, source_id, from_user_id, exercise_id)
  values (target, what, source, sender, exercise)
  on conflict (user_id, kind, source_id) do nothing;
end $$;
revoke execute on function public.social_notify(uuid, text, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.social_notify(uuid, text, uuid, uuid, text) to service_role;

-- Delete account (GYM-208): this file's tables in private.account_data (supabase/SHAPES.md; social uses 400 to 499).
do $$ begin
  perform public.social_register_account_data(t, c, o, b, p) from (values
  ('public.notifications', 'user_id', 403, null, null)
  ) as r (t, c, o, b, p);
end $$;
