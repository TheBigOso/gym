-- Server wave 2, stream s5 (10300): dev_whoami, dev_tickets.client_id unique, the service writes tickets, the app
-- does not. Rolls back at the end.
\set ON_ERROR_STOP 1
create function pg_temp.ok(c boolean, label text) returns void language plpgsql as $$
begin if c is not true then raise exception 'FAILED: %', label; end if; end $$;
create function pg_temp.fails(stmt text, label text) returns void language plpgsql as $$
begin
  begin execute stmt;
  exception when others then return;
  end;
  raise exception 'FAILED: % (no error)', label;
end $$;
create function pg_temp.act_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal2')::text, true);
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
\set O 'c1030000-0000-0000-0000-00000000000f'
\set D 'c1030000-0000-0000-0000-000000000001'
\set P 'c1030000-0000-0000-0000-000000000002'

insert into auth.users (id, email) values (:'O', 'o@t10300.local'), (:'D', 'd@t10300.local'), (:'P', 'p@t10300.local');
select pg_temp.act_as(:'O'); select public.create_profile('Zdev Owner') is not null;
select pg_temp.act_as(:'D'); select public.create_profile('Zdev Developer') is not null;
select pg_temp.act_as(:'P'); select public.create_profile('Zdev Person') is not null;
select pg_temp.as_db_owner();
select set_config('app.owner_change', 'allow', true);
delete from public.account_roles where role = 'owner';
insert into public.account_roles (user_id, role) values (:'O', 'owner');
select set_config('app.owner_change', '', true);
insert into public.account_roles (user_id, role, granted_by) values (:'D', 'developer', :'O');

-- ---------- dev_whoami ----------
select pg_temp.act_as(:'O');
select pg_temp.ok((select is_developer and is_owner from public.dev_whoami()), 'the owner is a developer and the owner');
select pg_temp.act_as(:'D');
select pg_temp.ok((select is_developer and not is_owner from public.dev_whoami()), 'a developer is not the owner');
select pg_temp.act_as(:'P');
select pg_temp.ok((select not is_developer and not is_owner from public.dev_whoami()), 'a person with no role is neither');
select pg_temp.ok((select count(*) = 1 from public.dev_whoami()), 'always exactly one row');
select pg_temp.as_anon();
select pg_temp.fails('select * from public.dev_whoami()', 'signed-out callers cannot run dev_whoami');

-- ---------- the service writes tickets; client_id is unique ----------
select pg_temp.as_service();
insert into public.dev_tickets (number, title, kind, client_id, created_by, github_issue, github_url)
values ('GYM-910300', 'First', 'bug', 'c1030000-0000-0000-0000-0000000000a1', :'D', 41, 'https://github.com/o/r/issues/41');
select pg_temp.fails($$insert into public.dev_tickets (number, title, client_id)
  values ('GYM-910301', 'Again', 'c1030000-0000-0000-0000-0000000000a1')$$, 'the same client_id twice is refused');
insert into public.dev_tickets (number, title) values ('GYM-910302', 'No client id');
insert into public.dev_tickets (number, title) values ('GYM-910303', 'No client id either');
select pg_temp.ok((select count(*) = 2 from public.dev_tickets where client_id is null and number like 'GYM-91030%'),
  'older rows without a client_id do not clash');
select pg_temp.ok((select count(*) >= 0 from public.coach_usage), 'the service reads coach usage');

-- ---------- the app reads but never writes ----------
select pg_temp.act_as(:'D');
select pg_temp.ok((select github_url = 'https://github.com/o/r/issues/41' from public.dev_tickets where number = 'GYM-910300'),
  'a developer reads the ticket and its url');
select pg_temp.fails($$insert into public.dev_tickets (number, title) values ('GYM-910304', 'from the app')$$,
  'a developer cannot write tickets from the app');
select pg_temp.fails($$update public.dev_tickets set client_id = null where number = 'GYM-910300'$$,
  'a developer cannot change tickets from the app');
select pg_temp.act_as(:'P');
select pg_temp.ok((select count(*) = 0 from public.dev_tickets), 'a person with no role reads no tickets');

rollback;
