-- Finding friends from phone contacts (GYM-20.4, GYM-162, GYM-164) and invite codes (GYM-160).
-- The phone scrambles (hashes) each contact's emails and phone numbers and sends only the hashes.
-- The contact list itself is never sent or kept; only the user ids that matched are stored.
-- Hash rule, the same on the phone and on the server: lower-case hex SHA-256 of the email trimmed and
-- lower-cased, or of the phone number in E.164 form (for example +17755550123).

-- The hashes of each person's own email and phone. Written only by the service (from the sign-in email
-- and the Profile phone). A person who turns off "Let people find me" is never matched, even with a row here.
create table public.findable_hashes (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('email', 'phone')),
  hash text not null check (hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, kind, hash)
);
create index findable_hashes_hash on public.findable_hashes (hash);

-- Row rules in plain words: nobody reads or writes this from the app. Only the service and the match
-- function below touch it.
alter table public.findable_hashes enable row level security;
revoke all on public.findable_hashes from anon, authenticated;

-- Who a person's contacts turned up. Only matched user ids, never the contacts.
create table public.contact_matches (
  owner_id uuid not null references auth.users (id) on delete cascade,
  matched_user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner_id, matched_user_id)
);

-- Row rules in plain words: a person sees and deletes only their own matches, and only matches who still
-- allow being found and with no block either way. Rows are added only by match_contacts.
alter table public.contact_matches enable row level security;
create policy contact_matches_read_own on public.contact_matches for select to authenticated
  using (owner_id = auth.uid() and public.social_findable_by_me(matched_user_id));
create policy contact_matches_delete_own on public.contact_matches for delete to authenticated
  using (owner_id = auth.uid());
revoke all on public.contact_matches from anon, authenticated;
grant select, delete on public.contact_matches to authenticated;

-- How many hashes each person checked each day, to stop anyone guessing every phone number.
create table public.contact_match_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  hashes_checked integer not null default 0,
  primary key (user_id, day)
);
-- Row rules in plain words: nobody reads or writes this from the app; only match_contacts does.
alter table public.contact_match_usage enable row level security;
revoke all on public.contact_match_usage from anon, authenticated;

-- Match a batch of hashed contacts. Returns only people who allow being found, are not the caller, and
-- have no block either way. At most 2,000 hashes a call and 10,000 a day.
create or replace function public.match_contacts(hashes text[])
returns table (user_id uuid)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  me uuid := auth.uid();
  n integer := coalesce(cardinality(hashes), 0);
  used integer;
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;
  if n > 2000 then
    raise exception 'too_many_hashes';
  end if;
  insert into public.contact_match_usage as u (user_id, day, hashes_checked)
  values (me, (now() at time zone 'utc')::date, n)
  on conflict (user_id, day) do update set hashes_checked = u.hashes_checked + excluded.hashes_checked
  returning u.hashes_checked into used;
  if used > 10000 then
    raise exception 'daily_limit';
  end if;
  return query
  with found as (
    select distinct h.user_id as uid
    from public.findable_hashes h
    where h.hash = any (hashes)
      and h.user_id <> me
      and public.social_setting(h.user_id, 'findable')
      and not public.social_blocked_between(me, h.user_id)
  ), saved as (
    insert into public.contact_matches (owner_id, matched_user_id)
    select me, uid from found
    on conflict do nothing
  )
  select uid from found;
end $$;

-- "Delete my contact matches" (GYM-164). Friends stay friends.
create or replace function public.delete_contact_matches() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  n integer;
begin
  delete from public.contact_matches where owner_id = auth.uid();
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.match_contacts(text[]), public.delete_contact_matches() from public, anon;
grant execute on function public.match_contacts(text[]), public.delete_contact_matches() to authenticated;

-- Invite codes for the invite link and QR code. One working code per person; Make a new code turns the
-- old one off (GYM-160). Codes never expire otherwise.
create table public.invite_codes (
  code text primary key check (code ~ '^[A-Z2-9]{4}-[A-Z2-9]{4}$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create unique index invite_codes_one_working on public.invite_codes (user_id) where revoked_at is null;

-- Row rules in plain words: a person sees only their own codes. Codes are made by new_invite_code and
-- used by redeem_invite_code; nobody can list other people's codes.
alter table public.invite_codes enable row level security;
create policy invite_codes_read_own on public.invite_codes for select to authenticated using (user_id = auth.uid());
revoke all on public.invite_codes from anon, authenticated;
grant select on public.invite_codes to authenticated;

-- Make a new code; the old one stops working at once.
create or replace function public.new_invite_code() returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  letters constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  made text;
  raw bytea;
  i integer;
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;
  update public.invite_codes set revoked_at = now() where user_id = me and revoked_at is null;
  loop
    made := '';
    -- Random bytes from a version 4 uuid (bytes 0 to 5 and 10, 11 are fully random).
    raw := uuid_send(gen_random_uuid());
    for i in 1..8 loop
      made := made || substr(letters, 1 + (get_byte(raw, (array[0, 1, 2, 3, 4, 5, 10, 11])[i]) % 32), 1);
      if i = 4 then made := made || '-'; end if;
    end loop;
    begin
      insert into public.invite_codes (code, user_id) values (made, me);
      return made;
    exception when unique_violation then
      -- Try another code.
    end;
  end loop;
end $$;

-- Open an invite link or scan a QR code: sends a friend request to the code's owner.
-- Answers 'sent', 'friends', or raises invalid_code for a wrong or old code.
create or replace function public.redeem_invite_code(code_text text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  owner uuid;
begin
  select c.user_id into owner from public.invite_codes c
   where c.code = upper(trim(code_text)) and c.revoked_at is null;
  if owner is null then
    raise exception 'invalid_code';
  end if;
  if owner = auth.uid() then
    raise exception 'own_code';
  end if;
  return public.send_friend_request(owner);
end $$;

revoke execute on function public.new_invite_code(), public.redeem_invite_code(text) from public, anon;
grant execute on function public.new_invite_code(), public.redeem_invite_code(text) to authenticated;

-- Delete account (GYM-208): this file's tables in private.account_data (supabase/SHAPES.md; social uses 400 to 499).
do $$ begin
  perform public.social_register_account_data(t, c, o, b, p) from (values
  ('public.contact_matches', 'owner_id', 414, null, null),
  ('public.contact_matches', 'matched_user_id', 415, null, null),
  ('public.contact_match_usage', 'user_id', 416, null, null),
  ('public.findable_hashes', 'user_id', 417, null, null),
  ('public.invite_codes', 'user_id', 418, null, null)
  ) as r (t, c, o, b, p);
end $$;
