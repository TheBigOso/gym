-- Server wave 1 joining: friend search by name shows only findable people (social_findable_by_me), and developer
-- status goes only to a friend of the owner (9030). Rolls back at the end.
\set ON_ERROR_STOP 1
create function pg_temp.ok(c boolean, label text) returns void language plpgsql as $$
begin if c is not true then raise exception 'FAILED: %', label; end if; end $$;
create function pg_temp.fails(stmt text, label text, want_hint text default null) returns void language plpgsql as $$
declare h text; m text;
begin
  begin execute stmt;
  exception when others then
    get stacked diagnostics h = pg_exception_hint, m = message_text;
    if want_hint is not null and coalesce(h, '') <> want_hint then
      raise exception 'FAILED: % (wrong error: %, hint %)', label, m, h;
    end if;
    return;
  end;
  raise exception 'FAILED: % (no error)', label;
end $$;
create function pg_temp.act_as(uid uuid, aal text default 'aal1') returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', aal)::text, true);
  execute 'set local role authenticated';
end $$;
create function pg_temp.as_db_owner() returns void language plpgsql as $$
begin perform set_config('request.jwt.claims', '', true); execute 'reset role'; end $$;
create function pg_temp.as_service() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  execute 'set local role service_role';
end $$;
create function pg_temp.as_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';
end $$;
\set O 'b9030000-0000-0000-0000-00000000000f'
\set A 'b9030000-0000-0000-0000-000000000001'
\set B 'b9030000-0000-0000-0000-000000000002'
\set C 'b9030000-0000-0000-0000-000000000003'
\set X 'b9030000-0000-0000-0000-000000000004'

insert into auth.users (id, email) values (:'O', 'o@t9030.local'), (:'A', 'a@t9030.local'), (:'B', 'b@t9030.local'),
  (:'C', 'c@t9030.local'), (:'X', 'x@t9030.local');
select pg_temp.act_as(:'O'); select public.create_profile('Zowner') is not null;
select pg_temp.act_as(:'A'); select public.create_profile('Zfinder Alpha') is not null;
select pg_temp.act_as(:'B'); select public.create_profile('Zfinder Beta') is not null;
insert into public.sharing_settings (let_people_find_me) values (true);
select pg_temp.act_as(:'C'); select public.create_profile('Zfinder Gamma') is not null;
insert into public.sharing_settings (let_people_find_me) values (false);
select pg_temp.act_as(:'X'); select public.create_profile('Zfinder Blocked') is not null;
insert into public.sharing_settings (let_people_find_me) values (true);
select public.block_user(:'A');

-- ---------- Friend search ----------
select pg_temp.act_as(:'A');
insert into public.sharing_settings (let_people_find_me) values (true);
select pg_temp.ok((select array_agg(profile_name order by profile_name) = '{Zfinder Beta}' from public.find_people('zfinder')),
  'search shows only findable people: not self, not C (find me off), not X (blocked A)');
select tag_number as b_tag from public.profile_cards where id = :'B' \gset
select pg_temp.ok((select count(*) = 1 from public.find_people('Zfinder Beta#' || :b_tag)), 'exact name#tag finds B');
select pg_temp.ok((select count(*) = 0 from public.find_people('Zfinder Beta#' || (:b_tag % 9999 + 1))), 'a wrong number finds nobody');
select tag_number as c_tag from public.profile_cards where id = :'C' \gset
select pg_temp.ok((select count(*) = 0 from public.find_people('Zfinder Gamma#' || :c_tag)), 'exact name#tag still respects find me off');
select pg_temp.ok((select count(*) = 0 from public.find_people('%')), 'a percent sign is a letter, not a wildcard');
select pg_temp.ok((select count(*) = 0 from public.find_people('')), 'empty search returns nothing');
-- B turns find me off: gone from search at once.
select pg_temp.act_as(:'B'); update public.sharing_settings set let_people_find_me = false;
select pg_temp.act_as(:'A');
select pg_temp.ok((select count(*) = 0 from public.find_people('zfinder')), 'turning find me off hides B at once');
select pg_temp.as_anon();
select pg_temp.fails('select * from public.find_people(''zfinder'')', 'signed-out callers cannot search');

-- ---------- Developer status only for a friend ----------
select pg_temp.as_db_owner();
select set_config('app.owner_change', 'allow', true);
-- Earlier test files may leave an owner row behind; move the owner to O for this file (rolled back).
delete from public.account_roles where role = 'owner';
insert into public.account_roles (user_id, role) values (:'O', 'owner');
select set_config('app.owner_change', '', true);
insert into public.friendships (requester_id, addressee_id, status, responded_at) values (:'O', :'A', 'accepted', now()),
  (:'O', :'C', 'accepted', now());
insert into public.friendships (requester_id, addressee_id, status) values (:'B', :'O', 'requested');
insert into public.blocks (blocker_id, blocked_id) values (:'C', :'O');
select pg_temp.act_as(:'O', 'aal2');
select pg_temp.fails(format('select public.grant_developer(%L)', :'B'), 'a pending request is not a friend', 'not_friend');
select pg_temp.fails(format('select public.grant_developer(%L)', :'X'), 'a stranger is not a friend', 'not_friend');
select pg_temp.fails(format('select public.grant_developer(%L)', :'C'), 'a friend who blocked the owner cannot be given status', 'not_friend');
select pg_temp.ok((public.grant_developer(:'A')).role = 'developer', 'a friend can be given developer status');
select pg_temp.ok((public.grant_developer(:'O')).role = 'owner', 'the owner row comes back unchanged');
select pg_temp.act_as(:'A', 'aal2');
select pg_temp.fails(format('select public.grant_developer(%L)', :'O'), 'a developer still cannot give status', 'not_owner');

rollback;
