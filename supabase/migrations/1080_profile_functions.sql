-- Accounts stream, part 9: the profile name and number calls (GYM-11.6, GYM-97, GYM-94, GYM-169, GYM-170, GYM-197)
-- and the picture (GYM-94). These are the only ways the name, number and picture change from the app.

-- The problem with a name in plain words, or null when it is accepted. For the live check while typing.
create or replace function public.name_problem(name text) returns text
language sql stable security definer set search_path = '' as $$
  select private.name_problem(name)
$$;

-- A random number from 1 to 9999 that is free for this name, or null when all 9999 are held (GYM-169).
-- The person's own row does not count as holding a pair.
create or replace function private.random_free_tag(name text, me uuid) returns smallint
language sql volatile security definer set search_path = '' as $$
  select n::smallint from generate_series(1, 9999) n
  where not exists (
    select 1 from public.profiles p
    where p.name_key = lower(btrim(name)) and p.tag_number = n and p.id is distinct from me
  )
  order by random() limit 1
$$;
revoke execute on function private.random_free_tag(text, uuid) from public;

-- Is this name and number free for the signed-in person? Their own current pair counts as free (GYM-11.6, GYM-197).
create or replace function public.tag_available(name text, tag integer) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.name_problem(name) is null
    and tag between 1 and 9999
    and not exists (
      select 1 from public.profiles p
      where p.name_key = lower(btrim(name)) and p.tag_number = tag and p.id is distinct from auth.uid()
    )
$$;

-- Up to how_many free numbers for a name, shown when the typed one is taken (GYM-11.6).
create or replace function public.suggest_tags(name text, how_many integer default 5) returns smallint[]
language sql volatile security definer set search_path = '' as $$
  select coalesce(array_agg(n::smallint), '{}') from (
    select n from generate_series(1, 9999) n
    where private.name_problem(name) is null
      and not exists (
        select 1 from public.profiles p
        where p.name_key = lower(btrim(name)) and p.tag_number = n and p.id is distinct from auth.uid()
      )
    order by random() limit least(greatest(how_many, 0), 20)
  ) free
$$;

create or replace function private.refuse_name(name text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  problem text := private.name_problem(name);
begin
  if problem is not null then
    raise exception '%', problem using hint = 'bad_name';
  end if;
  return btrim(name);
end $$;
revoke execute on function private.refuse_name(text) from public;

-- The first-login step (GYM-97, GYM-111): makes the person's profile with the name they picked and a number the
-- server gives (choosing the number needs Pro, GYM-94). Also makes their Free plan row, workout settings, notification
-- settings, and today's ad record, so a brand new person's whole first day is ad free (GYM-111).
create or replace function public.create_profile(name text, time_zone text default 'UTC') returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  clean text;
  tag smallint;
  result public.profiles;
  tries integer := 0;
begin
  if caller is null then
    raise exception 'Sign in first.' using hint = 'not_signed_in';
  end if;
  if exists (select 1 from public.profiles p where p.id = caller) then
    raise exception 'This account already has a profile name.' using hint = 'profile_exists';
  end if;
  clean := private.refuse_name(name);
  loop
    tries := tries + 1;
    tag := private.random_free_tag(clean, caller);
    if tag is null then
      raise exception 'Every number for that name is taken. Pick another name.' using hint = 'name_full';
    end if;
    begin
      insert into public.profiles (id, profile_name, tag_number, time_zone)
      values (caller, clean, tag, coalesce(nullif(btrim(create_profile.time_zone), ''), 'UTC'))
      returning * into result;
      exit;
    exception when unique_violation then
      -- Someone took the same pair at the same moment: try another number.
      if tries >= 5 then raise; end if;
    end;
  end loop;
  insert into public.entitlements (user_id) values (caller) on conflict (user_id) do nothing;
  insert into public.workout_settings (user_id) values (caller) on conflict (user_id) do nothing;
  insert into public.notification_prefs (user_id) values (caller) on conflict (user_id) do nothing;
  insert into public.ad_views (user_id, day, reason) values (caller, private.today_for(caller), 'first_day')
  on conflict (user_id, day) do nothing;
  return result;
end $$;

create or replace function private.refuse_too_soon(p public.profiles) returns void
language plpgsql stable set search_path = '' as $$
begin
  if p.name_changed_at is not null and p.name_changed_at > now() - interval '30 days' then
    raise exception 'You can change your name or number once every 30 days.' using hint = 'too_soon';
  end if;
end $$;
revoke execute on function private.refuse_too_soon(public.profiles) from public;

-- Change the profile name (GYM-11, GYM-169, GYM-197). At most once every 30 days (GYM-170).
-- new_tag given: the person picks the number too, which needs Pro; a taken pair is refused.
-- new_tag not given: the number stays when that pair is free. When it is taken, a Free person gets a new free
-- number from the app (GYM-169) and a Pro person is asked to pick a different number (GYM-197).
-- The old pair is let go at once.
create or replace function public.change_profile_name(name text, new_tag integer default null)
returns table (profile_name text, tag_number smallint, tag_changed boolean)
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  clean text;
  me public.profiles;
  pro boolean;
  tag smallint;
  tries integer := 0;
begin
  if caller is null then
    raise exception 'Sign in first.' using hint = 'not_signed_in';
  end if;
  select * into me from public.profiles p where p.id = caller for update;
  if not found then
    raise exception 'Pick a profile name first.' using hint = 'no_profile';
  end if;
  clean := private.refuse_name(name);
  if clean = me.profile_name and (new_tag is null or new_tag = me.tag_number) then
    return query select me.profile_name, me.tag_number, false;
    return;
  end if;
  pro := private.is_pro(caller);
  if new_tag is not null and not pro then
    raise exception 'Choosing your number needs Pro.' using hint = 'needs_pro';
  end if;
  if new_tag is not null and new_tag not between 1 and 9999 then
    raise exception 'Pick a number from 1 to 9999.' using hint = 'bad_tag';
  end if;
  perform private.refuse_too_soon(me);

  if new_tag is not null then
    begin
      update public.profiles p set profile_name = clean, tag_number = new_tag, tag_chosen = true,
        name_changed_at = now()
      where p.id = caller;
    exception when unique_violation then
      raise exception 'That name and number is taken. Pick a different number.' using hint = 'tag_taken';
    end;
    return query select clean, new_tag::smallint, new_tag <> me.tag_number;
    return;
  end if;

  loop
    tries := tries + 1;
    if tries = 1 and not exists (
      select 1 from public.profiles p
      where p.name_key = lower(clean) and p.tag_number = me.tag_number and p.id <> caller
    ) then
      tag := me.tag_number;
    elsif pro then
      raise exception 'That name and number is taken. Pick a different number.' using hint = 'tag_taken';
    else
      tag := private.random_free_tag(clean, caller);
      if tag is null then
        raise exception 'Every number for that name is taken. Pick another name.' using hint = 'name_full';
      end if;
    end if;
    begin
      update public.profiles p set profile_name = clean, tag_number = tag,
        tag_chosen = case when tag = me.tag_number then p.tag_chosen else false end,
        name_changed_at = now()
      where p.id = caller;
      exit;
    exception when unique_violation then
      if tries >= 5 then raise; end if;
    end;
  end loop;
  return query select clean, tag, tag <> me.tag_number;
end $$;

-- Choose the number after the name (GYM-94, GYM-197). Needs Pro. Kept for good, even on Free.
-- At most once every 30 days, except the first choice after buying Pro (Ryan, OP20a).
create or replace function public.choose_tag(new_tag integer) returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  me public.profiles;
  result public.profiles;
begin
  if caller is null then
    raise exception 'Sign in first.' using hint = 'not_signed_in';
  end if;
  select * into me from public.profiles p where p.id = caller for update;
  if not found then
    raise exception 'Pick a profile name first.' using hint = 'no_profile';
  end if;
  if not private.is_pro(caller) then
    raise exception 'Choosing your number needs Pro.' using hint = 'needs_pro';
  end if;
  if new_tag is null or new_tag not between 1 and 9999 then
    raise exception 'Pick a number from 1 to 9999.' using hint = 'bad_tag';
  end if;
  if new_tag = me.tag_number then
    update public.profiles p set tag_chosen = true where p.id = caller returning * into result;
    return result;
  end if;
  if not me.free_tag_choice then
    perform private.refuse_too_soon(me);
  end if;
  begin
    update public.profiles p set tag_number = new_tag, tag_chosen = true, free_tag_choice = false,
      name_changed_at = now()
    where p.id = caller returning * into result;
  exception when unique_violation then
    raise exception 'That name and number is taken. Pick a different number.' using hint = 'tag_taken';
  end;
  return result;
end $$;

-- The picture (GYM-94): uploading or changing it needs Pro. The file goes to the avatars bucket under the
-- person's own id. Removing it is allowed on any plan. On Free the card shows no picture but the path is kept.
create or replace function public.set_avatar(path text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'Sign in first.' using hint = 'not_signed_in';
  end if;
  if not private.is_pro(caller) then
    raise exception 'Uploading a profile picture needs Pro.' using hint = 'needs_pro';
  end if;
  if path is null or left(path, 37) <> caller::text || '/' or path like '%..%' or char_length(path) > 300 then
    raise exception 'The picture must be in your own folder.' using hint = 'bad_path';
  end if;
  update public.profiles p set avatar_path = path where p.id = caller;
end $$;

create or replace function public.remove_avatar() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles p set avatar_path = null where p.id = auth.uid();
end $$;

revoke execute on function public.name_problem(text) from public, anon;
revoke execute on function public.tag_available(text, integer) from public, anon;
revoke execute on function public.suggest_tags(text, integer) from public, anon;
revoke execute on function public.create_profile(text, text) from public, anon;
revoke execute on function public.change_profile_name(text, integer) from public, anon;
revoke execute on function public.choose_tag(integer) from public, anon;
revoke execute on function public.set_avatar(text) from public, anon;
revoke execute on function public.remove_avatar() from public, anon;
grant execute on function public.name_problem(text) to authenticated, service_role;
grant execute on function public.tag_available(text, integer) to authenticated, service_role;
grant execute on function public.suggest_tags(text, integer) to authenticated, service_role;
grant execute on function public.create_profile(text, text) to authenticated;
grant execute on function public.change_profile_name(text, integer) to authenticated;
grant execute on function public.choose_tag(integer) to authenticated;
grant execute on function public.set_avatar(text) to authenticated;
grant execute on function public.remove_avatar() to authenticated;
