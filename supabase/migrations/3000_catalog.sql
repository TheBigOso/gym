-- Exercise catalog (GYM-01.7, GYM-18.1, GYM-54.3): the nine muscle groups, every exercise in the library,
-- group nicknames, and a catalog version the app polls so it downloads only what changed.
-- Everyone (signed in or not) can read the catalog. Only the app team writes it, through the service role.

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
set search_path = public, extensions;

-- The nine everyday muscle groups, in the order the app shows them (GYM-96).
create table public.muscle_groups (
  name text primary key,
  ord smallint not null unique,
  coming_soon boolean not null default false
);
comment on table public.muscle_groups is 'The nine everyday muscle groups in app order. Rules: anyone can read; only the service role writes.';
insert into public.muscle_groups (name, ord, coming_soon) values
  ('Chest', 1, false), ('Back', 2, false), ('Shoulders', 3, false), ('Arms', 4, false), ('Legs', 5, false),
  ('Glutes', 6, false), ('Core', 7, false), ('Cardio', 8, true), ('Stretching', 9, true);

-- One row that holds the catalog version. Every change to the catalog takes the next version;
-- all changes made in one transaction share one version (a full seed run is one version).
create table public.catalog_state (
  id boolean primary key default true check (id),
  version bigint not null default 0,
  last_txid bigint,
  changed_at timestamptz not null default now()
);
comment on table public.catalog_state is 'The current catalog version (one row). Rules: anyone can read; it changes only through catalog triggers.';
insert into public.catalog_state (id) values (true);

-- Catalog versions. A row change takes the version of its transaction: the current version plus one, or the same
-- number again for a later change in the same transaction. The row lock on catalog_state makes catalog writers
-- wait for each other, so versions are committed in order and a client that asks for changes since N never
-- misses a change that commits later with a lower number.
-- catalog_pending_version() is read before a row is written (it moves nothing, because an insert that turns out
-- to be "no change" in an upsert still runs before-insert triggers); catalog_mark_changed() runs after a row
-- really changed and moves the version.
create function public.catalog_pending_version() returns bigint
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  s public.catalog_state;
begin
  select * into s from public.catalog_state where id for update;
  return case when s.last_txid = txid_current() then s.version else s.version + 1 end;
end $$;

create function public.catalog_mark_changed() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update public.catalog_state
     set version = version + 1, last_txid = txid_current(), changed_at = now()
   where id and last_txid is distinct from txid_current();
  return null;
end $$;
revoke execute on function public.catalog_pending_version() from public, anon, authenticated;
grant execute on function public.catalog_pending_version() to service_role;

-- The words of a text as the app's search sees them (src/home/search.ts words()): lower case, every run of
-- characters other than a to z and 0 to 9 becomes one space, with a leading space so " word" marks a word start.
create function public.catalog_words(t text) returns text
language sql immutable parallel safe set search_path = pg_catalog as $$
  select ' ' || btrim(regexp_replace(lower(coalesce(t, '')), '[^a-z0-9]+', ' ', 'g'))
$$;

create table public.exercises (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (btrim(name) <> ''),
  nicknames text[] not null default '{}',
  muscle_group text not null references public.muscle_groups (name),
  equipment text not null check (equipment in ('Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight', 'Other')),
  equipment_items text[] not null default '{}',
  body_part text,
  secondary_body_parts text[] not null default '{}',
  type text,
  difficulty text,
  target_muscles text[] not null default '{}',
  -- Media references (GYM-54.3). Paths are keys in the Storage bucket behind the CDN (GYM-54, GYM-18.2).
  model_path text not null,
  model_sha256 text check (model_sha256 ~ '^[0-9a-f]{64}$'),
  length_seconds numeric(6, 2) check (length_seconds > 0),
  still_path text,
  preview_path text,
  rig text,
  -- Catalog bookkeeping. Exercises are never renamed or deleted; one leaving the library gets removed_at.
  removed_at timestamptz,
  version bigint not null default 0,
  updated_at timestamptz not null default now(),
  -- Kept by the trigger: the words of the name, and of the name plus nicknames, for search.
  name_words text not null default '',
  search_text text not null default ''
);
comment on table public.exercises is 'Every exercise in the library. Rules: anyone, signed in or not, can read every row (removed rows too, so apps can drop them); only the service role (the app team) adds or changes rows; nobody deletes, a removed exercise gets removed_at.';
comment on column public.exercises.version is 'Catalog version of the last change to this row; catalog_changes(since) returns rows above since.';

create index exercises_version_idx on public.exercises (version);
create index exercises_group_idx on public.exercises (muscle_group) where removed_at is null;
create index exercises_search_trgm_idx on public.exercises using gin (search_text gin_trgm_ops);

create function public.exercises_before_write() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  new.name_words := public.catalog_words(new.name);
  new.search_text := public.catalog_words(array_to_string(array_prepend(new.name, new.nicknames), ' '));
  if tg_op = 'UPDATE' then
    new.version := old.version;
    new.updated_at := old.updated_at;
    if new is not distinct from old then
      return new; -- nothing really changed: keep the old version so apps download nothing
    end if;
  end if;
  new.version := public.catalog_pending_version();
  new.updated_at := now();
  return new;
end $$;
create trigger exercises_before_write before insert or update on public.exercises
  for each row execute function public.exercises_before_write();
-- Fires only for rows really written (an upsert row that changed nothing never gets here).
create trigger exercises_mark_inserted after insert on public.exercises
  for each row execute function public.catalog_mark_changed();
create trigger exercises_mark_updated after update on public.exercises
  for each row when (old.* is distinct from new.*) execute function public.catalog_mark_changed();

-- Nobody deletes a catalog row (apps would never hear of it); set removed_at instead.
create function public.exercises_no_delete() returns trigger
language plpgsql as $$
begin
  raise exception 'Exercises are never deleted. Set removed_at instead.';
end $$;
create trigger exercises_no_delete before delete on public.exercises
  for each row execute function public.exercises_no_delete();

-- Everyday words that point at a muscle group, so "pecs" finds Chest (GYM-13, src/search-all/filter.ts).
create table public.muscle_group_nicknames (
  nickname text primary key check (nickname ~ '^[a-z0-9]+( [a-z0-9]+)*$'),
  muscle_group text not null references public.muscle_groups (name)
);
comment on table public.muscle_group_nicknames is 'Everyday words for each muscle group (pecs, lats, abs). Rules: anyone can read; only the service role writes. A change moves the catalog version; apps then read the whole (small) table again.';
insert into public.muscle_group_nicknames (nickname, muscle_group) values
  ('chest', 'Chest'), ('pecs', 'Chest'), ('pec', 'Chest'), ('pectorals', 'Chest'),
  ('back', 'Back'), ('lats', 'Back'), ('lat', 'Back'), ('traps', 'Back'), ('rhomboids', 'Back'),
  ('shoulders', 'Shoulders'), ('shoulder', 'Shoulders'), ('delts', 'Shoulders'), ('delt', 'Shoulders'), ('deltoids', 'Shoulders'),
  ('arms', 'Arms'), ('arm', 'Arms'), ('biceps', 'Arms'), ('bicep', 'Arms'), ('bi', 'Arms'), ('bis', 'Arms'),
  ('triceps', 'Arms'), ('tricep', 'Arms'), ('tri', 'Arms'), ('tris', 'Arms'), ('forearms', 'Arms'),
  ('legs', 'Legs'), ('leg', 'Legs'), ('quads', 'Legs'), ('quadriceps', 'Legs'), ('hamstrings', 'Legs'), ('hams', 'Legs'), ('calves', 'Legs'),
  ('glutes', 'Glutes'), ('glute', 'Glutes'), ('butt', 'Glutes'), ('hips', 'Glutes'),
  ('core', 'Core'), ('abs', 'Core'), ('ab', 'Core'), ('obliques', 'Core'),
  ('cardio', 'Cardio'),
  ('stretching', 'Stretching'), ('stretch', 'Stretching');

create trigger muscle_group_nicknames_mark_changed after insert or update or delete on public.muscle_group_nicknames
  for each row execute function public.catalog_mark_changed();

-- Row level security: read for everyone, writes only by the service role (which bypasses RLS).
alter table public.muscle_groups enable row level security;
alter table public.catalog_state enable row level security;
alter table public.exercises enable row level security;
alter table public.muscle_group_nicknames enable row level security;

-- Anyone, signed in or not, can read every muscle group.
create policy muscle_groups_read on public.muscle_groups for select to anon, authenticated using (true);
-- Anyone can read the catalog version.
create policy catalog_state_read on public.catalog_state for select to anon, authenticated using (true);
-- Anyone can read every exercise, removed ones included.
create policy exercises_read on public.exercises for select to anon, authenticated using (true);
-- Anyone can read every group nickname.
create policy muscle_group_nicknames_read on public.muscle_group_nicknames for select to anon, authenticated using (true);

revoke all on public.muscle_groups, public.catalog_state, public.exercises, public.muscle_group_nicknames from anon, authenticated;
grant select on public.muscle_groups, public.catalog_state, public.exercises, public.muscle_group_nicknames to anon, authenticated;
grant select, insert, update on public.muscle_groups, public.exercises, public.muscle_group_nicknames to service_role;
grant delete on public.muscle_group_nicknames to service_role;
grant select on public.catalog_state to service_role;

-- GYM-18.1: the version the app polls on launch and when it comes to the front.
create function public.catalog_version() returns bigint
language sql stable set search_path = public, pg_temp as $$
  select version from public.catalog_state where id
$$;

-- GYM-18.1: every exercise changed after the version the app already has, oldest change first.
-- since = 0 (a fresh install) gives the whole live library; a later call also gives rows removed since,
-- which the app drops. The app stores the highest version it saw, or catalog_version() for an empty answer.
create function public.catalog_changes(since bigint default 0) returns setof public.exercises
language sql stable set search_path = public, pg_temp as $$
  select e.*
    from public.exercises e
   where e.version > coalesce(since, 0)
     and (coalesce(since, 0) > 0 or e.removed_at is null)
   order by e.version, e.id
$$;

grant execute on function public.catalog_version() to anon, authenticated, service_role;
grant execute on function public.catalog_changes(bigint) to anon, authenticated, service_role;
