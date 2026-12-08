-- Server wave 1 joining (integrator): the social stream's seams now call the accounts stream directly.
-- 4000 looked the accounts functions up by name at call time so the social range could be tested alone, with a
-- quiet "no" when they were missing. Both ranges are now in one database, so the seams call private.is_pro,
-- private.is_developer, public.account_roles and private.account_data straight away: a missing or renamed accounts
-- function now fails when this migration runs instead of quietly making everyone Free and nobody a developer.
-- Same names, arguments, results and grants as 4000 (create or replace keeps the grants).

create or replace function public.social_is_pro(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select uid is not null and coalesce(private.is_pro(uid), false)
$$;

create or replace function public.social_is_developer(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select uid is not null and coalesce(private.is_developer(uid), false)
$$;

-- The app team (gets notices about reports and suggestions): the owner.
create or replace function public.social_app_team_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select r.user_id from public.account_roles r where r.role = 'owner'
$$;

create or replace function public.social_register_account_data(tbl text, col text, ord integer,
                                                               bucket text default null, path_col text default null)
returns void language sql security definer set search_path = '' as $$
  insert into private.account_data (table_name, user_column, delete_order, storage_bucket, storage_path_column, stream)
  values (tbl::regclass, col, ord, bucket, path_col, 'social')
  on conflict (table_name, user_column) do nothing
$$;
