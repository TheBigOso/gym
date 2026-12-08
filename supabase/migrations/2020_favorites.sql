-- Training stream: starred exercises (GYM-14, GYM-87) and starred muscle groups (GYM-87).
-- Replaces session.starredExercises and session.starredGroups (src/state/session.ts).
-- Keyed by person and exercise (or group), so starring twice keeps one row. Unstarring sets deleted_at (so other
-- devices learn about it); starring again clears it. Readers that want the live stars filter on deleted_at is null.
-- The catalog stream's library_search reads public.favorites(user_id, exercise_id).
-- INTEGRATOR (9xxx migration, after the catalog's 3xxx): add
--   alter table public.favorites add constraint favorites_exercise_fk foreign key (exercise_id) references public.exercises(id);

create table public.favorites (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  exercise_id text not null check (exercise_id ~ '^[a-z0-9][a-z0-9-]{0,99}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, exercise_id)
);

comment on table public.favorites is 'Starred exercises. Own rows only.';

create table public.starred_groups (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  -- An everyday muscle group name as the app shows it, for example 'Chest'.
  group_name text not null check (length(group_name) between 1 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, group_name)
);

comment on table public.starred_groups is 'Starred muscle groups on Home (starred groups come first). Own rows only.';

create index favorites_user_updated on public.favorites (user_id, updated_at);
create index starred_groups_user_updated on public.starred_groups (user_id, updated_at);

create trigger favorites_touch before update on public.favorites
  for each row execute function public.training_touch();
create trigger starred_groups_touch before update on public.starred_groups
  for each row execute function public.training_touch();

-- Row level security, in plain words:
-- * A signed-in person reads, adds, changes and removes only their own stars. Nobody else sees them.
-- * Nobody signed out reads or writes anything.
alter table public.favorites enable row level security;
alter table public.starred_groups enable row level security;

create policy "Own starred exercises: read" on public.favorites for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Own starred exercises: add" on public.favorites for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Own starred exercises: change" on public.favorites for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own starred exercises: delete" on public.favorites for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "Own starred groups: read" on public.starred_groups for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Own starred groups: add" on public.starred_groups for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Own starred groups: change" on public.starred_groups for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own starred groups: delete" on public.starred_groups for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.favorites, public.starred_groups from anon, authenticated;
grant select, insert, update, delete on public.favorites, public.starred_groups to authenticated;
grant all on public.favorites, public.starred_groups to service_role;
