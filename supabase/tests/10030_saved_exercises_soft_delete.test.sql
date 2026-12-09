-- Server wave 2, stream s1: taking an exercise out of a saved workout through the sync (deleted_at on
-- saved_workout_exercises, for stream s8). Rolls back at the end.
\set ON_ERROR_STOP 1
\set A 'a1003000-0000-0000-0000-00000000000a'
\set B 'a1003000-0000-0000-0000-00000000000b'
\set W 'a1003000-0000-0000-0000-0000000000a1'

create function pg_temp.ok(c boolean, label text) returns void language plpgsql as $$
begin if c is not true then raise exception 'FAILED: %', label; end if; end $$;
create function pg_temp.touched(stmt text) returns bigint language plpgsql as $$
declare n bigint; begin execute stmt; get diagnostics n = row_count; return n; end $$;
create function pg_temp.act_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  execute 'set local role authenticated';
end $$;
create function pg_temp.as_db_owner() returns void language plpgsql as $$
begin perform set_config('request.jwt.claims', '', true); execute 'reset role'; end $$;

insert into auth.users (id, email) values (:'A', 'a10030@test.local'), (:'B', 'b10030@test.local');
select pg_temp.act_as(:'A');
insert into public.saved_workouts (id, name, saved_on, unit) values (:'W', 'Pull day', '2026-12-08', 'lb');
-- The sync's upsert (columns from sync/rules.ts plus deleted_at), as PostgREST sends it.
insert into public.saved_workout_exercises as x (saved_workout_id, exercise_id, user_id, position, sets, deleted_at) values
  (:'W', 'pull-up', :'A', 0, '[{"weight": 0, "reps": 8}]', null),
  (:'W', 'barbell-bench-press', :'A', 1, '[{"weight": 135, "reps": 8}]', null)
on conflict (saved_workout_id, exercise_id) do update set position = excluded.position, sets = excluded.sets,
  deleted_at = excluded.deleted_at;
select pg_temp.ok((select count(*) from public.saved_workout_exercises where deleted_at is null) = 2, 'two live exercises');

-- Taking one out: the app sends any time, the server keeps its own.
insert into public.saved_workout_exercises as x (saved_workout_id, exercise_id, user_id, position, sets, deleted_at)
values (:'W', 'pull-up', :'A', 0, '[{"weight": 0, "reps": 8}]', '2001-01-01Z')
on conflict (saved_workout_id, exercise_id) do update set deleted_at = excluded.deleted_at;
select pg_temp.ok((select deleted_at > now() - interval '1 minute' from public.saved_workout_exercises where exercise_id = 'pull-up'),
                  'server time, not the app''s');
select pg_temp.ok((select array_agg(exercise_id) from public.saved_workout_exercises where saved_workout_id = :'W' and deleted_at is null)
                  = array['barbell-bench-press'], 'one live exercise left');
select pg_temp.ok((select updated_at = now() from public.saved_workout_exercises where exercise_id = 'pull-up'),
                  'updated_at moves, so other devices pull the removal');
-- Sending the removal again keeps the first time.
update public.saved_workout_exercises set deleted_at = '2099-01-01Z', updated_at = updated_at where exercise_id = 'pull-up';
select pg_temp.ok((select deleted_at < '2099-01-01Z' from public.saved_workout_exercises where exercise_id = 'pull-up'), 'first time kept');
-- A new row sent already removed also gets the server time.
insert into public.saved_workout_exercises (saved_workout_id, exercise_id, position, sets, deleted_at)
values (:'W', 'push-up', 2, '[{"weight": 0, "reps": 15}]', '1999-01-01Z');
select pg_temp.ok((select deleted_at > now() - interval '1 minute' from public.saved_workout_exercises where exercise_id = 'push-up'),
                  'new removed row gets server time');

-- Putting it back.
update public.saved_workout_exercises set deleted_at = null where exercise_id = 'pull-up';
select pg_temp.ok((select deleted_at is null from public.saved_workout_exercises where exercise_id = 'pull-up'), 'put back');

-- B can neither see nor take out A's exercises.
select pg_temp.act_as(:'B');
select pg_temp.ok((select count(*) from public.saved_workout_exercises) = 0, 'B reads nothing of A');
select pg_temp.ok(pg_temp.touched(format('update public.saved_workout_exercises set deleted_at = now() where saved_workout_id = %L', :'W')) = 0,
                  'B takes nothing out');
select pg_temp.as_db_owner();
select pg_temp.ok((select count(*) from public.saved_workout_exercises where saved_workout_id = :'W' and deleted_at is null) = 2,
                  'A''s live exercises untouched by B');

-- The service sets any time it likes (no guard for server roles).
set local role service_role;
update public.saved_workout_exercises set deleted_at = '2026-12-01Z' where exercise_id = 'pull-up';
reset role;
select pg_temp.ok((select deleted_at = '2026-12-01Z' from public.saved_workout_exercises where exercise_id = 'pull-up'), 'service time kept');
select pg_temp.ok(has_column_privilege('authenticated', 'public.saved_workout_exercises', 'deleted_at', 'update'), 'update grant');
select pg_temp.ok(has_column_privilege('authenticated', 'public.saved_workout_exercises', 'deleted_at', 'insert'), 'insert grant');
select pg_temp.ok(not has_column_privilege('anon', 'public.saved_workout_exercises', 'deleted_at', 'select'), 'anon nothing');
rollback;
