-- Accounts stream, part 5: owner and developer status (GYM-43.1, GYM-77.1, GYM-77.8, GYM-77.9, GYM-185).

-- At most one row per person. 'owner' is Ryan, set once by hand in SQL; 'developer' is given and removed by the owner.
-- Row level security in plain words: a person reads their own row. A developer (or the owner) reads every row,
-- to see who has developer status (GYM-185). Nobody writes rows directly from the app: the owner gives and removes
-- developer status through grant_developer and remove_developer, which refuse everyone else. The owner row can be
-- added, changed or removed only by hand in SQL (see the trigger below), never through the app or the service.
create table public.account_roles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  role text not null check (role in ('owner', 'developer')),
  granted_by uuid references public.profiles (id) on delete set null,
  granted_at timestamptz not null default now()
);
create unique index account_roles_one_owner on public.account_roles ((true)) where role = 'owner';

alter table public.account_roles enable row level security;
revoke all on public.account_roles from public, anon, authenticated;
grant select on public.account_roles to authenticated;
grant select, insert, update, delete on public.account_roles to service_role;

create or replace function private.is_owner(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.account_roles r where r.user_id = uid and r.role = 'owner')
$$;
create or replace function private.is_developer(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.account_roles r where r.user_id = uid)
$$;
revoke execute on function private.is_owner(uuid) from public;
revoke execute on function private.is_developer(uuid) from public;
grant execute on function private.is_owner(uuid) to authenticated, service_role;
grant execute on function private.is_developer(uuid) to authenticated, service_role;

create policy "read own role, developers read all" on public.account_roles for select to authenticated
  using (user_id = auth.uid() or private.is_developer(auth.uid()));

-- The owner row is set by hand. To set or move it in the SQL editor:
--   begin;
--   select set_config('app.owner_change', 'allow', true);
--   insert into public.account_roles (user_id, role) values ('<owner uuid>', 'owner')
--     on conflict (user_id) do update set role = 'owner';
--   commit;
create or replace function private.guard_owner_row() returns trigger
language plpgsql set search_path = '' as $$
begin
  if coalesce(current_setting('app.owner_change', true), '') = 'allow' then
    return coalesce(new, old);
  end if;
  if tg_op in ('UPDATE', 'DELETE') and old.role = 'owner' then
    raise exception 'The owner can never be removed.' using hint = 'owner_protected';
  end if;
  if tg_op in ('INSERT', 'UPDATE') and new.role = 'owner' then
    raise exception 'The owner is set by hand in SQL only.' using hint = 'owner_protected';
  end if;
  return coalesce(new, old);
end $$;
create trigger account_roles_guard_owner before insert or update or delete on public.account_roles
  for each row execute function private.guard_owner_row();

-- Two-factor rule (Ryan, 2026-12-08): owner and developer accounts must use two-factor. Giving and removing status
-- needs a two-factor session (Supabase puts aal2 in the token). The service, acting for the owner, passes the
-- owner's token claims through, so the same check applies.
create or replace function private.caller_aal() returns text
language sql stable set search_path = '' as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::json ->> 'aal', 'aal1')
$$;

create or replace function private.require_owner() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null or not private.is_owner(caller) then
    raise exception 'Only the owner can give or remove developer status.' using hint = 'not_owner';
  end if;
  if private.caller_aal() <> 'aal2' then
    raise exception 'Sign in with two-factor first.' using hint = 'needs_two_factor';
  end if;
  return caller;
end $$;
revoke execute on function private.require_owner() from public;
revoke execute on function private.caller_aal() from public;

-- Give developer status to someone (GYM-77.9). Owner only.
-- The friends-only pick is checked by the app and the service; when the friendships table lands, stream 4 may add
-- the check here.
create or replace function public.grant_developer(target uuid) returns public.account_roles
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := private.require_owner();
  result public.account_roles;
begin
  if not exists (select 1 from public.profiles p where p.id = target) then
    raise exception 'No such account.' using hint = 'no_profile';
  end if;
  if private.is_owner(target) then
    return (select r from public.account_roles r where r.user_id = target);
  end if;
  insert into public.account_roles (user_id, role, granted_by) values (target, 'developer', caller)
  on conflict (user_id) do nothing;
  select * into result from public.account_roles r where r.user_id = target;
  return result;
end $$;

-- Remove developer status (GYM-77.8). Owner only; never from the owner.
create or replace function public.remove_developer(target uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := private.require_owner();
begin
  if private.is_owner(target) then
    raise exception 'The owner can never be removed.' using hint = 'owner_protected';
  end if;
  delete from public.account_roles r where r.user_id = target and r.role = 'developer';
  return found;
end $$;

-- Who has developer status, for the panel's list (GYM-185). Developers and the owner only; everyone else gets an error.
create or replace function public.developer_list()
returns table (user_id uuid, profile_name text, tag_number smallint, role text, granted_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_developer(auth.uid()) then
    raise exception 'Developer status needed.' using hint = 'not_developer';
  end if;
  return query
    select r.user_id, c.profile_name, c.tag_number, r.role, r.granted_at
    from public.account_roles r join public.profile_cards c on c.id = r.user_id
    order by (r.role = 'owner') desc, r.granted_at;
end $$;

revoke execute on function public.grant_developer(uuid) from public, anon;
revoke execute on function public.remove_developer(uuid) from public, anon;
revoke execute on function public.developer_list() from public, anon;
grant execute on function public.grant_developer(uuid) to authenticated;
grant execute on function public.remove_developer(uuid) to authenticated;
grant execute on function public.developer_list() to authenticated, service_role;

insert into private.account_data (table_name, user_column, delete_order, storage_bucket, storage_path_column, stream) values
  ('public.account_roles', 'user_id', 910, null, null, 'accounts')
on conflict (table_name, user_column) do nothing;
