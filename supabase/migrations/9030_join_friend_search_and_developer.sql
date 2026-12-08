-- Server wave 1 joining (integrator): friend search by name and the friends-only rule for developer status.

-- Find friends by profile name or exact name#tag (GYM-20, GYM-158). Only people who turned on "Let people find me"
-- show, never yourself, and never anyone either side has blocked (public.social_findable_by_me, social stream).
-- Plain words: a signed-in person types a name and gets name#tag and picture for findable people only.
-- "Ryan" matches names that start with Ryan (capitals ignored); "Ryan#617" matches only that exact name and number.
-- At most 50 rows; signed-out callers get nothing.
create or replace function public.find_people(q text, how_many integer default 20)
returns table (id uuid, profile_name text, tag_number smallint, avatar_path text)
language plpgsql stable security invoker set search_path = '' as $$
declare
  typed text := btrim(coalesce(q, ''));
  name_part text;
  tag_part integer;
begin
  if auth.uid() is null or typed = '' then
    return;
  end if;
  if typed ~ '^.+#[0-9]{1,4}$' then
    name_part := btrim(split_part(typed, '#', 1));
    tag_part := split_part(typed, '#', 2)::integer;
    return query
      select c.id, c.profile_name, c.tag_number, c.avatar_path
        from public.profile_cards c
       where lower(c.profile_name) = lower(name_part) and c.tag_number = tag_part
         and public.social_findable_by_me(c.id)
       limit 1;
  else
    return query
      select c.id, c.profile_name, c.tag_number, c.avatar_path
        from public.profile_cards c
       where lower(c.profile_name) like replace(replace(replace(lower(typed), '\', '\\'), '%', '\%'), '_', '\_') || '%'
         and public.social_findable_by_me(c.id)
       order by lower(c.profile_name), c.tag_number
       limit least(greatest(coalesce(how_many, 20), 1), 50);
  end if;
end $$;

revoke execute on function public.find_people(text, integer) from public, anon;
grant execute on function public.find_people(text, integer) to authenticated, service_role;

-- Give developer status (GYM-77.9): owner only, with two-factor, and now only to an accepted friend the owner has
-- not blocked (nor been blocked by). The accounts stream left this check for after friendships existed.
-- Same as 1040 otherwise; the owner row is returned unchanged.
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
  if not public.social_are_friends(caller, target) or public.social_blocked_between(caller, target) then
    raise exception 'Developer status can only be given to a friend.' using hint = 'not_friend';
  end if;
  insert into public.account_roles (user_id, role, granted_by) values (target, 'developer', caller)
  on conflict (user_id) do nothing;
  select * into result from public.account_roles r where r.user_id = target;
  return result;
end $$;
