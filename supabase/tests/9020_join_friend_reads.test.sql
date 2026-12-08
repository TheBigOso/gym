-- Server wave 1 joining: friends see a person's training only through the person's own switches (GYM-20, 9020).
-- Sharing is off by default. "Workouts done (dates and exercises)" opens friend_workouts; "Stats (weights, reps)"
-- opens checked, live, not-held sets. Strangers, pending requests, blocked friends and signed-out callers never see
-- anything, notes never leave, friends never change anything, and nobody's own stats mix in a friend's sets.
-- People: A (shares), F (friend), S (stranger), P (asked A, not accepted), K (friend A blocked). Rolls back at the end.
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
\set A 'b9020000-0000-0000-0000-00000000000a'
\set F 'b9020000-0000-0000-0000-00000000000f'
\set S 'b9020000-0000-0000-0000-000000000005'
\set P 'b9020000-0000-0000-0000-00000000000b'
\set K 'b9020000-0000-0000-0000-00000000000c'
\set AS 'b9020000-0000-0000-0000-0000000005a1'
\set AP 'b9020000-0000-0000-0000-0000000005a2'
\set FS 'b9020000-0000-0000-0000-0000000005f1'

insert into auth.users (id, email) values (:'A', 'a@t9020.local'), (:'F', 'f@t9020.local'), (:'S', 's@t9020.local'),
  (:'P', 'p@t9020.local'), (:'K', 'k@t9020.local');
insert into public.friendships (requester_id, addressee_id, status, responded_at) values
  (:'A', :'F', 'accepted', now()), (:'P', :'A', 'requested', null), (:'K', :'A', 'accepted', now());
insert into public.blocks (blocker_id, blocked_id) values (:'A', :'K');

-- A's finished workout with private notes, and today's planned picks.
select pg_temp.act_as(:'A');
insert into public.workout_sessions (id, status, day, name, groups, started_at, finished_at, note)
  values (:'AS', 'finished', current_date - 1, 'Leg day', '{Legs}', now() - interval '25 hours', now() - interval '24 hours', 'private note A');
insert into public.session_exercises (session_id, exercise_id, position, note, swapped_out) values
  (:'AS', 'barbell-deadlift', 0, 'private exercise note', false),
  (:'AS', 'pull-up', 1, '', true);
insert into public.set_logs (id, session_id, exercise_id, set_number, weight, unit, reps, done, logged_at, deleted_at) values
  ('b9020000-0000-0000-0000-00000000a001', :'AS', 'barbell-deadlift', 1, 315, 'lb', 5, true, now() - interval '24 hours', null),
  ('b9020000-0000-0000-0000-00000000a002', :'AS', 'barbell-deadlift', 2, 315, 'lb', 5, true, now() - interval '24 hours', now()),
  ('b9020000-0000-0000-0000-00000000a003', :'AS', 'barbell-deadlift', 3, 315, 'lb', 5, false, null, null);
insert into public.workout_sessions (id, status, day) values (:'AP', 'planned', current_date);
insert into public.session_exercises (session_id, exercise_id, position) values (:'AP', 'push-up', 0);
-- A lift held for review (the server sets the flag).
select pg_temp.as_db_owner();
insert into public.set_logs (id, user_id, session_id, exercise_id, set_number, weight, unit, reps, done, logged_at, held_for_review)
  values ('b9020000-0000-0000-0000-00000000a004', :'A', :'AS', 'barbell-deadlift', 4, 405, 'lb', 5, true, now() - interval '24 hours', true);

-- F has a workout of their own (bench press).
select pg_temp.act_as(:'F');
insert into public.workout_sessions (id, status, day, started_at, finished_at)
  values (:'FS', 'finished', current_date, now() - interval '1 hour', now());
insert into public.session_exercises (session_id, exercise_id, position) values (:'FS', 'barbell-bench-press', 0);
insert into public.set_logs (id, session_id, exercise_id, set_number, weight, unit, reps, done, logged_at)
  values ('b9020000-0000-0000-0000-00000000f001', :'FS', 'barbell-bench-press', 1, 185, 'lb', 5, true, now());

-- Counts what one person sees of A.
create function pg_temp.sees(viewer uuid) returns table (sets bigint, workouts bigint, sessions bigint, picks bigint)
language plpgsql as $$
begin
  perform pg_temp.act_as(viewer);
  return query select
    (select count(*) from public.set_logs where user_id = 'b9020000-0000-0000-0000-00000000000a'),
    (select count(*) from public.friend_workouts('b9020000-0000-0000-0000-00000000000a', null)),
    (select count(*) from public.workout_sessions where user_id = 'b9020000-0000-0000-0000-00000000000a'),
    (select count(*) from public.session_exercises where user_id = 'b9020000-0000-0000-0000-00000000000a');
end $$;

-- ---------- Off by default: nobody sees anything ----------
select pg_temp.ok((select (sets, workouts, sessions, picks) = (0, 0, 0, 0) from pg_temp.sees(:'F')), 'friend sees nothing while sharing is off');
select pg_temp.ok((select (sets, workouts, sessions, picks) = (0, 0, 0, 0) from pg_temp.sees(:'S')), 'stranger sees nothing');

-- ---------- A turns on Workouts done only ----------
select pg_temp.act_as(:'A');
insert into public.sharing_settings (workouts) values (true);
select pg_temp.ok((select (sets, workouts, sessions, picks) = (0, 1, 0, 0) from pg_temp.sees(:'F')), 'workouts on: friend gets the workout list, no sets, no table rows');
select pg_temp.act_as(:'F');
select pg_temp.ok((select day = current_date - 1 and name = 'Leg day' and groups = '{Legs}' and status = 'finished'
                     and exercises = '{barbell-deadlift}'
                   from public.friend_workouts(:'A')), 'friend gets day, name, groups and exercises (swapped out without sets left out)');
select pg_temp.ok((select not ('note' = any (proargnames)) from pg_proc where proname = 'friend_workouts'), 'friend_workouts has no note column');
select pg_temp.ok((select count(*) = 0 from public.friend_workouts(:'A') w where w.id = :'AP'), 'planned picks are not shown');

-- ---------- A turns on Stats too ----------
select pg_temp.act_as(:'A');
update public.sharing_settings set stats = true;
select pg_temp.ok((select (sets, workouts, sessions, picks) = (1, 1, 0, 0) from pg_temp.sees(:'F')), 'stats on: friend reads one set');
select pg_temp.act_as(:'F');
select pg_temp.ok((select id = 'b9020000-0000-0000-0000-00000000a001' and weight = 315 and reps = 5 from public.set_logs where user_id = :'A'),
  'the one set is the checked, live, not-held one (removed, planned and held rows stay hidden)');

-- Friends never change anything.
update public.set_logs set weight = 1 where user_id = :'A';
delete from public.set_logs where user_id = :'A';
select pg_temp.fails(format('insert into public.set_logs (id, user_id, session_id, exercise_id, set_number, weight, unit, reps) values (gen_random_uuid(), %L, %L, %L, 9, 1, %L, 1)', :'A', :'AS', 'barbell-deadlift', 'lb'),
  'friend cannot add a set as A');
select pg_temp.as_db_owner();
select pg_temp.ok((select count(*) = 4 and min(weight) = 315 from public.set_logs where user_id = :'A'), 'friend changed and deleted nothing');

-- Everyone else still sees nothing.
select pg_temp.ok((select (sets, workouts, sessions, picks) = (0, 0, 0, 0) from pg_temp.sees(:'S')), 'stranger still sees nothing');
select pg_temp.ok((select (sets, workouts, sessions, picks) = (0, 0, 0, 0) from pg_temp.sees(:'P')), 'a pending request sees nothing');
select pg_temp.ok((select (sets, workouts, sessions, picks) = (0, 0, 0, 0) from pg_temp.sees(:'K')), 'a blocked friend sees nothing');
select pg_temp.as_anon();
select pg_temp.fails('select count(*) from public.set_logs', 'signed-out callers cannot read sets');
select pg_temp.fails(format('select * from public.friend_workouts(%L)', :'A'), 'signed-out callers cannot call friend_workouts');

-- ---------- A friend's own stats never mix in A's shared sets ----------
select pg_temp.act_as(:'F');
select pg_temp.ok((select count(*) = 1 and bool_and(user_id = :'F') from public.training_done_sets), 'F''s done sets are F''s only');
select pg_temp.ok((select count(*) = 0 from public.get_last_session('barbell-deadlift')), 'F''s Last time for deadlift is empty (A''s sets are not F''s)');
select pg_temp.ok((select count(*) = 0 from public.library_search('', null) where section = 'recent' and id = 'barbell-deadlift'),
  'F''s Recent list has no exercise only A did');
select pg_temp.ok((select count(*) = 1 from public.library_search('', null) where section = 'recent' and id = 'barbell-bench-press'),
  'F''s Recent list has F''s own exercise');
-- And A's own view is whole.
select pg_temp.act_as(:'A');
select pg_temp.ok((select count(*) = 4 from public.set_logs), 'A reads all four of A''s own set rows');
select pg_temp.ok((select count(*) = 2 from public.training_done_sets), 'A''s done sets: the live one and the held one');

-- ---------- Turning it off hides everything again at once ----------
update public.sharing_settings set workouts = false, stats = false;
select pg_temp.ok((select (sets, workouts, sessions, picks) = (0, 0, 0, 0) from pg_temp.sees(:'F')), 'switches off: friend sees nothing again');
-- Removing the friend does the same.
select pg_temp.act_as(:'A');
update public.sharing_settings set workouts = true, stats = true;
select public.remove_friend(:'F');
select pg_temp.ok((select (sets, workouts, sessions, picks) = (0, 0, 0, 0) from pg_temp.sees(:'F')), 'after Remove friend: sees nothing');

rollback;
