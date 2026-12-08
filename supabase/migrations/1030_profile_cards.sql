-- Accounts stream, part 4: profile_cards, what other people see of a person (GYM-11, GYM-94).

-- name#tag and, only while the person is Pro now and has uploaded one, the picture path.
-- Kept in step with profiles and entitlements by the triggers below; nobody writes it directly.
-- Row level security in plain words: every signed-in person can read every card (comments, leaderboards,
-- friend search and shared workouts show name#tag). Nobody can write a card. Signed-out visitors read nothing.
-- Nothing private is on a card: no first or last name, email, phone, birth year, height or plan details.
create table public.profile_cards (
  id uuid primary key references public.profiles (id) on delete cascade,
  profile_name text not null,
  tag_number smallint not null,
  avatar_path text,
  updated_at timestamptz not null default now()
);
create index profile_cards_name on public.profile_cards (lower(profile_name), tag_number);
alter table public.profile_cards enable row level security;
revoke all on public.profile_cards from public, anon, authenticated;
grant select on public.profile_cards to authenticated;
grant select on public.profile_cards to service_role;
create policy "everyone signed in reads cards" on public.profile_cards for select to authenticated
  using (true);

-- Rewrites one person's card from their profile and plan.
create or replace function private.refresh_profile_card(uid uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profile_cards as c (id, profile_name, tag_number, avatar_path, updated_at)
  select p.id, p.profile_name, p.tag_number,
         case when private.is_pro(p.id) then p.avatar_path end, now()
  from public.profiles p where p.id = uid
  on conflict (id) do update set
    profile_name = excluded.profile_name,
    tag_number = excluded.tag_number,
    avatar_path = excluded.avatar_path,
    updated_at = excluded.updated_at
  where (c.profile_name, c.tag_number, c.avatar_path) is distinct from
        (excluded.profile_name, excluded.tag_number, excluded.avatar_path);
end $$;
revoke execute on function private.refresh_profile_card(uuid) from public;

create or replace function private.profile_card_from_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.refresh_profile_card(new.id);
  return null;
end $$;
create trigger profiles_card after insert or update of profile_name, tag_number, avatar_path on public.profiles
  for each row execute function private.profile_card_from_profile();

create or replace function private.profile_card_from_plan() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.refresh_profile_card(new.user_id);
  return null;
end $$;
create trigger entitlements_card after insert or update on public.entitlements
  for each row execute function private.profile_card_from_plan();
