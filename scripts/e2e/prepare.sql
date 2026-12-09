-- Database preparation for the local end to end stand-in (scripts/e2e). Runs once on a fresh database, before
-- Supabase Auth's own migrations and the repo migrations. Local tests only, never a real project.
-- Roles are shared by the whole Postgres cluster, so every step here is safe to repeat.
-- psql variables: auth_pw (supabase_auth_admin), rest_pw (authenticator), svc_pw (gymbro_service, made by 10010).
\set ON_ERROR_STOP 1

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists "uuid-ossp" with schema extensions;

select format('create role %I nologin', r) from unnest(array['anon', 'authenticated']) r
  where not exists (select from pg_roles where rolname = r) \gexec
select 'create role service_role nologin bypassrls' where not exists (select from pg_roles where rolname = 'service_role') \gexec
select 'create role authenticator login noinherit' where not exists (select from pg_roles where rolname = 'authenticator') \gexec
select 'create role supabase_auth_admin login createrole noinherit' where not exists (select from pg_roles where rolname = 'supabase_auth_admin') \gexec
alter role authenticator with login noinherit password :'rest_pw';
alter role supabase_auth_admin with login createrole noinherit password :'auth_pw';
grant anon, authenticated, service_role to authenticator;
-- Supabase gives the login roles a short statement timeout; keep the same shape.
alter role authenticator set statement_timeout = '8s';
alter role supabase_auth_admin set search_path = auth;

grant usage on schema extensions to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
-- As on Supabase: what the migration owner makes in public is granted to the three api roles by default, so every
-- migration must revoke what a role should not have.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;

-- The auth schema belongs to Supabase Auth, which makes its own tables and functions in it.
create schema if not exists auth authorization supabase_auth_admin;
grant usage on schema auth to anon, authenticated, service_role;
grant create, usage on schema auth to supabase_auth_admin;
grant connect, create on database :"DBNAME" to supabase_auth_admin;
