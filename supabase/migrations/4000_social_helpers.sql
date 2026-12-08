-- Stream 4 (social and quality): shared helpers.
-- The "seam" functions read facts that belong to the accounts stream (Pro plan, developer and app team
-- status, the delete account list; see supabase/SHAPES.md). When the accounts stream is not there (this
-- stream's own tests) they answer "no" or do nothing.

-- Keeps updated_at current on every change.
create or replace function public.social_touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- SEAM: is this person on Pro right now? Uses the accounts stream's private.is_pro.
create or replace function public.social_is_pro(uid uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  answer boolean := false;
begin
  if uid is null then
    return false;
  end if;
  if to_regprocedure('private.is_pro(uuid)') is not null then
    execute 'select private.is_pro($1)' into answer using uid;
  elsif to_regclass('public.entitlements') is not null then
    execute 'select exists (select 1 from public.entitlements e where e.user_id = $1 and e.plan = ''pro''
               and (e.ends_at is null or e.ends_at > now()))' into answer using uid;
  end if;
  return coalesce(answer, false);
end $$;

-- SEAM: does this person have developer status (the owner counts)? Uses private.is_developer.
create or replace function public.social_is_developer(uid uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  answer boolean := false;
begin
  if uid is null then
    return false;
  end if;
  if to_regprocedure('private.is_developer(uuid)') is not null then
    execute 'select private.is_developer($1)' into answer using uid;
  elsif to_regclass('public.account_roles') is not null then
    execute 'select exists (select 1 from public.account_roles r where r.user_id = $1)' into answer using uid;
  end if;
  return coalesce(answer, false);
end $$;

-- SEAM: who is the app team (gets notices about reports and suggestions)? The owner in account_roles.
create or replace function public.social_app_team_ids() returns setof uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if to_regclass('public.account_roles') is null then
    return;
  end if;
  return query execute 'select r.user_id from public.account_roles r where r.role = ''owner''';
end $$;

-- SEAM: Delete account (GYM-208). Adds a table to the accounts stream's private.account_data list.
create or replace function public.social_register_account_data(tbl text, col text, ord integer,
                                                               bucket text default null, path_col text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if to_regclass('private.account_data') is null then
    return;
  end if;
  execute 'insert into private.account_data (table_name, user_column, delete_order, storage_bucket, storage_path_column, stream)
           values ($1::regclass, $2, $3, $4, $5, ''social'') on conflict (table_name, user_column) do nothing'
    using tbl, col, ord, bucket, path_col;
end $$;

-- The signed-in person's own Pro and developer status, for row rules. Nobody can ask about someone else.
create or replace function public.social_i_am_pro() returns boolean
language sql stable security definer set search_path = '' as $$ select public.social_is_pro(auth.uid()) $$;
create or replace function public.social_i_am_developer() returns boolean
language sql stable security definer set search_path = '' as $$ select public.social_is_developer(auth.uid()) $$;

revoke execute on function public.social_is_pro(uuid), public.social_is_developer(uuid), public.social_app_team_ids(),
  public.social_register_account_data(text, text, integer, text, text),
  public.social_i_am_pro(), public.social_i_am_developer() from public, anon, authenticated;
grant execute on function public.social_is_pro(uuid), public.social_is_developer(uuid), public.social_app_team_ids() to service_role;
grant execute on function public.social_i_am_pro(), public.social_i_am_developer() to authenticated, service_role;
