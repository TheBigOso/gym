-- Server wave 2, stream s1: the Rust service's login gymbro_service. Rolls back at the end.
\set ON_ERROR_STOP 1
create function pg_temp.ok(c boolean, label text) returns void language plpgsql as $$
begin if c is not true then raise exception 'FAILED: %', label; end if; end $$;
create function pg_temp.fails(stmt text, label text) returns void language plpgsql as $$
begin
  begin execute stmt; exception when others then return; end;
  raise exception 'FAILED: % (no error)', label;
end $$;

select pg_temp.ok((select rolcanlogin and not rolinherit and not rolsuper and not rolcreaterole and not rolcreatedb
                          and not rolbypassrls
                   from pg_roles where rolname = 'gymbro_service'), 'login, noinherit, no special powers');
select pg_temp.ok((select rolpassword is null from pg_authid where rolname = 'gymbro_service'), 'no password in a migration');
select pg_temp.ok(pg_has_role('gymbro_service', 'authenticated', 'member'), 'member of authenticated');
select pg_temp.ok(pg_has_role('gymbro_service', 'service_role', 'member'), 'member of service_role');
select pg_temp.ok(not pg_has_role('gymbro_service', 'authenticated', 'usage'), 'noinherit: nothing until set role');
select pg_temp.ok(has_schema_privilege('gymbro_service', 'public', 'usage') and has_schema_privilege('gymbro_service', 'private', 'usage'),
                  'usage on public and private');
select pg_temp.ok(has_table_privilege('gymbro_service', 'auth.users', 'delete'), 'may delete logins');
select pg_temp.ok(not has_table_privilege('gymbro_service', 'auth.users', 'update'), 'may not change logins');
select pg_temp.ok(not has_table_privilege('gymbro_service', 'public.profiles', 'select'), 'no table rights of its own');

-- The service's real steps: act for a person (row level security applies), then delete the login.
insert into auth.users (id, email) values ('a1001000-0000-0000-0000-00000000000a', 'a10010@test.local'),
                                          ('a1001000-0000-0000-0000-00000000000b', 'b10010@test.local');
set local role gymbro_service;
select pg_temp.fails($$select 1 from public.profiles$$, 'as itself it reads no table');
select set_config('request.jwt.claims', '{"sub": "a1001000-0000-0000-0000-00000000000a", "role": "authenticated"}', true);
set local role authenticated;
select pg_temp.ok(current_user = 'authenticated', 'can act as a person');
select public.create_profile('Ann', 'UTC') is not null;
select pg_temp.ok((select count(*) from public.profiles) = 1, 'sees only that person');
select public.delete_account() is not null;
reset role;
set local role gymbro_service;
select pg_temp.ok(current_user = 'gymbro_service', 'back to itself');
delete from auth.users where id = 'a1001000-0000-0000-0000-00000000000a';
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
set local role service_role;
select pg_temp.ok(current_user = 'service_role', 'can act as the service');
reset role;
select pg_temp.ok((select count(*) from auth.users where id = 'a1001000-0000-0000-0000-00000000000a') = 0, 'login deleted');
select pg_temp.ok((select count(*) from auth.users where id = 'a1001000-0000-0000-0000-00000000000b') = 1, 'other login kept');
rollback;
