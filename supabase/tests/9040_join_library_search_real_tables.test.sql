-- Server wave 1 joining: library_search (catalog) against the real training tables (9040). Starred lists only live
-- stars; Recent lists only checked, live sets of a workout that is not removed, in the last 30 days; nobody else's
-- stars or sets count. Rolls back at the end.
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
\set L 'b9040000-0000-0000-0000-000000000001'
\set M 'b9040000-0000-0000-0000-000000000002'
\set S1 'b9040000-0000-0000-0000-0000000005a1'
\set S2 'b9040000-0000-0000-0000-0000000005a2'
\set S3 'b9040000-0000-0000-0000-0000000005a3'

insert into auth.users (id, email) values (:'L', 'l@t9040.local'), (:'M', 'm@t9040.local');

select pg_temp.act_as(:'L');
-- Stars: pull-up is starred; push-up was starred and then unstarred (row kept with deleted_at).
insert into public.favorites (exercise_id) values ('pull-up'), ('push-up');
update public.favorites set deleted_at = now() where exercise_id = 'push-up';
-- Workout 1 (finished yesterday): bench press checked (counts); deadlift checked but the set was removed;
-- the Anderson squat only planned, never checked.
insert into public.workout_sessions (id, status, day, started_at, finished_at)
  values (:'S1', 'finished', current_date - 1, now() - interval '25 hours', now() - interval '24 hours');
insert into public.session_exercises (session_id, exercise_id, position) values
  (:'S1', 'barbell-bench-press', 0), (:'S1', 'barbell-deadlift', 1), (:'S1', 'barbell-anderson-squat', 2);
insert into public.set_logs (id, session_id, exercise_id, set_number, weight, unit, reps, done, logged_at, deleted_at) values
  (gen_random_uuid(), :'S1', 'barbell-bench-press', 1, 135, 'lb', 8, true, now() - interval '24 hours', null),
  (gen_random_uuid(), :'S1', 'barbell-deadlift', 1, 225, 'lb', 5, true, now() - interval '24 hours', now()),
  (gen_random_uuid(), :'S1', 'barbell-anderson-squat', 1, 135, 'lb', 5, false, null, null);
-- Workout 2 was removed: its checked lateral raise does not count.
insert into public.workout_sessions (id, status, day, started_at, finished_at, deleted_at)
  values (:'S2', 'finished', current_date - 2, now() - interval '49 hours', now() - interval '48 hours', now());
insert into public.session_exercises (session_id, exercise_id, position) values (:'S2', 'dumbbell-lateral-raise', 0);
insert into public.set_logs (id, session_id, exercise_id, set_number, weight, unit, reps, done, logged_at)
  values (gen_random_uuid(), :'S2', 'dumbbell-lateral-raise', 1, 20, 'lb', 12, true, now() - interval '48 hours');
-- Workout 3 was 40 days ago: too old for Recent.
insert into public.workout_sessions (id, status, day, started_at, finished_at)
  values (:'S3', 'finished', current_date - 40, now() - interval '40 days', now() - interval '40 days' + interval '1 hour');
insert into public.session_exercises (session_id, exercise_id, position) values (:'S3', 'barbell-banded-hip-thrust', 0);
insert into public.set_logs (id, session_id, exercise_id, set_number, weight, unit, reps, done, logged_at)
  values (gen_random_uuid(), :'S3', 'barbell-banded-hip-thrust', 1, 95, 'lb', 10, true, now() - interval '40 days');

-- M stars and lifts other things; none of it may show for L.
select pg_temp.act_as(:'M');
insert into public.favorites (exercise_id) values ('barbell-deadlift');
insert into public.workout_sessions (id, status, day, started_at, finished_at)
  values ('b9040000-0000-0000-0000-0000000005b1', 'finished', current_date, now() - interval '1 hour', now());
insert into public.session_exercises (session_id, exercise_id, position) values ('b9040000-0000-0000-0000-0000000005b1', 'barbell-behind-the-back-shrug', 0);
insert into public.set_logs (id, session_id, exercise_id, set_number, weight, unit, reps, done, logged_at)
  values (gen_random_uuid(), 'b9040000-0000-0000-0000-0000000005b1', 'barbell-behind-the-back-shrug', 1, 135, 'lb', 10, true, now());

select pg_temp.act_as(:'L');
create temporary table r as select * from public.library_search('', null);
select pg_temp.ok((select array_agg(id order by id) = '{pull-up}' from r where section = 'starred'), 'Starred: only the live star');
select pg_temp.ok((select array_agg(id order by id) = '{barbell-bench-press}' from r where section = 'recent'), 'Recent: only the checked, live set of a live workout');
select pg_temp.ok((select last_done is not null from r where section = 'recent'), 'Recent carries when it was last done');
select pg_temp.ok((select count(*) = 6 from r where section = 'all' and id in
  ('push-up', 'barbell-deadlift', 'barbell-anderson-squat', 'dumbbell-lateral-raise', 'barbell-banded-hip-thrust', 'barbell-behind-the-back-shrug')),
  'unstarred, removed, planned, removed-workout, too old and other people''s exercises are listed under All');
select pg_temp.ok((select count(*) = count(distinct id) from r), 'each exercise is listed once');
-- A starred exercise that is also recent is listed only under Starred.
insert into public.favorites (exercise_id) values ('barbell-bench-press');
select pg_temp.ok((select array_agg(section) = '{starred}' from public.library_search('bench press', null) where id = 'barbell-bench-press'),
  'starred and recent: only under Starred');
-- Starring again clears deleted_at and the star is back.
update public.favorites set deleted_at = null where exercise_id = 'push-up';
select pg_temp.ok((select count(*) = 1 from public.library_search('push up', null) where id = 'push-up' and section = 'starred'), 'starring again shows it');
-- Signed out: no Starred, no Recent, the search still works.
select pg_temp.as_anon();
select pg_temp.ok((select count(*) = 0 from public.library_search('', null) where section <> 'all'), 'signed out: only All');
select pg_temp.ok((select count(*) > 0 from public.library_search('bench', null)), 'signed out: search still answers');

rollback;
