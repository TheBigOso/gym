-- Server wave 1 fixes from validation: set times stay honest (9090), records come only from the server (9090), and
-- the Photos switch hides posted comparisons at once (9060). Rolls back at the end.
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
\set A 'b9110000-0000-0000-0000-000000000001'
\set F 'b9110000-0000-0000-0000-000000000002'
\set S 'b9110000-0000-0000-0000-0000000005a1'

insert into auth.users (id, email) values (:'A', 'a@t9110.local'), (:'F', 'f@t9110.local');

-- ---------- logged_at ----------
select pg_temp.act_as(:'A');
insert into public.workout_sessions (id, status, day, started_at) values (:'S', 'in_progress', current_date, now() - interval '2 hours');
insert into public.session_exercises (session_id, exercise_id, position) values (:'S', 'barbell-bench-press', 0);
-- Inside the window: accepted, including a set synced late (lifted an hour ago).
insert into public.set_logs (id, session_id, exercise_id, set_number, weight, unit, reps, done, logged_at)
  values ('b9110000-0000-0000-0000-00000000a001', :'S', 'barbell-bench-press', 1, 135, 'lb', 8, true, now() - interval '1 hour');
-- Checked with no time: the server fills now().
insert into public.set_logs (id, session_id, exercise_id, set_number, weight, unit, reps, done)
  values ('b9110000-0000-0000-0000-00000000a002', :'S', 'barbell-bench-press', 2, 135, 'lb', 8, true);
select pg_temp.ok((select logged_at is not null from public.set_logs where id = 'b9110000-0000-0000-0000-00000000a002'), 'empty time filled');
-- Outside the window: refused.
select pg_temp.fails(format('insert into public.set_logs (id, session_id, exercise_id, set_number, weight, unit, reps, done, logged_at) values (gen_random_uuid(), %L, %L, 3, 135, %L, 8, true, now() + interval ''1 hour'')', :'S', 'barbell-bench-press', 'lb'),
  'a set time in the future is refused', 'logged_at_future');
select pg_temp.fails(format('insert into public.set_logs (id, session_id, exercise_id, set_number, weight, unit, reps, done, logged_at) values (gen_random_uuid(), %L, %L, 3, 135, %L, 8, true, now() - interval ''3 days'')', :'S', 'barbell-bench-press', 'lb'),
  'a set time long before the workout is refused', 'logged_at_too_early');
-- A checked set keeps its time.
select pg_temp.fails('update public.set_logs set logged_at = now() - interval ''30 minutes'' where id = ''b9110000-0000-0000-0000-00000000a001''',
  'a checked set''s time cannot be rewritten', 'logged_at_fixed');
-- Other edits to a checked set still work, and keep the time.
update public.set_logs set reps = 9 where id = 'b9110000-0000-0000-0000-00000000a001';
select pg_temp.ok((select reps = 9 from public.set_logs where id = 'b9110000-0000-0000-0000-00000000a001'), 'other edits still work');
-- Uncheck, then check again: a new time inside the window is fine; outside is not.
update public.set_logs set done = false, logged_at = null where id = 'b9110000-0000-0000-0000-00000000a001';
update public.set_logs set done = true, logged_at = now() - interval '5 minutes' where id = 'b9110000-0000-0000-0000-00000000a001';
select pg_temp.ok((select done from public.set_logs where id = 'b9110000-0000-0000-0000-00000000a001'), 're-checked with a new time');
update public.set_logs set done = false where id = 'b9110000-0000-0000-0000-00000000a002';
select pg_temp.fails('update public.set_logs set done = true, logged_at = now() + interval ''2 days'' where id = ''b9110000-0000-0000-0000-00000000a002''',
  're-check with a future time is refused', 'logged_at_future');
-- The server is not limited (for example correcting a time).
select pg_temp.as_service();
update public.set_logs set logged_at = now() - interval '90 minutes' where id = 'b9110000-0000-0000-0000-00000000a001';
select pg_temp.ok((select logged_at < now() - interval '80 minutes' from public.set_logs where id = 'b9110000-0000-0000-0000-00000000a001'), 'the server may correct a time');

-- ---------- Record posts ----------
select pg_temp.act_as(:'A');
select pg_temp.fails('insert into public.activity_posts (kind, payload) values (''record'', ''{}'')', 'a person cannot post a record');
insert into public.activity_posts (kind, payload) values ('workout', '{"title": "Push"}');
select pg_temp.as_service();
insert into public.activity_posts (user_id, kind, payload) values (:'A', 'record', '{"lift": "135 lb for 9"}');
select pg_temp.ok((select count(*) = 2 from public.activity_posts where user_id = :'A'), 'the server posts the record; the person posts the workout');
-- A cannot turn their workout post into a record either.
select pg_temp.act_as(:'A');
select pg_temp.fails('update public.activity_posts set kind = ''record'' where kind = ''workout''', 'a post cannot be changed into a record');

-- ---------- Photos switch ----------
select pg_temp.as_db_owner();
insert into public.friendships (requester_id, addressee_id, status, responded_at) values (:'A', :'F', 'accepted', now());
insert into public.progress_photos (id, user_id, pose, storage_path, taken_on) values
  ('b9110000-0000-0000-0000-0000000000b1', :'A', 'front', :'A' || '/1.jpg', current_date - 30),
  ('b9110000-0000-0000-0000-0000000000b2', :'A', 'front', :'A' || '/2.jpg', current_date);
insert into public.photo_comparison_posts (id, user_id, pose, last_photo_id, today_photo_id, last_taken_on, today_taken_on)
  values ('b9110000-0000-0000-0000-0000000000c1', :'A', 'front', 'b9110000-0000-0000-0000-0000000000b1', 'b9110000-0000-0000-0000-0000000000b2', current_date - 30, current_date);
create function pg_temp.friend_sees() returns bigint language plpgsql as $$
begin
  perform pg_temp.act_as('b9110000-0000-0000-0000-000000000002');
  return (select count(*) from public.photo_comparison_posts) + (select count(*) from public.activity_feed() where kind = 'photos');
end $$;
select pg_temp.ok(pg_temp.friend_sees() = 0, 'photos off by default: friend sees no post');
select pg_temp.act_as(:'A'); insert into public.sharing_settings (photos) values (true);
select pg_temp.ok(pg_temp.friend_sees() = 2, 'photos on: friend sees the post in the table and the feed');
select pg_temp.act_as(:'A'); update public.sharing_settings set photos = false;
select pg_temp.ok(pg_temp.friend_sees() = 0, 'photos off again: hidden at once');
select pg_temp.as_service();
select pg_temp.ok((select count(*) = 0 from public.photo_post_paths(:'F', 'b9110000-0000-0000-0000-0000000000c1')), 'and no signed links');
select pg_temp.ok((select count(*) = 1 from public.photo_post_paths(:'A', 'b9110000-0000-0000-0000-0000000000c1')), 'the owner still gets them');

rollback;
