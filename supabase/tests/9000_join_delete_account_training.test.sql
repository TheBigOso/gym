-- Server wave 1 joining: Delete account (GYM-208) removes every training row of the person and leaves other people's.
-- Every training table is registered in private.account_data (9000). Rolls back at the end.
\set ON_ERROR_STOP 1
create function pg_temp.ok(c boolean, label text) returns void language plpgsql as $$
begin if c is not true then raise exception 'FAILED: %', label; end if; end $$;
create function pg_temp.fails(stmt text, label text, want_hint text default null) returns void language plpgsql as $$
declare h text; m text;
begin
  begin execute stmt;
  exception when others then
    get stacked diagnostics h = pg_exception_hint, m = message_text;
    if want_hint is not null and coalesce(h, '') <> want_hint then
      raise exception 'FAILED: % (wrong error: %, hint %)', label, m, h;
    end if;
    return;
  end;
  raise exception 'FAILED: % (no error)', label;
end $$;
create function pg_temp.act_as(uid uuid, aal text default 'aal1') returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', aal)::text, true);
  execute 'set local role authenticated';
end $$;
create function pg_temp.as_db_owner() returns void language plpgsql as $$
begin perform set_config('request.jwt.claims', '', true); execute 'reset role'; end $$;
create function pg_temp.as_service() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  execute 'set local role service_role';
end $$;
create function pg_temp.as_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';
end $$;
\set A 'b9000000-0000-0000-0000-000000000001'
\set B 'b9000000-0000-0000-0000-000000000002'

-- Every training table with a person column is registered, children before parents.
select pg_temp.ok((select count(*) = 7 from private.account_data where stream = 'training'), 'seven training tables registered');
select pg_temp.ok((select array_agg(table_name::text order by delete_order) from private.account_data where stream = 'training')
  = array['set_logs', 'session_exercises', 'workout_sessions', 'saved_workout_exercises', 'saved_workouts', 'favorites', 'starred_groups'],
  'training tables are deleted children first');

insert into auth.users (id, email) values (:'A', 'a9@test.local'), (:'B', 'b9@test.local');

-- A and B each log a workout, save it, star an exercise and a group.
create function pg_temp.fill(uid uuid, n integer) returns void language plpgsql as $$
declare s uuid := gen_random_uuid(); w uuid := gen_random_uuid();
begin
  perform pg_temp.act_as(uid);
  perform public.create_profile('Lifter' || n);
  insert into public.workout_sessions (id, status, day, started_at, finished_at)
    values (s, 'finished', current_date, now() - interval '1 hour', now());
  insert into public.session_exercises (session_id, exercise_id, position) values (s, 'barbell-bench-press', 0);
  insert into public.set_logs (id, session_id, exercise_id, set_number, weight, unit, reps, done, logged_at)
    values (gen_random_uuid(), s, 'barbell-bench-press', 1, 135, 'lb', 8, true, now()),
           (gen_random_uuid(), s, 'barbell-bench-press', 2, 135, 'lb', 8, true, now());
  insert into public.saved_workouts (id, name, saved_on, unit, source_session_id) values (w, 'Push', current_date, 'lb', s);
  insert into public.saved_workout_exercises (saved_workout_id, exercise_id, position, sets)
    values (w, 'barbell-bench-press', 0, '[{"weight": 135, "reps": 8}]');
  insert into public.favorites (exercise_id) values ('pull-up');
  insert into public.starred_groups (group_name) values ('Chest');
  perform pg_temp.as_db_owner();
end $$;
select pg_temp.fill(:'A', 1);
select pg_temp.fill(:'B', 2);

select pg_temp.as_service();
select public.delete_account(:'A') as result \gset
select pg_temp.ok(((:'result'::jsonb) -> 'deleted' ->> 'public.set_logs.user_id')::int = 2, 'A''s two sets went');
select pg_temp.ok(((:'result'::jsonb) -> 'deleted' ->> 'public.workout_sessions.user_id')::int = 1, 'A''s workout went');
select pg_temp.ok(((:'result'::jsonb) -> 'deleted' ->> 'public.saved_workouts.user_id')::int = 1, 'A''s saved workout went');
select pg_temp.ok(((:'result'::jsonb) -> 'deleted' ->> 'public.favorites.user_id')::int = 1, 'A''s star went');
select pg_temp.ok((select count(*) = 0 from public.account_rows_left(:'A')), 'no row of A is left in any registered table');

select pg_temp.as_db_owner();
select pg_temp.ok((select count(*) = 0 from public.set_logs where user_id = :'A'), 'no set of A left');
select pg_temp.ok((select count(*) = 0 from public.session_exercises where user_id = :'A'), 'no picked exercise of A left');
select pg_temp.ok((select count(*) = 0 from public.saved_workout_exercises where user_id = :'A'), 'no saved exercise of A left');
select pg_temp.ok((select count(*) = 0 from public.starred_groups where user_id = :'A'), 'no starred group of A left');
select pg_temp.ok((select count(*) = 2 from public.set_logs where user_id = :'B'), 'B''s sets stay');
select pg_temp.ok((select count(*) = 1 from public.workout_sessions where user_id = :'B'), 'B''s workout stays');
select pg_temp.ok((select count(*) = 1 from public.saved_workout_exercises where user_id = :'B'), 'B''s saved exercise stays');
select pg_temp.ok((select count(*) = 1 from public.favorites where user_id = :'B'), 'B''s star stays');

rollback;
