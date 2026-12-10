-- GYM-244: the claim table for reply pushes (GYM-136), and the push token rules the app relies on at sign in and
-- sign out. Nobody in the app reads or writes notification_pushes; the service does. Rolls back at the end.
\set ON_ERROR_STOP 1
\set A 'a1080000-0000-0000-0000-00000000000a'
\set B 'a1080000-0000-0000-0000-00000000000b'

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

insert into auth.users (id, email) values (:'A', 'a10800@test.local'), (:'B', 'b10800@test.local');
select pg_temp.act_as(:'A'); select public.create_profile('Pusha', 'UTC') is not null;
select pg_temp.act_as(:'B'); select public.create_profile('Pushb', 'UTC') is not null;

-- The table: row level security on, no policy, nothing granted to the app.
select pg_temp.as_db_owner();
select pg_temp.ok((select relrowsecurity from pg_class where oid = 'public.notification_pushes'::regclass), 'row level security on');
select pg_temp.ok(not exists (select 1 from pg_policies where tablename = 'notification_pushes'), 'no policy');
select pg_temp.ok(not has_table_privilege('authenticated', 'public.notification_pushes', 'select'), 'signed-in people cannot read');
select pg_temp.ok(not has_table_privilege('anon', 'public.notification_pushes', 'select'), 'visitors cannot read');

-- B replies to A's comment: the database makes one notice for A (4050 trigger).
select pg_temp.act_as(:'A');
insert into public.exercise_comments (id, exercise_id, body)
values ('a1080000-0000-0000-0000-0000000000c1', 'barbell-bench-press', 'Is my arch too big?');
select pg_temp.act_as(:'B');
insert into public.exercise_comments (id, exercise_id, parent_comment_id, body)
values ('a1080000-0000-0000-0000-0000000000c2', 'barbell-bench-press', 'a1080000-0000-0000-0000-0000000000c1', 'Looks fine');
select pg_temp.as_db_owner();
select pg_temp.ok((select count(*) from public.notifications where user_id = :'A' and kind = 'comment_reply') = 1, 'one reply notice');

-- The service claims it once; a second claim is a no-op.
select pg_temp.as_service();
select pg_temp.ok(pg_temp.touched($s$insert into public.notification_pushes (notification_id)
  select id from public.notifications where kind = 'comment_reply' and source_id = 'a1080000-0000-0000-0000-0000000000c2'
  on conflict do nothing$s$) = 1, 'service claims');
select pg_temp.ok(pg_temp.touched($s$insert into public.notification_pushes (notification_id)
  select id from public.notifications where kind = 'comment_reply' and source_id = 'a1080000-0000-0000-0000-0000000000c2'
  on conflict do nothing$s$) = 0, 'second claim does nothing');

-- Neither person sees, adds or removes claims.
select pg_temp.act_as(:'A');
select pg_temp.fails('select * from public.notification_pushes', 'A cannot read claims');
select pg_temp.fails($s$insert into public.notification_pushes (notification_id)
  select id from public.notifications limit 1$s$, 'A cannot claim');
select pg_temp.fails('delete from public.notification_pushes', 'A cannot remove claims');
select pg_temp.as_anon();
select pg_temp.fails('select * from public.notification_pushes', 'visitors cannot read claims');

-- A deletes the notice in the app: its claim goes with it.
select pg_temp.act_as(:'A');
select pg_temp.ok(pg_temp.touched('delete from public.notifications where user_id = auth.uid()') = 1, 'A deletes own notice');
select pg_temp.as_service();
select pg_temp.ok((select count(*) from public.notification_pushes) = 0, 'claim removed with the notice');

-- Sign in registers the phone; signing in as B on the same phone moves it; sign out removes only your own.
select pg_temp.act_as(:'A');
select public.register_push_token('ExponentPushToken[t10800]', 'ios');
select pg_temp.ok((select count(*) from public.push_tokens where token = 'ExponentPushToken[t10800]') = 1, 'A registered');
select pg_temp.act_as(:'B');
select public.register_push_token('ExponentPushToken[t10800]', 'android');
select pg_temp.act_as(:'A');
select pg_temp.ok((select count(*) from public.push_tokens) = 0, 'moved away from A: A sees none');
select pg_temp.ok(pg_temp.touched($s$delete from public.push_tokens where token = 'ExponentPushToken[t10800]'$s$) = 0, 'A cannot remove B''s token');
select pg_temp.act_as(:'B');
select pg_temp.ok((select platform from public.push_tokens where token = 'ExponentPushToken[t10800]') = 'android', 'B owns it now');
select pg_temp.ok(pg_temp.touched($s$delete from public.push_tokens where token = 'ExponentPushToken[t10800]'$s$) = 1, 'B signs out: token gone');
select pg_temp.as_anon();
select pg_temp.fails($s$select public.register_push_token('ExponentPushToken[x]', 'ios')$s$, 'visitors cannot register');
rollback;
