-- Server wave 1 joining: training rows name a real catalog exercise, and a held lift points at a real set (9010).
-- Also checks the catalog seed covers every exercise id the stream tests use. Rolls back at the end.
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
\set A 'b9010000-0000-0000-0000-000000000001'
\set S 'b9010000-0000-0000-0000-0000000005a1'
\set W 'b9010000-0000-0000-0000-00000000aaa1'

-- The keys exist and were checked over every row.
select pg_temp.ok((select count(*) = 5 from pg_constraint
  where conname in ('session_exercises_exercise_fk', 'set_logs_exercise_fk', 'saved_workout_exercises_exercise_fk',
                    'favorites_exercise_fk', 'lift_reviews_set_log_fk') and contype = 'f' and convalidated),
  'five joining keys exist and are validated');

-- The seed is loaded (db-test.sh loads it, as a real push does) and covers the ids the tests use.
select pg_temp.ok((select count(*) > 2800 from public.exercises), 'catalog seed is loaded');
select pg_temp.ok((select count(*) = 5 from public.exercises
  where id in ('barbell-bench-press', 'barbell-deadlift', 'pull-up', 'push-up', 'dumbbell-lateral-raise')),
  'seed covers every exercise id the training and social tests insert');

insert into auth.users (id, email) values (:'A', 'a9010@test.local');
select pg_temp.act_as(:'A');
insert into public.workout_sessions (id, status, day, started_at) values (:'S', 'in_progress', current_date, now());
insert into public.session_exercises (session_id, exercise_id, position) values (:'S', 'barbell-bench-press', 0);
insert into public.saved_workouts (id, saved_on, unit) values (:'W', current_date, 'lb');

-- A real exercise is accepted everywhere; a made-up one is refused everywhere (23503 foreign key).
select pg_temp.fails(format('insert into public.session_exercises (session_id, exercise_id, position) values (%L, %L, 1)', :'S', 'not-an-exercise'),
  'picked exercise must be in the catalog');
select pg_temp.fails(format('insert into public.set_logs (id, session_id, exercise_id, set_number, weight, unit, reps) values (gen_random_uuid(), %L, %L, 1, 100, %L, 5)', :'S', 'not-an-exercise', 'lb'),
  'set must name a catalog exercise');
select pg_temp.fails(format('insert into public.saved_workout_exercises (saved_workout_id, exercise_id, position, sets) values (%L, %L, 0, %L)', :'W', 'not-an-exercise', '[{"weight": 1, "reps": 1}]'),
  'saved exercise must be in the catalog');
select pg_temp.fails('insert into public.favorites (exercise_id) values (''not-an-exercise'')', 'star must name a catalog exercise');
insert into public.set_logs (id, session_id, exercise_id, set_number, weight, unit, reps, done, logged_at)
  values ('b9010000-0000-0000-0000-0000000005b1', :'S', 'barbell-bench-press', 1, 135, 'lb', 8, true, now());
insert into public.saved_workout_exercises (saved_workout_id, exercise_id, position, sets) values (:'W', 'pull-up', 0, '[{"weight": 0, "reps": 8}]');
insert into public.favorites (exercise_id) values ('pull-up');
select pg_temp.ok((select count(*) = 1 from public.favorites), 'a real exercise is accepted');

-- A held lift must point at a real set; when the set row goes, its review goes too.
select pg_temp.as_service();
select pg_temp.fails(format('insert into public.lift_reviews (set_log_id, user_id, exercise_id, reasons) values (gen_random_uuid(), %L, %L, %L)', :'A', 'barbell-bench-press', '{over_previous_best}'),
  'a review needs a real set');
insert into public.lift_reviews (set_log_id, user_id, exercise_id, reasons)
  values ('b9010000-0000-0000-0000-0000000005b1', :'A', 'barbell-bench-press', '{over_previous_best}');
delete from public.set_logs where id = 'b9010000-0000-0000-0000-0000000005b1';
select pg_temp.ok((select count(*) = 0 from public.lift_reviews where user_id = :'A'), 'the review goes with its set');

-- Exercises are never deleted, so the keys never block anything (the catalog refuses the delete itself).
select pg_temp.as_db_owner();
select pg_temp.fails('delete from public.exercises where id = ''pull-up''', 'an exercise in use cannot be deleted');

rollback;
