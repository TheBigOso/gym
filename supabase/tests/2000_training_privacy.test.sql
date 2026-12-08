-- Training stream: one person can never read, change or add to another person's training rows,
-- and someone signed out reaches nothing. Fails by raising an exception.

create function pg_temp.ok(cond boolean, msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', msg; end if; end $$;
-- Runs a statement and returns how many rows it touched.
create function pg_temp.touched(stmt text) returns bigint language plpgsql as $$
declare n bigint; begin execute stmt; get diagnostics n = row_count; return n; end $$;
-- Runs a statement that must fail; returns the error code.
create function pg_temp.fails(stmt text, msg text) returns text language plpgsql as $$
begin
  begin execute stmt; exception when others then return sqlstate; end;
  raise exception 'FAIL (should have been refused): %', msg;
end $$;

insert into auth.users (id, email) values
  ('20000000-0000-0000-0000-00000000000a', 'a2000@test.local'),
  ('20000000-0000-0000-0000-00000000000b', 'b2000@test.local');

-- Person A logs a finished workout, stars an exercise and saves a workout, then removes another.
select test_as('20000000-0000-0000-0000-00000000000a');
insert into public.workout_sessions (id, status, day, name, groups, started_at, finished_at, note)
values ('20000000-0000-0000-0000-0000000005a1', 'finished', '2026-12-01', 'Push day', '{Chest}', '2026-12-01 17:00Z', '2026-12-01 18:00Z', 'private note');
insert into public.workout_sessions (id, status, day) values ('20000000-0000-0000-0000-0000000005a2', 'planned', '2026-12-02');
insert into public.session_exercises (session_id, exercise_id, position)
values ('20000000-0000-0000-0000-0000000005a1', 'barbell-bench-press', 0);
insert into public.set_logs (id, session_id, exercise_id, set_number, weight, unit, reps, done, logged_at) values
  ('20000000-0000-0000-0000-00000000a001', '20000000-0000-0000-0000-0000000005a1', 'barbell-bench-press', 1, 155, 'lb', 8, true, '2026-12-01 17:10Z'),
  ('20000000-0000-0000-0000-00000000a002', '20000000-0000-0000-0000-0000000005a1', 'barbell-bench-press', 2, 155, 'lb', 8, true, '2026-12-01 17:15Z');
insert into public.favorites (exercise_id) values ('barbell-bench-press');
insert into public.starred_groups (group_name) values ('Chest');
insert into public.saved_workouts (id, name, saved_on, unit, source_session_id)
values ('20000000-0000-0000-0000-00000000aaa1', 'Push day', '2026-12-01', 'lb', '20000000-0000-0000-0000-0000000005a1');
insert into public.saved_workout_exercises (saved_workout_id, exercise_id, position, sets)
values ('20000000-0000-0000-0000-00000000aaa1', 'barbell-bench-press', 0, '[{"weight": 155, "reps": 8}, {"weight": 155, "reps": 8}]');
insert into public.saved_workouts (id, name, saved_on, unit) values ('20000000-0000-0000-0000-00000000aaa2', 'Old', '2026-11-01', 'lb');
update public.saved_workouts set removed_at = now() where id = '20000000-0000-0000-0000-00000000aaa2';

select pg_temp.ok((select count(*) from public.workout_sessions) = 2, 'A sees her own 2 sessions');
select pg_temp.ok((select count(*) from public.set_logs) = 2, 'A sees her own 2 sets');
select pg_temp.ok((select count(*) from public.get_last_session('barbell-bench-press')) = 2, 'A gets her last session');
select pg_temp.ok((select count(*) from public.recently_removed_workouts()) = 1, 'A sees her removed workout');
reset role;

-- Person B reads nothing of A's, through tables, the view or any function.
select test_as('20000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select count(*) from public.workout_sessions) = 0, 'B reads no sessions of A');
select pg_temp.ok((select count(*) from public.session_exercises) = 0, 'B reads no picked exercises of A');
select pg_temp.ok((select count(*) from public.set_logs) = 0, 'B reads no sets of A');
select pg_temp.ok((select count(*) from public.favorites) = 0, 'B reads no starred exercises of A');
select pg_temp.ok((select count(*) from public.starred_groups) = 0, 'B reads no starred groups of A');
select pg_temp.ok((select count(*) from public.saved_workouts) = 0, 'B reads no saved workouts of A');
select pg_temp.ok((select count(*) from public.saved_workout_exercises) = 0, 'B reads no saved exercises of A');
select pg_temp.ok((select count(*) from public.training_done_sets) = 0, 'B reads no done sets of A through the view');
select pg_temp.ok((select count(*) from public.get_last_session('barbell-bench-press')) = 0, 'B gets no last session from A');
select pg_temp.ok((select count(*) from public.compare_with_last('20000000-0000-0000-0000-0000000005a1')) = 0, 'B cannot compare A''s workout');
select pg_temp.ok((select count(*) from public.stats_exercise('barbell-bench-press', null, 'lb', '2026-12-08')) = 0, 'B gets no exercise stats from A');
select pg_temp.ok((select count(*) from public.stats_total(null, 'lb', '2026-12-08')) = 0, 'B gets no total stats from A');
select pg_temp.ok((select count(*) from public.stats_total_exercises(null, 'lb', '2026-12-08')) = 0, 'B gets no exercise bars from A');
select pg_temp.ok((select count(*) from public.stats_exercise_periods('barbell-bench-press', 'month', 'lb')) = 0, 'B gets no periods from A');
select pg_temp.ok((select sum(moved) from public.weight_moved_by_range('lb', '2026-12-08')) = 0, 'B gets no weight moved from A');
select pg_temp.ok((select count(*) from public.set_records('20000000-0000-0000-0000-00000000a002')) = 0, 'B gets no records from A''s set');
select pg_temp.ok((select count(*) from public.recently_removed_workouts()) = 0, 'B sees no removed workouts of A');

-- B cannot change or delete A's rows (nothing is touched) or restore A's removed workout.
select pg_temp.ok(pg_temp.touched($$update public.workout_sessions set name = 'mine' where id = '20000000-0000-0000-0000-0000000005a1'$$) = 0, 'B cannot rename A''s session');
select pg_temp.ok(pg_temp.touched($$update public.set_logs set weight = 1 where session_id = '20000000-0000-0000-0000-0000000005a1'$$) = 0, 'B cannot change A''s sets');
select pg_temp.ok(pg_temp.touched($$delete from public.set_logs where session_id = '20000000-0000-0000-0000-0000000005a1'$$) = 0, 'B cannot delete A''s sets');
select pg_temp.ok(pg_temp.touched($$delete from public.workout_sessions where id = '20000000-0000-0000-0000-0000000005a1'$$) = 0, 'B cannot delete A''s session');
select pg_temp.ok(pg_temp.touched($$update public.saved_workouts set name = 'mine' where id = '20000000-0000-0000-0000-00000000aaa1'$$) = 0, 'B cannot rename A''s saved workout');
select pg_temp.ok(pg_temp.touched($$delete from public.favorites$$) = 0, 'B cannot delete A''s starred exercises');
select pg_temp.ok(pg_temp.touched($$delete from public.starred_groups$$) = 0, 'B cannot delete A''s starred groups');
select pg_temp.fails($$select public.restore_saved_workout('20000000-0000-0000-0000-00000000aaa2')$$, 'B restores A''s removed workout');

-- B cannot write rows as A, or hang rows on A's session or saved workout.
select pg_temp.fails($$insert into public.workout_sessions (user_id, day) values ('20000000-0000-0000-0000-00000000000a', '2026-12-03')$$, 'B adds a session as A');
select pg_temp.fails($$insert into public.favorites (user_id, exercise_id) values ('20000000-0000-0000-0000-00000000000a', 'pull-up')$$, 'B stars an exercise as A');
select pg_temp.fails($$insert into public.starred_groups (user_id, group_name) values ('20000000-0000-0000-0000-00000000000a', 'Back')$$, 'B stars a group as A');
select pg_temp.fails($$insert into public.session_exercises (session_id, exercise_id, position) values ('20000000-0000-0000-0000-0000000005a1', 'pull-up', 1)$$, 'B adds an exercise to A''s session');
select pg_temp.fails($$insert into public.set_logs (id, session_id, exercise_id, set_number, unit, reps) values (gen_random_uuid(), '20000000-0000-0000-0000-0000000005a1', 'barbell-bench-press', 3, 'lb', 5)$$, 'B adds a set to A''s session');
select pg_temp.fails($$insert into public.saved_workout_exercises (saved_workout_id, exercise_id, position, sets) values ('20000000-0000-0000-0000-00000000aaa1', 'pull-up', 1, '[{"weight": 0, "reps": 5}]')$$, 'B adds an exercise to A''s saved workout');
-- B cannot hand his own session to A.
insert into public.workout_sessions (id, day) values ('20000000-0000-0000-0000-0000000005b1', '2026-12-03');
select pg_temp.fails($$update public.workout_sessions set user_id = '20000000-0000-0000-0000-00000000000a' where id = '20000000-0000-0000-0000-0000000005b1'$$, 'B gives his session to A');
reset role;

-- Someone signed out reads and writes nothing.
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);
select pg_temp.fails($$select count(*) from public.workout_sessions$$, 'signed out reads sessions');
select pg_temp.fails($$select count(*) from public.set_logs$$, 'signed out reads sets');
select pg_temp.fails($$select count(*) from public.saved_workouts$$, 'signed out reads saved workouts');
select pg_temp.fails($$select count(*) from public.favorites$$, 'signed out reads starred exercises');
select pg_temp.fails($$select count(*) from public.starred_groups$$, 'signed out reads starred groups');
select pg_temp.fails($$select * from public.get_last_session('barbell-bench-press')$$, 'signed out calls get_last_session');
select pg_temp.fails($$insert into public.workout_sessions (day) values ('2026-12-03')$$, 'signed out adds a session');
reset role;

-- A still has everything, untouched.
select pg_temp.ok((select name from public.workout_sessions where id = '20000000-0000-0000-0000-0000000005a1') = 'Push day', 'A''s session name unchanged');
select pg_temp.ok((select count(*) from public.favorites where user_id = '20000000-0000-0000-0000-00000000000a') = 1, 'A''s star unchanged');
select pg_temp.ok((select count(*) from public.set_logs where user_id = '20000000-0000-0000-0000-00000000000a' and weight = 155) = 2, 'A''s sets unchanged');
select pg_temp.ok((select user_id from public.workout_sessions where id = '20000000-0000-0000-0000-0000000005b1') = '20000000-0000-0000-0000-00000000000b', 'B''s session still his');
