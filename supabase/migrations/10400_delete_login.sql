-- Delete account (GYM-208), found by the switch-on end to end run (GYM-222): the login was never deleted.
--
-- Supabase Auth turns row level security on for auth.users (its migration 20240612123726) and gives it no rules.
-- gymbro_service is NOBYPASSRLS (10010), so its `delete from auth.users where id = ...` matched no row: the api
-- removed every row of the account, then reported success with the login still there (the person could sign in
-- again to an empty account). The local tests never saw it: their auth stand-in has no row level security and they
-- connect as a superuser.
--
-- The fix: the service deletes the login through this function, which runs as its owner (the role that pushes the
-- migrations: postgres on a real project, which bypasses row level security there) and deletes only the login of
-- the signed-in person the service is acting for (auth.uid() from the checked token claims of the same
-- transaction). The api also refuses to commit unless exactly one login was deleted, so a project where the owner
-- cannot delete logins fails closed: nothing is deleted and the app shows an error to try again.
-- Rules in plain words: only gymbro_service may call it, and only for the person its transaction acts as.

create or replace function private.delete_login(target uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  n integer;
begin
  if target is null or target is distinct from auth.uid() then
    raise exception 'Only the signed-in person''s own login can be deleted.' using errcode = '42501';
  end if;
  delete from auth.users where id = target;
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function private.delete_login(uuid) from public;
do $$
declare
  r text;
begin
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    if exists (select from pg_catalog.pg_roles where rolname = r) then
      execute format('revoke all on function private.delete_login(uuid) from %I', r);
    end if;
  end loop;
end $$;
grant execute on function private.delete_login(uuid) to gymbro_service;
