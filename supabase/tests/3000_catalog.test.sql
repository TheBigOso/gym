-- Catalog tables and versions (GYM-01.7, GYM-18.1, GYM-54.3). Fails by raising an exception.
-- Test rows use ids starting with t3- and made-up words, so other streams' rows never change the answers.

-- Service role (the app team) adds exercises.
set local role service_role;
insert into public.exercises (id, name, nicknames, muscle_group, equipment, model_path, length_seconds) values
  ('t3-zork-press', 'Zork Press', '{"Flarn push"}', 'Chest', 'Barbell', 'models/t3-zork-press.json', 3.5),
  ('t3-zork-row', 'Zork Row', '{}', 'Back', 'Cable', 'models/t3-zork-row.json', 4);
reset role;

do $$
declare v1 bigint; v2 bigint; v3 bigint;
begin
  v1 := public.catalog_version();
  if v1 < 1 then raise exception 'version should move when exercises are added, got %', v1; end if;
  if (select count(*) from public.exercises where id like 't3-zork-%' and version = v1) <> 2 then
    raise exception 'both rows added in one transaction should share the version';
  end if;
  if (select search_text from public.exercises where id = 't3-zork-press') <> ' zork press flarn push' then
    raise exception 'search_text wrong: %', (select search_text from public.exercises where id = 't3-zork-press');
  end if;

  -- Act as a new transaction (the whole test file is one transaction).
  update public.catalog_state set last_txid = null;
  -- An update that changes nothing keeps the version, so apps download nothing.
  update public.exercises set name = name where id = 't3-zork-press';
  if public.catalog_version() <> v1 then raise exception 'a no-change update moved the version'; end if;
  -- An upsert that changes nothing keeps the version (before-insert triggers still run for it).
  insert into public.exercises (id, name, nicknames, muscle_group, equipment, model_path, length_seconds)
    values ('t3-zork-row', 'Zork Row', '{}', 'Back', 'Cable', 'models/t3-zork-row.json', 4)
    on conflict (id) do update set name = excluded.name
    where (exercises.name) is distinct from (excluded.name);
  if public.catalog_version() <> v1 then raise exception 'a no-change upsert moved the version'; end if;

  -- A real change takes the next version, and only that row moves.
  update public.exercises set still_path = 'stills/t3-zork-press.webp' where id = 't3-zork-press';
  v2 := public.catalog_version();
  if v2 <> v1 + 1 then raise exception 'a real change should take version %, got %', v1 + 1, v2; end if;
  if (select version from public.exercises where id = 't3-zork-press') <> v2 then raise exception 'changed row has the wrong version'; end if;
  if (select version from public.exercises where id = 't3-zork-row') <> v1 then raise exception 'unchanged row moved'; end if;
  -- A second change in the same transaction keeps the same version.
  update public.exercises set preview_path = 'previews/t3-zork-press.mp4' where id = 't3-zork-press';
  if public.catalog_version() <> v2 then raise exception 'a second change in one transaction took a new version'; end if;

  -- catalog_changes gives only what changed after the version the app has.
  if (select count(*) from public.catalog_changes(v1) where id like 't3-%') <> 1 then raise exception 'changes since v1 should be one row'; end if;
  if (select count(*) from public.catalog_changes(v2) where id like 't3-%') <> 0 then raise exception 'changes since v2 should be empty'; end if;
  if (select count(*) from public.catalog_changes(0) where id like 't3-%') <> 2 then raise exception 'a fresh install should get both rows'; end if;

  -- A removed exercise reaches apps that already have it, but not a fresh install.
  update public.catalog_state set last_txid = null;
  update public.exercises set removed_at = now() where id = 't3-zork-row';
  v3 := public.catalog_version();
  if not exists (select 1 from public.catalog_changes(v2) where id = 't3-zork-row' and removed_at is not null) then
    raise exception 'removal not sent to apps';
  end if;
  if exists (select 1 from public.catalog_changes(0) where id = 't3-zork-row') then raise exception 'removed row sent to a fresh install'; end if;
  update public.exercises set removed_at = null where id = 't3-zork-row';

  -- A nickname change moves the version too.
  update public.catalog_state set last_txid = null;
  insert into public.muscle_group_nicknames (nickname, muscle_group) values ('zorkicep', 'Arms');
  if public.catalog_version() <> v3 + 1 then raise exception 'a nickname change should move the version'; end if;
  delete from public.muscle_group_nicknames where nickname = 'zorkicep';

  -- Bad values are refused.
  begin
    insert into public.exercises (id, name, muscle_group, equipment, model_path) values ('t3-bad', 'Bad', 'Neck', 'Barbell', 'm');
    raise exception 'expected failure: unknown muscle group accepted';
  exception when foreign_key_violation then null; end;
  begin
    insert into public.exercises (id, name, muscle_group, equipment, model_path) values ('T3 Bad', 'Bad', 'Chest', 'Barbell', 'm');
    raise exception 'expected failure: bad id accepted';
  exception when check_violation then null; end;
  begin
    insert into public.exercises (id, name, muscle_group, equipment, model_path) values ('t3-bad', 'Bad', 'Chest', 'Kettlebell', 'm');
    raise exception 'expected failure: unknown equipment accepted';
  exception when check_violation then null; end;
end $$;

-- Nobody deletes an exercise, not even the service role.
set local role service_role;
do $$ begin
  delete from public.exercises where id = 't3-zork-row';
  raise exception 'expected failure: delete allowed';
exception when raise_exception then
  if sqlerrm not like 'Exercises are never deleted%' then raise; end if;
end $$;
reset role;

-- Signed out (anon): reads everything, writes nothing.
set local role anon;
do $$ begin
  if (select count(*) from public.exercises where id like 't3-zork-%') <> 2 then raise exception 'anon cannot read exercises'; end if;
  if (select count(*) from public.muscle_groups) <> 9 then raise exception 'anon should see nine muscle groups'; end if;
  if not exists (select 1 from public.muscle_group_nicknames where nickname = 'pecs' and muscle_group = 'Chest') then raise exception 'anon cannot read nicknames'; end if;
  if public.catalog_version() is null then raise exception 'anon cannot read the version'; end if;
  if (select count(*) from public.catalog_changes(0) where id like 't3-%') <> 2 then raise exception 'anon cannot read changes'; end if;
  begin
    insert into public.exercises (id, name, muscle_group, equipment, model_path) values ('t3-anon', 'Anon', 'Chest', 'Barbell', 'm');
    raise exception 'expected failure: anon insert';
  exception when insufficient_privilege then null; end;
  begin
    update public.exercises set name = 'Hacked' where id = 't3-zork-press';
    raise exception 'expected failure: anon update';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.muscle_group_nicknames values ('hack', 'Chest');
    raise exception 'expected failure: anon nickname insert';
  exception when insufficient_privilege then null; end;
  begin
    update public.catalog_state set version = 0;
    raise exception 'expected failure: anon moved the version';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- Signed in: reads everything, writes nothing.
insert into auth.users (id, email) values ('30000000-0000-0000-0000-000000000001', 't3-a@example.com') on conflict do nothing;
select test_as('30000000-0000-0000-0000-000000000001');
do $$ begin
  if (select count(*) from public.exercises where id like 't3-zork-%') <> 2 then raise exception 'signed-in user cannot read exercises'; end if;
  begin
    insert into public.exercises (id, name, muscle_group, equipment, model_path) values ('t3-user', 'User', 'Chest', 'Barbell', 'm');
    raise exception 'expected failure: user insert';
  exception when insufficient_privilege then null; end;
  begin
    update public.exercises set name = 'Hacked' where id = 't3-zork-press';
    raise exception 'expected failure: user update';
  exception when insufficient_privilege then null; end;
  begin
    delete from public.muscle_group_nicknames where nickname = 'pecs';
    raise exception 'expected failure: user nickname delete';
  exception when insufficient_privilege then null; end;
  begin
    perform public.catalog_pending_version();
    raise exception 'expected failure: user called catalog_pending_version';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select set_config('request.jwt.claims', '{}', true);

-- Every table in this stream has row level security on.
do $$ begin
  if exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
              where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
                and c.relname in ('muscle_groups', 'catalog_state', 'exercises', 'muscle_group_nicknames', 'exercise_youtube_videos')) then
    raise exception 'a catalog table has row level security off';
  end if;
end $$;
