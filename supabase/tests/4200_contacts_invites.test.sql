-- Contact matching (GYM-20.4) and invite codes (GYM-160).
-- People: D ...4201 (findable), E ...4202 (not findable), F ...4203 (the person matching contacts).
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000004201', 'd4200@example.com'),
  ('00000000-0000-0000-0000-000000004202', 'e4200@example.com'),
  ('00000000-0000-0000-0000-000000004203', 'f4200@example.com');
-- With the accounts stream present, plan and role rows point at a profile, so each person gets one.
do $$ begin
  if to_regclass('public.profiles') is not null then
    execute $q$insert into public.profiles (id, profile_name, tag_number)
      select id, 'T' || right(id::text, 4), 1 from auth.users
      where id::text like '00000000-0000-0000-0000-0000000042%' on conflict do nothing$q$;
  end if;
end $$;
insert into public.sharing_settings (user_id, let_people_find_me) values
  ('00000000-0000-0000-0000-000000004201', true),
  ('00000000-0000-0000-0000-000000004202', false);
-- The service stores each person's own hashed email (hash rule: sha256 of the trimmed lower-case email).
insert into public.findable_hashes (user_id, kind, hash) values
  ('00000000-0000-0000-0000-000000004201', 'email', encode(sha256('d4200@example.com'::bytea), 'hex')),
  ('00000000-0000-0000-0000-000000004202', 'email', encode(sha256('e4200@example.com'::bytea), 'hex')),
  ('00000000-0000-0000-0000-000000004203', 'email', encode(sha256('f4200@example.com'::bytea), 'hex'));

select test_as('00000000-0000-0000-0000-000000004203');
do $$
declare
  hashes text[] := array[encode(sha256('d4200@example.com'::bytea), 'hex'),
                         encode(sha256('e4200@example.com'::bytea), 'hex'),
                         encode(sha256('f4200@example.com'::bytea), 'hex'),
                         encode(sha256('nobody@example.com'::bytea), 'hex')];
begin
  -- Only D comes back: E turned finding off, F is the caller, nobody@ is not on the app.
  assert (select array_agg(user_id) from public.match_contacts(hashes)) = array['00000000-0000-0000-0000-000000004201'::uuid],
    'only findable people match';
  assert (select array_agg(matched_user_id) from public.contact_matches) = array['00000000-0000-0000-0000-000000004201'::uuid],
    'only the matched id is stored';
  -- The hashes and other people's data stay on the server.
  begin
    perform 1 from public.findable_hashes;
    raise exception 'F read findable_hashes';
  exception when insufficient_privilege then null; end;
  begin
    perform 1 from public.contact_match_usage;
    raise exception 'F read contact_match_usage';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.contact_matches (owner_id, matched_user_id)
    values ('00000000-0000-0000-0000-000000004203', '00000000-0000-0000-0000-000000004202');
    raise exception 'F added a match by hand';
  exception when insufficient_privilege then null; end;
  -- Too many hashes in one call.
  begin
    perform public.match_contacts(array_fill('x'::text, array[2001]));
    raise exception 'more than 2000 hashes were accepted';
  exception when raise_exception then
    if sqlerrm <> 'too_many_hashes' then raise; end if;
  end;
end $$;
reset role;

-- D turns finding off: the stored match disappears from F's view at once and new matches find nobody.
update public.sharing_settings set let_people_find_me = false where user_id = '00000000-0000-0000-0000-000000004201';
select test_as('00000000-0000-0000-0000-000000004203');
do $$ begin
  assert (select count(*) from public.contact_matches) = 0, 'match hidden once D turns finding off';
  assert (select count(*) from public.match_contacts(array[encode(sha256('d4200@example.com'::bytea), 'hex')])) = 0,
    'D no longer matches';
end $$;
reset role;

-- D on again but blocks F: still no match, either way round.
update public.sharing_settings set let_people_find_me = true where user_id = '00000000-0000-0000-0000-000000004201';
insert into public.blocks (blocker_id, blocked_id) values ('00000000-0000-0000-0000-000000004201', '00000000-0000-0000-0000-000000004203');
select test_as('00000000-0000-0000-0000-000000004203');
do $$ begin
  assert (select count(*) from public.contact_matches) = 0, 'blocked match hidden';
  assert (select count(*) from public.match_contacts(array[encode(sha256('d4200@example.com'::bytea), 'hex')])) = 0,
    'blocked person never matches';
  assert public.delete_contact_matches() = 1, 'Delete my contact matches removes the stored row';
end $$;
reset role;
delete from public.blocks where blocker_id = '00000000-0000-0000-0000-000000004201';

-- The daily cap stops guessing every number.
update public.contact_match_usage set hashes_checked = 9999 where user_id = '00000000-0000-0000-0000-000000004203';
select test_as('00000000-0000-0000-0000-000000004203');
do $$ begin
  begin
    perform public.match_contacts(array['a','b']);
    raise exception 'daily cap not applied';
  exception when raise_exception then
    if sqlerrm <> 'daily_limit' then raise; end if;
  end;
end $$;
reset role;

-- Invite codes: D makes a code, F uses it, a new code turns the old one off.
select test_as('00000000-0000-0000-0000-000000004201');
create temporary table if not exists t4200 (code text);
grant all on t4200 to authenticated;
insert into t4200 select public.new_invite_code();
do $$ begin
  assert (select code from t4200) ~ '^[A-Z2-9]{4}-[A-Z2-9]{4}$', 'code shape';
  assert (select count(*) from public.invite_codes where revoked_at is null) = 1, 'one working code';
end $$;
reset role;

select test_as('00000000-0000-0000-0000-000000004203');
do $$ begin
  assert (select count(*) from public.invite_codes) = 0, 'F cannot list D''s codes';
  assert public.redeem_invite_code(lower((select code from t4200))) = 'sent', 'code sends a request';
end $$;
reset role;

select test_as('00000000-0000-0000-0000-000000004201');
do $$ begin
  assert (select state from public.my_friends()) = 'incoming', 'D got the request';
  perform public.new_invite_code();
  assert (select count(*) from public.invite_codes) = 2, 'D sees both codes';
  assert (select count(*) from public.invite_codes where revoked_at is null) = 1, 'still one working code';
end $$;
reset role;

select test_as('00000000-0000-0000-0000-000000004202');
do $$ begin
  begin
    perform public.redeem_invite_code((select code from t4200));
    raise exception 'old code still works';
  exception when raise_exception then
    if sqlerrm <> 'invalid_code' then raise; end if;
  end;
end $$;
reset role;
