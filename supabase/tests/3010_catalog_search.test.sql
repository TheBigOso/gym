-- Search (GYM-13.1, GYM-96.2, GYM-70.1). Fails by raising an exception.
-- Test rows use ids starting with t3s- and made-up words (quorx, blent), so other rows never change the answers.

insert into public.exercises (id, name, nicknames, muscle_group, equipment, model_path) values
  ('t3s-quorx-press', 'Quorx Press', '{"Blent shove"}', 'Chest', 'Barbell', 'm'),
  ('t3s-incline-quorx-press', 'Incline Quorx Press', '{}', 'Chest', 'Dumbbell', 'm'),
  ('t3s-quorx-pressdown-long-name', 'Quorx Pressdown With A Long Name', '{}', 'Arms', 'Cable', 'm'),
  ('t3s-seated-quorx-row', 'Seated Quorx Row', '{}', 'Back', 'Cable', 'm'),
  ('t3s-blent-crunch', 'Blent Crunch', '{"Quorx curl up"}', 'Core', 'Bodyweight', 'm'),
  ('t3s-quorx-removed', 'Quorx Removed', '{}', 'Chest', 'Barbell', 'm');
update public.exercises set removed_at = now() where id = 't3s-quorx-removed';

set local role anon;
do $$
declare
  r record;
  ids text[];
begin
  -- Groups: the name contains the typed text, or a nickname starts with it.
  for r in select * from (values ('pecs', 'Chest'), ('pec', 'Chest'), ('lats', 'Back'), ('abs', 'Core'),
                                  ('quads', 'Legs'), ('delts', 'Shoulders'), ('bi', 'Arms'), ('tri', 'Arms'),
                                  ('GLUTE', 'Glutes'), ('card', 'Cardio'), ('stretch', 'Stretching'), ('oulder', 'Shoulders')) v(q, g)
  loop
    if not exists (select 1 from public.search_catalog(r.q) s where s.kind = 'group' and s.id = r.g) then
      raise exception 'search % should find the group %', r.q, r.g;
    end if;
  end loop;
  -- All nine groups can be found (GYM-96).
  if (select count(distinct s.id) from public.muscle_groups g, public.search_catalog(g.name) s where s.kind = 'group') <> 9 then
    raise exception 'not every muscle group can be found';
  end if;
  -- Groups come before exercises, in app order.
  if (select kind from public.search_catalog('c') limit 1) <> 'group' then raise exception 'groups should come first'; end if;
  select array_agg(s.id order by ord) into ids from (select s.id, row_number() over () as ord from public.search_catalog('c', 0) s) s;
  if ids[1:3] <> array['Chest', 'Back', 'Legs'] then raise exception 'groups out of order: %', ids; end if;

  -- Exercises: every typed word must start a word of the name or a nickname.
  select array_agg(s.id order by ord) into ids
    from (select s.id, row_number() over () as ord from public.search_catalog('quorx', 50) s where s.kind = 'exercise') s;
  -- Ranked: name starts with the text, then name has the words, then only a nickname; shorter names first.
  if ids <> array['t3s-quorx-press', 't3s-quorx-pressdown-long-name', 't3s-seated-quorx-row', 't3s-incline-quorx-press', 't3s-blent-crunch'] then
    raise exception 'quorx ranking wrong: %', ids;
  end if;
  if exists (select 1 from public.search_catalog('orx') where id like 't3s-%') then raise exception 'a word middle matched'; end if;
  if exists (select 1 from public.search_catalog('quorx', 50) where id = 't3s-quorx-removed') then raise exception 'a removed exercise was found'; end if;
  if (select count(*) from public.search_catalog('quorx pre', 50) where id like 't3s-%') <> 3 then raise exception 'two words should narrow to three'; end if;
  if (select count(*) from public.search_catalog('  QUORX,   pre!! ', 50) where id like 't3s-%') <> 3 then raise exception 'case and punctuation should not matter'; end if;
  if not exists (select 1 from public.search_catalog('blent shove') where id = 't3s-quorx-press') then raise exception 'nickname did not match'; end if;
  if (select rank from public.search_catalog('blent shove') where id = 't3s-quorx-press') <> 2 then raise exception 'a nickname-only match should rank 2'; end if;
  -- At most max_exercises rows, with the full count on each.
  if (select count(*) from public.search_catalog('quorx', 2) where kind = 'exercise') <> 2 then raise exception 'max_exercises not applied'; end if;
  if (select min(total_exercises) from public.search_catalog('quorx', 2) where kind = 'exercise') < 5 then raise exception 'total_exercises wrong'; end if;
  -- Empty or punctuation-only text finds nothing.
  if exists (select 1 from public.search_catalog('')) or exists (select 1 from public.search_catalog(' -- ')) or exists (select 1 from public.search_catalog(null)) then
    raise exception 'empty search should find nothing';
  end if;
  -- Close spellings only when asked, and only when nothing matched exactly.
  if exists (select 1 from public.search_catalog('qourx') where id like 't3s-%') then raise exception 'a typo matched without fuzzy'; end if;
  if not exists (select 1 from public.search_catalog('quorxx press', 8, true) where id = 't3s-quorx-press') then raise exception 'fuzzy did not find a close spelling'; end if;
  if exists (select 1 from public.search_catalog('quorx', 50, true) where rank = 3) then raise exception 'fuzzy rows added when exact rows exist'; end if;

  -- Library search: checked groups, typed words, group words.
  if (select count(*) from public.library_search('quorx', array['Chest']) where id like 't3s-%') <> 2 then raise exception 'group filter wrong'; end if;
  if (select count(*) from public.library_search('quorx', null) where id like 't3s-%') <> 5 then raise exception 'null groups should mean all'; end if;
  if not exists (select 1 from public.library_search('pecs quorx', null) where id = 't3s-incline-quorx-press') then raise exception 'a group word should match in library search'; end if;
  if exists (select 1 from public.library_search('pecs quorx', null) where id = 't3s-seated-quorx-row') then raise exception 'a group word matched the wrong group'; end if;
  -- Signed out: everything is in "all", A to Z.
  select array_agg(id order by ord) into ids from (select id, row_number() over () as ord from public.library_search('quorx', null) where id like 't3s-%') s;
  if ids <> array['t3s-blent-crunch', 't3s-incline-quorx-press', 't3s-quorx-press', 't3s-quorx-pressdown-long-name', 't3s-seated-quorx-row'] then
    raise exception 'library A to Z wrong: %', ids;
  end if;
  if exists (select 1 from public.library_search('quorx', null) where section <> 'all') then raise exception 'signed out should only get all'; end if;
end $$;
reset role;

-- Fast enough to answer as the user types (GYM-96.2): 3,000 extra exercises, 40 searches.
insert into public.exercises (id, name, nicknames, muscle_group, equipment, model_path)
select 't3s-load-' || i, 'Load Move ' || i || ' ' || (array['press', 'row', 'curl', 'squat', 'fly'])[1 + i % 5],
       array['Other name ' || i], (array['Chest', 'Back', 'Arms', 'Legs', 'Core'])[1 + i % 5], 'Other', 'm'
  from generate_series(1, 3000) i;
analyze public.exercises;
do $$
declare
  t0 timestamptz := clock_timestamp();
  q text;
  ms numeric;
begin
  foreach q in array array['p', 'pr', 'pre', 'pres', 'press', 'load mo', 'row', 'cu', 'squat 12', 'zzz'] loop
    perform * from public.search_catalog(q);
    perform * from public.search_catalog(q, 8, true);
    perform * from public.library_search(q, null);
    perform * from public.library_search(q, array['Chest', 'Back']);
  end loop;
  ms := extract(epoch from clock_timestamp() - t0) * 1000 / 40;
  raise notice 'average search % ms', round(ms, 1);
  if ms > 150 then raise exception 'search too slow: % ms on average', round(ms, 1); end if;
end $$;
update public.exercises set removed_at = now() where id like 't3s-load-%';

-- Starred and recent come from the training stream's tables. Until those exist here, check the rule with
-- stand-in tables inside a block that is always rolled back.
do $$
declare ids text[]; secs text[];
begin
  if to_regclass('public.favorites') is not null or to_regclass('public.set_logs') is not null then
    raise notice 'favorites or set_logs exist: starred and recent are checked against the real tables in their own tests';
    return;
  end if;
  begin
    insert into auth.users (id, email) values
      ('30000000-0000-0000-0000-000000000011', 't3s-a@example.com'),
      ('30000000-0000-0000-0000-000000000012', 't3s-b@example.com') on conflict do nothing;
    create table public.favorites (user_id uuid, exercise_id text, muscle_group text);
    create table public.set_logs (user_id uuid, exercise_id text, created_at timestamptz);
    grant select on public.favorites, public.set_logs to authenticated;
    insert into public.favorites values
      ('30000000-0000-0000-0000-000000000011', 't3s-seated-quorx-row', null),
      ('30000000-0000-0000-0000-000000000011', null, 'Chest'),
      ('30000000-0000-0000-0000-000000000012', 't3s-quorx-press', null);
    insert into public.set_logs values
      ('30000000-0000-0000-0000-000000000011', 't3s-quorx-press', now() - interval '3 days'),
      ('30000000-0000-0000-0000-000000000011', 't3s-blent-crunch', now() - interval '1 day'),
      ('30000000-0000-0000-0000-000000000011', 't3s-blent-crunch', now() - interval '20 days'),
      ('30000000-0000-0000-0000-000000000011', 't3s-seated-quorx-row', now() - interval '2 days'),
      ('30000000-0000-0000-0000-000000000011', 't3s-incline-quorx-press', now() - interval '31 days'),
      ('30000000-0000-0000-0000-000000000012', 't3s-quorx-pressdown-long-name', now());
    perform test_as('30000000-0000-0000-0000-000000000011');
    select array_agg(id order by ord), array_agg(section order by ord) into ids, secs
      from (select id, section, row_number() over () as ord from public.library_search('quorx', null) where id like 't3s-%') s;
    -- Starred first; then recent newest first (a starred one only under Starred, older than 30 days not recent); then A to Z.
    if ids <> array['t3s-seated-quorx-row', 't3s-blent-crunch', 't3s-quorx-press', 't3s-incline-quorx-press', 't3s-quorx-pressdown-long-name'] then
      raise exception 'starred and recent order wrong: %', ids;
    end if;
    if secs <> array['starred', 'recent', 'recent', 'all', 'all'] then raise exception 'sections wrong: %', secs; end if;
    -- Another user's stars and sets never show.
    if exists (select 1 from public.library_search('quorx', null) where id = 't3s-quorx-pressdown-long-name' and section <> 'all') then
      raise exception 'another user''s set counted as recent';
    end if;
    -- Recent follows the checked groups too.
    if exists (select 1 from public.library_search('quorx', array['Chest']) where id = 't3s-blent-crunch') then
      raise exception 'recent ignored the group filter';
    end if;
    raise exception 'roll back stand-ins';
  exception when raise_exception then
    if sqlerrm <> 'roll back stand-ins' then raise; end if;
  end;
end $$;
reset role;
select set_config('request.jwt.claims', '{}', true);
