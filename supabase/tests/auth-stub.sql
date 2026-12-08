-- A small stand-in for Supabase's auth schema, roles and default grants, for local tests only. Never applied to a
-- real project. Kept close to a real project so tests catch grant mistakes:
-- * extensions live in the `extensions` schema (pgcrypto, uuid-ossp; pg_trgm is made by migration 3000);
-- * tables, functions and sequences made in `public` are granted ALL to anon, authenticated and service_role by
--   default, as Supabase does, so every migration must revoke what a role should not have.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists "uuid-ossp" with schema extensions;
do $$ begin
  if not exists (select from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
grant usage on schema extensions to anon, authenticated, service_role;
create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  -- Set when the person confirms their sign-in email (the worker removes accounts not confirmed within 7 days).
  email_confirmed_at timestamptz,
  created_at timestamptz not null default now()
);
-- Supabase reads the signed-in user from the request's JWT claims; tests set them with set_config.
-- An empty claims setting (a test going back to the database owner) reads as nobody signed in.
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(nullif(current_setting('request.jwt.claims', true), '')::json ->> 'sub', '')::uuid
$$;
create or replace function auth.role() returns text language sql stable as $$
  select coalesce(nullif(nullif(current_setting('request.jwt.claims', true), '')::json ->> 'role', ''), 'anon')
$$;
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
grant execute on all functions in schema auth to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
-- Helper for tests: act as a signed-in user. Usage: select test_as('<uuid>');
create or replace function public.test_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  execute 'set local role authenticated';
end $$;
