-- Accounts stream, part 2: profiles and the reserved and offensive name list (GYM-01.2, GYM-11.6, GYM-97, GYM-94, GYM-197).

-- Words a profile name may not be (reserved) or may not contain (offensive).
-- Words are stored flat: lower case with spaces and underscores taken out, the way names are compared.
-- Row level security in plain words: no app user can read or change this list. Only the service and the
-- name check function below (which answers yes or no, never the list) use it.
create table public.reserved_names (
  word text primary key check (word = lower(word) and word !~ '[ _]' and char_length(word) between 1 and 24),
  kind text not null check (kind in ('reserved', 'offensive')),
  note text,
  created_at timestamptz not null default now()
);
alter table public.reserved_names enable row level security;
revoke all on public.reserved_names from public, anon, authenticated;
grant select, insert, update, delete on public.reserved_names to service_role;

-- A starting list. Ryan gives the full offensive list before launch; the service adds to it without a migration.
insert into public.reserved_names (word, kind, note) values
  ('admin', 'reserved', 'GYM-97'),
  ('administrator', 'reserved', null),
  ('support', 'reserved', 'GYM-97'),
  ('gymbro', 'reserved', 'the app name, GYM-97'),
  ('gymbroteam', 'reserved', null),
  ('appteam', 'reserved', 'the App team badge'),
  ('owner', 'reserved', null),
  ('developer', 'reserved', null),
  ('moderator', 'reserved', null),
  ('staff', 'reserved', null),
  ('official', 'reserved', null),
  ('system', 'reserved', null),
  ('root', 'reserved', null),
  ('help', 'reserved', null),
  ('fuck', 'offensive', 'stand-in list from the app'),
  ('shit', 'offensive', 'stand-in list from the app'),
  ('bitch', 'offensive', 'stand-in list from the app'),
  ('cunt', 'offensive', 'stand-in list from the app')
on conflict (word) do nothing;

-- One row per person, made by the first-login step (create_profile, migration 1080).
-- Row level security in plain words: a person reads and changes only their own row, and only the private
-- columns (first and last name, phone, birth year, height, time zone). The profile name, tag number,
-- picture and the Pro-kept fields change only through the functions in migration 1080 or the service.
-- Nobody else ever reads this table: other people see name#tag and, while the owner is Pro, the picture,
-- through profile_cards (migration 1030). First and last name, phone and birth year never leave the owner.
-- The login email stays in auth.users and is not copied here.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  profile_name text not null check (
    profile_name = btrim(profile_name)
    and char_length(profile_name) between 1 and 24
    and profile_name ~ '^[[:alpha:][:digit:] _]+$'
  ),
  -- Name and number are unique together, ignoring capitals (GYM-11.6). The unique index below is the final guard.
  name_key text generated always as (lower(profile_name)) stored,
  tag_number smallint not null check (tag_number between 1 and 9999),
  -- The number was chosen on Pro: it stays with the person for good, even on Free (GYM-94, GYM-197).
  tag_chosen boolean not null default false,
  -- The next number choice skips the 30 day limit: the first choice after buying Pro (Ryan, OP20a).
  free_tag_choice boolean not null default false,
  -- The last name or number change the person made. Sign-up and app-given numbers do not count (GYM-170).
  name_changed_at timestamptz,
  first_name text check (char_length(first_name) <= 50),
  last_name text check (char_length(last_name) <= 50),
  phone text check (char_length(phone) <= 32),
  birth_year smallint check (birth_year between 1900 and 2100),
  height_value numeric(5, 1) check (height_value > 0),
  height_unit text check (height_unit in ('in', 'cm')),
  -- Storage path of the uploaded picture. Kept on Free and shown again on Pro (GYM-94).
  avatar_path text check (char_length(avatar_path) <= 300),
  -- IANA time zone name. The day for the once-a-day ad and days left are counted in it (GYM-74, GYM-117).
  time_zone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (name_key, tag_number),
  check ((height_value is null) = (height_unit is null))
);
comment on table public.profiles is 'One row per person, made at the first-login step. Own row only; others see profile_cards.';

create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

-- A time zone must be a real one, or every "today" would break.
create or replace function private.check_time_zone() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.time_zone) then
    raise exception 'Unknown time zone: %', new.time_zone using hint = 'bad_time_zone';
  end if;
  return new;
end $$;
create trigger profiles_time_zone before insert or update of time_zone on public.profiles
  for each row execute function private.check_time_zone();

alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant update (first_name, last_name, phone, birth_year, height_value, height_unit, time_zone) on public.profiles to authenticated;
grant select, insert, update, delete on public.profiles to service_role;

create policy "read own profile" on public.profiles for select to authenticated
  using (id = auth.uid());
create policy "change own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

insert into private.account_data (table_name, user_column, delete_order, storage_bucket, storage_path_column, stream)
values ('public.profiles', 'id', 1000, 'avatars', 'avatar_path', 'accounts')
on conflict (table_name, user_column) do nothing;

-- Today in the person's own time zone (UTC when there is no profile yet).
create or replace function private.today_for(uid uuid) returns date
language sql stable security definer set search_path = '' as $$
  select (now() at time zone coalesce((select p.time_zone from public.profiles p where p.id = uid), 'UTC'))::date
$$;

-- The problem with a profile name in plain words, or null when it is accepted (GYM-97, GYM-11.6).
-- The same words as the app's first check (gymbro/src/auth/rules.ts).
create or replace function private.name_problem(raw text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  name text := btrim(coalesce(raw, ''));
  flat text;
begin
  if char_length(name) < 1 then return 'Pick a name.'; end if;
  if char_length(name) > 24 then return 'Pick a name of 24 characters or fewer.'; end if;
  if name !~ '^[[:alpha:][:digit:] _]+$' then return 'Use only letters, numbers, spaces and underscores.'; end if;
  flat := replace(replace(lower(name), ' ', ''), '_', '');
  if exists (select 1 from public.reserved_names r where r.kind = 'reserved' and r.word = flat) then
    return 'That name is reserved. Pick another.';
  end if;
  if exists (select 1 from public.reserved_names r where r.kind = 'offensive' and strpos(flat, r.word) > 0) then
    return 'That name is not allowed. Pick another.';
  end if;
  return null;
end $$;
revoke execute on function private.name_problem(text) from public;
revoke execute on function private.today_for(uuid) from public;
grant execute on function private.today_for(uuid) to authenticated, service_role;
