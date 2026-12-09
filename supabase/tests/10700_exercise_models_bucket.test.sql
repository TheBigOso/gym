-- GYM-241: the public exercise-models bucket. Anyone reads a model; nobody from the app adds, changes or deletes
-- one; the service uploads. Runs on the Storage stand-in in auth-stub.sql. Rolls back at the end.
\set ON_ERROR_STOP 1
\set A 'a1070000-0000-0000-0000-00000000000a'

create function pg_temp.ok(c boolean, label text) returns void language plpgsql as $$
begin if c is not true then raise exception 'FAILED: %', label; end if; end $$;
create function pg_temp.fails(stmt text, label text) returns void language plpgsql as $$
begin
  begin execute stmt; exception when others then return; end;
  raise exception 'FAILED: % (no error)', label;
end $$;
create function pg_temp.touched(stmt text) returns bigint language plpgsql as $$
declare n bigint; begin execute stmt; get diagnostics n = row_count; return n; end $$;
create function pg_temp.act_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  execute 'set local role authenticated';
end $$;
create function pg_temp.as_anon() returns void language plpgsql as $$
begin perform set_config('request.jwt.claims', '{"role": "anon"}', true); execute 'set local role anon'; end $$;
create function pg_temp.as_service() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  execute 'set local role service_role';
end $$;
create function pg_temp.as_db_owner() returns void language plpgsql as $$
begin perform set_config('request.jwt.claims', '', true); execute 'reset role'; end $$;

-- The bucket: public, 5 MB, glb only.
select pg_temp.ok((select public and file_size_limit = 5242880 and allowed_mime_types = array['model/gltf-binary']
                   from storage.buckets where id = 'exercise-models'), 'public bucket, 5 MB, model/gltf-binary only');

-- Running the migration again changes nothing and keeps one rule.
\ir ../migrations/10700_exercise_models_bucket.sql
select pg_temp.ok((select count(*) from storage.buckets where id = 'exercise-models') = 1, 'one bucket after a second run');
select pg_temp.ok((select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects'
                   and policyname like 'exercise_models%') = 1, 'only the read rule');
select pg_temp.ok((select cmd = 'SELECT' and roles @> array['anon', 'authenticated']::name[] from pg_policies
                   where policyname = 'exercise_models_read'), 'read rule is select for anon and authenticated');

-- The service uploads two models (with upsert, as the upload script does).
insert into auth.users (id, email) values (:'A', 'a10700@test.local');
select pg_temp.as_service();
insert into storage.objects (bucket_id, name, metadata)
values ('exercise-models', 'push-up/aaaaaaaaaaaa.glb', '{"size": 1400000, "mimetype": "model/gltf-binary"}'),
       ('exercise-models', 'pull-up/bbbbbbbbbbbb.glb', '{"size": 1372552, "mimetype": "model/gltf-binary"}');
insert into storage.objects (bucket_id, name, metadata)
values ('exercise-models', 'push-up/aaaaaaaaaaaa.glb', '{"size": 1400001, "mimetype": "model/gltf-binary"}')
on conflict (bucket_id, name) do update set metadata = excluded.metadata;
select pg_temp.ok((select (metadata ->> 'size')::int from storage.objects where name = 'push-up/aaaaaaaaaaaa.glb') = 1400001, 'service upsert');

-- Signed out: reads both, cannot add, change or delete.
select pg_temp.as_anon();
select pg_temp.ok((select count(*) from storage.objects where bucket_id = 'exercise-models') = 2, 'anon reads models');
select pg_temp.fails($s$insert into storage.objects (bucket_id, name) values ('exercise-models', 'x/cccccccccccc.glb')$s$, 'anon uploads');
select pg_temp.ok(pg_temp.touched($s$update storage.objects set metadata = '{}' where bucket_id = 'exercise-models'$s$) = 0, 'anon changes nothing');
select pg_temp.ok(pg_temp.touched($s$delete from storage.objects where bucket_id = 'exercise-models'$s$) = 0, 'anon deletes nothing');
select pg_temp.ok(pg_temp.touched($s$update storage.buckets set file_size_limit = 1 where id = 'exercise-models'$s$) = 0, 'anon changes the bucket');

-- Signed in: the same.
select pg_temp.act_as(:'A');
select pg_temp.ok((select count(*) from storage.objects where bucket_id = 'exercise-models') = 2, 'signed in reads models');
select pg_temp.fails($s$insert into storage.objects (bucket_id, name, owner) values ('exercise-models', 'x/cccccccccccc.glb', auth.uid())$s$, 'signed in uploads');
select pg_temp.fails(format('insert into storage.objects (bucket_id, name, owner) values (%L, %L, auth.uid())', 'exercise-models', :'A' || '/x.glb'),
                     'signed in uploads into a folder named after them');
select pg_temp.ok(pg_temp.touched($s$update storage.objects set name = 'push-up/dddddddddddd.glb' where name = 'push-up/aaaaaaaaaaaa.glb'$s$) = 0, 'signed in renames nothing');
select pg_temp.ok(pg_temp.touched($s$delete from storage.objects where bucket_id = 'exercise-models'$s$) = 0, 'signed in deletes nothing');
select pg_temp.ok(pg_temp.touched($s$update storage.buckets set public = false where id = 'exercise-models'$s$) = 0, 'signed in changes the bucket');

-- The read rule reaches only this bucket: an avatar or a progress photo is still not readable signed out.
select pg_temp.as_db_owner();
insert into storage.objects (bucket_id, name) values ('avatars', :'A' || '/aaaaaaaa-0000-0000-0000-000000000001.jpg');
select pg_temp.as_anon();
select pg_temp.ok((select count(*) from storage.objects where bucket_id <> 'exercise-models') = 0, 'anon reads no other bucket');

-- The service deletes (a model replaced by a new version).
select pg_temp.as_service();
select pg_temp.ok(pg_temp.touched($s$delete from storage.objects where name = 'pull-up/bbbbbbbbbbbb.glb'$s$) = 1, 'service deletes');
rollback;
