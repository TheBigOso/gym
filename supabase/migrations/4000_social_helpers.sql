-- Stream 4 (social and quality): shared helpers.
-- Three small "seam" functions read facts that belong to the accounts stream (Pro plan, developer and
-- app team status). Until the accounts tables exist they answer "no". The integrator points them at the
-- real tables once supabase/SHAPES.md is final (see docs/changes/GYM-20-social-schema.md).

-- Keeps updated_at current on every change.
create or replace function public.social_touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- SEAM: is this person on Pro right now? Reads public.entitlements(user_id, plan, ends_at) when it exists.
create or replace function public.social_is_pro(uid uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  answer boolean := false;
begin
  if uid is null or to_regclass('public.entitlements') is null then
    return false;
  end if;
  execute 'select exists (select 1 from public.entitlements e where e.user_id = $1 and e.plan = ''pro''
             and (e.ends_at is null or e.ends_at > now()))'
    into answer using uid;
  return coalesce(answer, false);
end $$;

-- SEAM: does this person have developer status (the owner counts)? Reads public.account_roles(user_id, role).
create or replace function public.social_is_developer(uid uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  answer boolean := false;
begin
  if uid is null or to_regclass('public.account_roles') is null then
    return false;
  end if;
  execute 'select exists (select 1 from public.account_roles r where r.user_id = $1 and r.role in (''owner'', ''developer''))'
    into answer using uid;
  return coalesce(answer, false);
end $$;

-- SEAM: who is the app team (gets notices about reports and suggestions)? For now, the owner.
create or replace function public.social_app_team_ids() returns setof uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if to_regclass('public.account_roles') is null then
    return;
  end if;
  return query execute 'select r.user_id from public.account_roles r where r.role = ''owner''';
end $$;

-- The signed-in person's own Pro and developer status, for row rules. Nobody can ask about someone else.
create or replace function public.social_i_am_pro() returns boolean
language sql stable security definer set search_path = '' as $$ select public.social_is_pro(auth.uid()) $$;
create or replace function public.social_i_am_developer() returns boolean
language sql stable security definer set search_path = '' as $$ select public.social_is_developer(auth.uid()) $$;

revoke execute on function public.social_is_pro(uuid), public.social_is_developer(uuid), public.social_app_team_ids(),
  public.social_i_am_pro(), public.social_i_am_developer() from public, anon, authenticated;
grant execute on function public.social_is_pro(uuid), public.social_is_developer(uuid), public.social_app_team_ids() to service_role;
grant execute on function public.social_i_am_pro(), public.social_i_am_developer() to authenticated, service_role;
