-- Friends, friend requests, blocks and what each person shares with friends (GYM-20.1, GYM-46.1,
-- GYM-158, GYM-159, GYM-204). Replaces gymbro/src/social/store.ts friends, incoming, sent, blocked and
-- profile/store.ts friends switches and letPeopleFindMe.

-- One row per pair of people. requested: waiting for the addressee. accepted: friends.
-- declined: the addressee said no; kept with its date so the sender can ask again only after 30 days.
create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users (id) on delete cascade,
  addressee_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'requested' check (status in ('requested', 'accepted', 'declined')),
  requested_at timestamptz not null default now(),
  responded_at timestamptz,
  updated_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);
create unique index friendships_one_row_per_pair
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_addressee on public.friendships (addressee_id, status);
create index friendships_requester on public.friendships (requester_id, status);
create trigger friendships_touch before update on public.friendships
  for each row execute function public.social_touch_updated_at();

-- Row rules in plain words: either person sees their row, except that a declined request is hidden from
-- the person who sent it (they are never told). Nobody writes rows directly: the friend functions below
-- do every change, so only the addressee can accept or decline.
alter table public.friendships enable row level security;
create policy friendships_read_own on public.friendships for select to authenticated
  using (addressee_id = auth.uid() or (requester_id = auth.uid() and status <> 'declined'));
revoke all on public.friendships from anon, authenticated;
grant select on public.friendships to authenticated;

-- Blocks. A block hides both people from each other everywhere: search, contact matches, requests,
-- activity, leaderboards and comments.
create table public.blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index blocks_blocked on public.blocks (blocked_id);

-- Row rules in plain words: only the person who blocked sees the block. The blocked person sees nothing.
-- Changes go through block_user and unblock_user.
alter table public.blocks enable row level security;
create policy blocks_read_own on public.blocks for select to authenticated using (blocker_id = auth.uid());
revoke all on public.blocks from anon, authenticated;
grant select on public.blocks to authenticated;

-- What friends can see, and whether people can find you. Everything is off by default; a person with no
-- row has everything off.
create table public.sharing_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  workouts boolean not null default false,
  stats boolean not null default false,
  body_weight boolean not null default false,
  photos boolean not null default false,
  leaderboards boolean not null default false,
  -- "Let people find me": off means search and contact matches never show this person.
  let_people_find_me boolean not null default false,
  updated_at timestamptz not null default now()
);
create trigger sharing_settings_touch before update on public.sharing_settings
  for each row execute function public.social_touch_updated_at();

-- Row rules in plain words: own row only. Friends never read this table; they go through
-- friend_can_see and friend_sharing, which check the switches for them.
alter table public.sharing_settings enable row level security;
create policy sharing_settings_own on public.sharing_settings for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.sharing_settings from anon, authenticated;
grant select, insert, update, delete on public.sharing_settings to authenticated;

-- ---- Internal helpers (not callable from the app: they could reveal who is friends with whom) ----

create or replace function public.social_are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.friendships f
    where f.status = 'accepted'
      and least(f.requester_id, f.addressee_id) = least(a, b)
      and greatest(f.requester_id, f.addressee_id) = greatest(a, b))
$$;

create or replace function public.social_blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks k
    where (k.blocker_id = a and k.blocked_id = b) or (k.blocker_id = b and k.blocked_id = a))
$$;

create or replace function public.social_setting(owner uuid, what text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select case what
      when 'workouts' then s.workouts
      when 'stats' then s.stats
      when 'body_weight' then s.body_weight
      when 'photos' then s.photos
      when 'leaderboards' then s.leaderboards
      when 'findable' then s.let_people_find_me
    end from public.sharing_settings s where s.user_id = owner), false)
$$;

revoke execute on function public.social_are_friends(uuid, uuid), public.social_blocked_between(uuid, uuid),
  public.social_setting(uuid, text) from public, anon, authenticated;
grant execute on function public.social_are_friends(uuid, uuid), public.social_blocked_between(uuid, uuid),
  public.social_setting(uuid, text) to service_role;

-- ---- Helpers about the signed-in person, for row rules here and in other streams ----

-- Is the signed-in person friends with this person (and neither has blocked the other)?
create or replace function public.social_is_friend(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null
    and public.social_are_friends(auth.uid(), other)
    and not public.social_blocked_between(auth.uid(), other)
$$;

-- Has either the signed-in person or this person blocked the other?
create or replace function public.social_blocked_with(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and public.social_blocked_between(auth.uid(), other)
$$;

-- May the signed-in person see this kind of the owner's data? True for the owner; for anyone else only
-- when they are friends, nobody blocked anybody, and the owner turned that kind on.
-- Kinds: workouts, stats, body_weight, photos, leaderboards. The training stream uses this in its rules,
-- for example: using (user_id = auth.uid() or public.friend_can_see(user_id, 'workouts')).
create or replace function public.friend_can_see(owner uuid, what text) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (
    owner = auth.uid()
    or (what in ('workouts', 'stats', 'body_weight', 'photos', 'leaderboards')
        and public.social_is_friend(owner)
        and public.social_setting(owner, what)))
$$;

-- May the signed-in person find this person in search? Used by the accounts stream's friend search.
create or replace function public.social_findable_by_me(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and target <> auth.uid()
    and public.social_setting(target, 'findable')
    and not public.social_blocked_between(auth.uid(), target)
$$;

-- A friend's profile page: which kinds they turned on. No row at all for someone who is not a friend.
create or replace function public.friend_sharing(other uuid)
returns table (workouts boolean, stats boolean, body_weight boolean, photos boolean, leaderboards boolean)
language sql stable security definer set search_path = '' as $$
  select public.social_setting(other, 'workouts'), public.social_setting(other, 'stats'),
         public.social_setting(other, 'body_weight'), public.social_setting(other, 'photos'),
         public.social_setting(other, 'leaderboards')
  where public.social_is_friend(other)
$$;

revoke execute on function public.social_is_friend(uuid), public.social_blocked_with(uuid), public.friend_can_see(uuid, text),
  public.social_findable_by_me(uuid), public.friend_sharing(uuid) from public, anon;
grant execute on function public.social_is_friend(uuid), public.social_blocked_with(uuid), public.friend_can_see(uuid, text),
  public.social_findable_by_me(uuid), public.friend_sharing(uuid) to authenticated, service_role;

-- ---- Friend functions (the only way to change friendships and blocks) ----

-- The signed-in person's lists. A request the other person declined still shows as sent: the sender is
-- never told (GYM-159). Blocked people never appear.
create or replace function public.my_friends()
returns table (other_id uuid, state text, since timestamptz)
language sql stable security definer set search_path = '' as $$
  select case when f.requester_id = auth.uid() then f.addressee_id else f.requester_id end,
         case when f.status = 'accepted' then 'friend'
              when f.requester_id = auth.uid() then 'sent'
              else 'incoming' end,
         coalesce(f.responded_at, f.requested_at)
  from public.friendships f
  where auth.uid() in (f.requester_id, f.addressee_id)
    and not (f.status = 'declined' and f.addressee_id = auth.uid())
  order by f.requested_at
$$;

-- Send a request. Answers: 'sent', 'friends'. Asking someone who already asked you makes you friends.
-- Asking someone who declined you within 30 days quietly does nothing (it still reads as sent).
-- The person who declined can always send their own request later.
create or replace function public.send_friend_request(target uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  f public.friendships;
begin
  if me is null or target is null or target = me then
    raise exception 'not_allowed';
  end if;
  if not exists (select 1 from auth.users u where u.id = target) then
    raise exception 'not_found';
  end if;
  -- A block either way: say sent and do nothing, so a block is never revealed.
  if public.social_blocked_between(me, target) then
    return 'sent';
  end if;
  select * into f from public.friendships x
    where least(x.requester_id, x.addressee_id) = least(me, target)
      and greatest(x.requester_id, x.addressee_id) = greatest(me, target)
    for update;
  if not found then
    insert into public.friendships (requester_id, addressee_id) values (me, target) returning * into f;
    perform public.social_notify(target, 'friend_request', f.id, me, null);
    return 'sent';
  end if;
  if f.status = 'accepted' then
    return 'friends';
  end if;
  if f.status = 'requested' and f.requester_id = me then
    return 'sent';
  end if;
  if f.status = 'requested' and f.addressee_id = me then
    update public.friendships set status = 'accepted', responded_at = now() where id = f.id;
    perform public.social_notify(target, 'request_accepted', f.id, me, null);
    return 'friends';
  end if;
  -- Declined rows.
  if f.requester_id = me and f.responded_at > now() - interval '30 days' then
    return 'sent';
  end if;
  update public.friendships
     set requester_id = me, addressee_id = target, status = 'requested', requested_at = now(), responded_at = null
   where id = f.id;
  delete from public.notifications n where n.kind = 'friend_request' and n.source_id = f.id;
  perform public.social_notify(target, 'friend_request', f.id, me, null);
  return 'sent';
end $$;

-- Accept or decline a request sent to the signed-in person. Only the addressee can do this.
create or replace function public.respond_friend_request(other uuid, accept boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  f public.friendships;
begin
  select * into f from public.friendships x
    where x.addressee_id = me and x.requester_id = other and x.status = 'requested'
    for update;
  if not found then
    raise exception 'no_request';
  end if;
  if accept then
    update public.friendships set status = 'accepted', responded_at = now() where id = f.id;
    perform public.social_notify(other, 'request_accepted', f.id, me, null);
    return 'friends';
  end if;
  update public.friendships set status = 'declined', responded_at = now() where id = f.id;
  delete from public.notifications n where n.kind = 'friend_request' and n.source_id = f.id;
  return 'declined';
end $$;

-- Undo on the "Request declined" bar (GYM-204): puts the request back if it was declined in the last minute.
create or replace function public.undo_decline(other uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.friendships set status = 'requested', responded_at = null
   where addressee_id = auth.uid() and requester_id = other and status = 'declined'
     and responded_at > now() - interval '1 minute';
  return found;
end $$;

-- Remove a friend, or take back a request you sent. A declined request is kept for the 30 day rule.
create or replace function public.remove_friend(other uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  delete from public.friendships x
   where least(x.requester_id, x.addressee_id) = least(me, other)
     and greatest(x.requester_id, x.addressee_id) = greatest(me, other)
     and (x.status = 'accepted' or (x.status = 'requested' and x.requester_id = me));
  return found;
end $$;

-- Block: ends any friendship or request between the two and hides them from each other.
create or replace function public.block_user(other uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null or other is null or other = me then
    raise exception 'not_allowed';
  end if;
  insert into public.blocks (blocker_id, blocked_id) values (me, other) on conflict do nothing;
  delete from public.friendships x
   where least(x.requester_id, x.addressee_id) = least(me, other)
     and greatest(x.requester_id, x.addressee_id) = greatest(me, other);
end $$;

create or replace function public.unblock_user(other uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.blocks where blocker_id = auth.uid() and blocked_id = other;
  return found;
end $$;

revoke execute on function public.my_friends(), public.send_friend_request(uuid), public.respond_friend_request(uuid, boolean),
  public.undo_decline(uuid), public.remove_friend(uuid), public.block_user(uuid), public.unblock_user(uuid) from public, anon;
grant execute on function public.my_friends(), public.send_friend_request(uuid), public.respond_friend_request(uuid, boolean),
  public.undo_decline(uuid), public.remove_friend(uuid), public.block_user(uuid), public.unblock_user(uuid) to authenticated;

-- Delete account (GYM-208): this file's tables in private.account_data (supabase/SHAPES.md; social uses 400 to 499).
do $$ begin
  perform public.social_register_account_data(t, c, o, b, p) from (values
  ('public.friendships', 'requester_id', 410, null, null),
  ('public.friendships', 'addressee_id', 411, null, null),
  ('public.blocks', 'blocker_id', 412, null, null),
  ('public.blocks', 'blocked_id', 413, null, null),
  ('public.sharing_settings', 'user_id', 419, null, null)
  ) as r (t, c, o, b, p);
end $$;
