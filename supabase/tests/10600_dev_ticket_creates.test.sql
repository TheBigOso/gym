-- Wave 3 fixes (10600): dev_ticket_creates is written and read by the service only. Rolls back at the end.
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
\set O 'c1060000-0000-0000-0000-00000000000f'
\set D 'c1060000-0000-0000-0000-000000000001'

insert into auth.users (id, email) values (:'O', 'o@t10600.local'), (:'D', 'd@t10600.local');
select pg_temp.act_as(:'O'); select public.create_profile('Zsix Owner') is not null;
select pg_temp.act_as(:'D'); select public.create_profile('Zsix Developer') is not null;
select pg_temp.as_db_owner();
select set_config('app.owner_change', 'allow', true);
delete from public.account_roles where role = 'owner';
insert into public.account_roles (user_id, role) values (:'O', 'owner');
select set_config('app.owner_change', '', true);
insert into public.account_roles (user_id, role, granted_by) values (:'D', 'developer', :'O');

-- ---------- the service reserves, then fills in ----------
select pg_temp.as_service();
insert into public.dev_ticket_creates (client_id, created_by) values ('c1060000-0000-0000-0000-0000000000a1', :'D');
select pg_temp.fails($$insert into public.dev_ticket_creates (client_id) values ('c1060000-0000-0000-0000-0000000000a1')$$,
  'one reservation per client_id');
select pg_temp.fails($$update public.dev_ticket_creates set github_issue = 5 where client_id = 'c1060000-0000-0000-0000-0000000000a1'$$,
  'an issue without a number and finished_at is refused');
update public.dev_ticket_creates
   set number = 'GYM-910600', github_issue = 5, github_url = 'https://github.com/o/r/issues/5', finished_at = now()
 where client_id = 'c1060000-0000-0000-0000-0000000000a1';
select pg_temp.ok((select github_issue = 5 from public.dev_ticket_creates where client_id = 'c1060000-0000-0000-0000-0000000000a1'),
  'the service reads its filled row');
select pg_temp.fails($$insert into public.dev_ticket_creates (client_id, number) values ('c1060000-0000-0000-0000-0000000000a2', 'gym-1')$$,
  'a number must look like GYM-n');

-- ---------- nobody in the app reads or writes ----------
select pg_temp.act_as(:'D');
select pg_temp.fails('select count(*) from public.dev_ticket_creates', 'a developer cannot read reservations');
select pg_temp.fails($$insert into public.dev_ticket_creates (client_id) values ('c1060000-0000-0000-0000-0000000000a3')$$,
  'a developer cannot reserve from the app');
select pg_temp.act_as(:'O');
select pg_temp.fails('select count(*) from public.dev_ticket_creates', 'the owner cannot read reservations from the app');
select pg_temp.as_anon();
select pg_temp.fails('select count(*) from public.dev_ticket_creates', 'signed-out callers cannot read reservations');

-- ---------- deleting the developer keeps the row, without them ----------
select pg_temp.as_db_owner();
delete from auth.users where id = :'D';
select pg_temp.ok((select created_by is null from public.dev_ticket_creates where client_id = 'c1060000-0000-0000-0000-0000000000a1'),
  'created_by is emptied when the account goes');

rollback;
