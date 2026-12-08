-- Server wave 2, stream s1: the Rust service's own database login, gymbro_service (server plan, GYM-100).
--
-- The service connects as gymbro_service, never as postgres. It has no rights of its own on any table except
-- deleting a login: every request made for a person runs inside one transaction with
--   select set_config('request.jwt.claims', '<checked claims>', true); set local role authenticated;
-- so row level security applies exactly as for the app, and jobs and webhooks use `set local role service_role`.
-- NOINHERIT means being a member of those roles gives nothing until the service switches to one on purpose.
--
-- No password is set here (a migration is committed). Ryan sets it by hand once, in the SQL editor:
--   alter role gymbro_service with password '<typed there, never saved in a file>';
-- and puts the connection string in Fly secrets (DATABASE_URL). Until then the role cannot log in.
--
-- Delete account (GYM-208, push-order.md part 4): after public.delete_account() the service runs `reset role` and
-- deletes the caller's auth.users row in the same transaction, so gymbro_service may delete from auth.users
-- (and read its id column, which a DELETE ... WHERE id = ... needs).
--
-- Roles belong to the whole server, not one database, so the role is made only when it is missing. On a real
-- Supabase project the migration runs as postgres; each grant that postgres is not allowed to give is reported
-- with a warning naming the statement to run by hand, instead of stopping the whole push.

do $$
begin
  if not exists (select from pg_catalog.pg_roles where rolname = 'gymbro_service') then
    create role gymbro_service login noinherit nosuperuser nocreatedb nocreaterole nobypassrls;
  end if;
end $$;

comment on role gymbro_service is
  'The Rust service (gymbro-api, gymbro-worker). Acts as authenticated or service_role only after set local role.';

do $$
declare
  stmt text;
begin
  foreach stmt in array array[
    'grant authenticated to gymbro_service',
    'grant service_role to gymbro_service',
    'grant usage on schema public to gymbro_service',
    'grant usage on schema private to gymbro_service',
    'grant usage on schema auth to gymbro_service',
    'grant select (id), delete on auth.users to gymbro_service'
  ] loop
    begin
      execute stmt;
    exception when insufficient_privilege or invalid_grant_operation then
      raise warning 'gymbro_service: could not run "%" as %. Run it by hand as an admin role.', stmt, current_user;
    end;
  end loop;
end $$;
