-- Server wave 1 fixes from validation: Delete account clears the person from other people's rows, and the no
-- argument delete_account() for the Rust service deletes only the caller and refuses direct API calls (9070).
-- Rolls back at the end.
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
\set A 'b9100000-0000-0000-0000-000000000001'
\set B 'b9100000-0000-0000-0000-000000000002'
\set C 'b9100000-0000-0000-0000-000000000003'

insert into auth.users (id, email) values (:'A', 'a@t9100.local'), (:'B', 'b@t9100.local'), (:'C', 'c@t9100.local');
select pg_temp.act_as(:'A'); select public.create_profile('Leaving') is not null;
select pg_temp.act_as(:'B'); select public.create_profile('Staying') is not null;
select pg_temp.act_as(:'C'); select public.create_profile('Thirdone') is not null;

-- Rows of B and of the app team that mention A.
select pg_temp.as_db_owner();
insert into public.notifications (user_id, kind, source_id, from_user_id) values (:'B', 'friend_request', gen_random_uuid(), :'A');
insert into public.exercise_youtube_videos (exercise_id, url, added_by, status, match_rating)
  values ('barbell-bench-press', 'https://www.youtube.com/watch?v=abcdefghijk', :'A', 'pending', 'needs_a_look');
insert into public.dev_tickets (number, title, created_by) values ('GYM-99100', 'from A', :'A');

select pg_temp.as_service();
select public.delete_account(:'A') as result \gset
select pg_temp.as_db_owner();
select pg_temp.ok((select count(*) = 1 and bool_and(from_user_id is null) from public.notifications where user_id = :'B'),
  'B''s notice stays, without A''s id');
select pg_temp.ok((select count(*) = 1 and bool_and(added_by is null) from public.exercise_youtube_videos where youtube_id = 'abcdefghijk'),
  'the link A added stays, without A''s id');
select pg_temp.ok((select created_by is null from public.dev_tickets where number = 'GYM-99100'), 'the ticket stays, without A''s id');
select pg_temp.ok(((:'result'::jsonb) -> 'cleared' ->> 'public.notifications.from_user_id')::int = 1, 'the report lists what was cleared');
-- Nothing anywhere still names A, before the login is deleted.
create function pg_temp.mentions(uid uuid) returns bigint language plpgsql as $$
declare t record; n bigint; total bigint := 0;
begin
  for t in select c.conrelid::regclass as tbl, a.attname as col from pg_constraint c
             join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
            where c.contype = 'f' and c.confrelid in ('auth.users'::regclass, 'public.profiles'::regclass)
  loop
    execute format('select count(*) from %s where %I = $1', t.tbl, t.col) into n using uid;
    total := total + n;
  end loop;
  return total;
end $$;
select pg_temp.ok(pg_temp.mentions(:'A') = 0, 'no row in any table points at A any more');
select pg_temp.ok(pg_temp.mentions(:'B') > 0, 'B is untouched');

-- ---------- delete_account() for the Rust service ----------
select pg_temp.ok(to_regprocedure('public.delete_account()') is not null, 'delete_account() with no arguments exists');
select pg_temp.as_anon();
select pg_temp.fails('select public.delete_account()', 'signed-out callers cannot run it');
-- Through the Supabase API (PostgREST logs in as authenticator): refused.
select pg_temp.as_db_owner();
do $$ begin
  if not exists (select from pg_roles where rolname = 'authenticator') then create role authenticator nologin; end if;
end $$;
grant authenticated to authenticator;
set session authorization authenticator;
select pg_temp.act_as(:'B');
select pg_temp.fails('select public.delete_account()', 'a direct API call cannot delete the account', 'use_service');
reset role;
reset session authorization;
-- The service's way: its own login, then `set local role authenticated` with B's claims.
select pg_temp.act_as(:'B');
select public.delete_account() as b_result \gset
select pg_temp.as_db_owner();
select pg_temp.ok((:'b_result'::jsonb) ->> 'account' = :'B', 'the service deletes the caller''s own account');
select pg_temp.ok((select count(*) = 0 from public.profiles where id = :'B'), 'B''s profile is gone');
select pg_temp.ok((select count(*) = 1 from public.profiles where id = :'C'), 'C stays');
select pg_temp.ok(jsonb_typeof((:'b_result'::jsonb) -> 'storage_files') = 'array', 'the service gets the files to delete');
select pg_temp.act_as(:'C');
select pg_temp.fails(format('select public.delete_account(%L)', :'C'), 'a user still cannot call delete_account(id)');

rollback;
