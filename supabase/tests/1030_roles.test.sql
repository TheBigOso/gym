-- Accounts: owner and developer status. Nobody makes themselves a developer; only the owner (with two-factor) gives
-- and removes it; the owner can never be removed; developers read the list, others read nothing
-- (GYM-43.1, GYM-77.1, GYM-77.8, GYM-77.9, GYM-185). Rolls back at the end.
\set ON_ERROR_STOP 1
\set O 'a3000000-0000-0000-0000-00000000000f'
\set D 'a3000000-0000-0000-0000-000000000001'
\set U 'a3000000-0000-0000-0000-000000000002'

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

insert into auth.users (id, email) values (:'O', 'o@test.local'), (:'D', 'd@test.local'), (:'U', 'u@test.local');
select pg_temp.act_as(:'O'); select public.create_profile('Ryan') is not null;
select pg_temp.act_as(:'D'); select public.create_profile('Dev') is not null;
select pg_temp.act_as(:'U'); select public.create_profile('User') is not null;

-- The owner row cannot be made from the app, the service or plain SQL without the by-hand switch.
select pg_temp.act_as(:'U');
select pg_temp.fails(format('insert into public.account_roles (user_id, role) values (%L, %L)', :'U', 'owner'), 'user cannot make self owner');
select pg_temp.fails(format('insert into public.account_roles (user_id, role) values (%L, %L)', :'U', 'developer'), 'user cannot make self developer');
select pg_temp.fails(format('select public.grant_developer(%L)', :'U'), 'user cannot grant self developer', 'not_owner');
select pg_temp.as_service();
select pg_temp.fails(format('insert into public.account_roles (user_id, role) values (%L, %L)', :'U', 'owner'), 'service cannot make an owner', 'owner_protected');
select pg_temp.as_db_owner();
select pg_temp.fails(format('insert into public.account_roles (user_id, role) values (%L, %L)', :'U', 'owner'), 'plain SQL without the switch cannot make an owner', 'owner_protected');
select pg_temp.ok((select count(*) = 0 from public.account_roles), 'no roles were made');

-- The owner is set by hand.
select set_config('app.owner_change', 'allow', true);
insert into public.account_roles (user_id, role) values (:'O', 'owner');
select set_config('app.owner_change', '', true);
select pg_temp.fails(format('insert into public.account_roles (user_id, role) values (%L, %L)', :'U', 'owner'), 'database refuses a second owner even by hand');

-- The owner needs two-factor to give status (Ryan, 2026-12-08).
select pg_temp.act_as(:'O', 'aal1');
select pg_temp.fails(format('select public.grant_developer(%L)', :'D'), 'owner without two-factor cannot grant', 'needs_two_factor');
-- Developer status goes only to a friend (integrator 9030): the owner and D are friends.
select pg_temp.as_db_owner();
insert into public.friendships (requester_id, addressee_id, status, responded_at) values (:'O', :'D', 'accepted', now());
select pg_temp.act_as(:'O', 'aal2');
select pg_temp.ok((public.grant_developer(:'D')).role = 'developer', 'owner with two-factor gives developer status');
select pg_temp.ok((public.grant_developer(:'D')).role = 'developer', 'giving twice is harmless');
select pg_temp.fails(format('select public.grant_developer(%L)', 'a3000000-0000-0000-0000-0000000000ee'), 'unknown account refused', 'no_profile');

-- A developer who is not the owner reads the list, but cannot give or remove (GYM-185).
select pg_temp.act_as(:'D', 'aal2');
select pg_temp.ok((select count(*) = 2 from public.account_roles), 'developer reads every role row');
select pg_temp.ok((select count(*) = 2 and bool_or(role = 'owner' and profile_name = 'Ryan') from public.developer_list()), 'developer reads the names list');
select pg_temp.fails(format('select public.grant_developer(%L)', :'U'), 'developer cannot give status', 'not_owner');
select pg_temp.fails(format('select public.remove_developer(%L)', :'O'), 'developer cannot remove the owner', 'not_owner');
select pg_temp.fails(format('update public.account_roles set role = %L where user_id = %L', 'owner', :'D'), 'developer cannot make self owner');
select pg_temp.fails(format('delete from public.account_roles where user_id = %L', :'O'), 'developer cannot delete the owner row');

-- A normal account reads only nothing (it has no row) and cannot list developers.
select pg_temp.act_as(:'U');
select pg_temp.ok((select count(*) = 0 from public.account_roles), 'normal account reads no role rows');
select pg_temp.fails('select * from public.developer_list()', 'normal account cannot list developers', 'not_developer');
select pg_temp.as_db_owner();
select pg_temp.ok(not private.is_developer(:'U') and private.is_developer(:'D') and private.is_developer(:'O') and private.is_owner(:'O'),
  'the server check knows who is who');

-- The owner can never be removed, by anyone, including the owner and the service.
select pg_temp.act_as(:'O', 'aal2');
select pg_temp.fails(format('select public.remove_developer(%L)', :'O'), 'owner cannot remove self', 'owner_protected');
select pg_temp.as_service();
select pg_temp.fails(format('delete from public.account_roles where user_id = %L', :'O'), 'service cannot delete the owner row', 'owner_protected');
select pg_temp.fails(format('update public.account_roles set role = %L where user_id = %L', 'developer', :'O'), 'service cannot demote the owner', 'owner_protected');
select pg_temp.as_db_owner();
select pg_temp.fails(format('delete from auth.users where id = %L', :'O'), 'deleting the owner''s login is blocked too', 'owner_protected');

-- The owner removes a developer; they lose status at once (GYM-77.8).
select pg_temp.act_as(:'O', 'aal1');
select pg_temp.fails(format('select public.remove_developer(%L)', :'D'), 'owner without two-factor cannot remove', 'needs_two_factor');
select pg_temp.act_as(:'O', 'aal2');
select pg_temp.ok(public.remove_developer(:'D'), 'owner removes the developer');
select pg_temp.act_as(:'D');
select pg_temp.ok((select count(*) = 0 from public.account_roles), 'removed developer reads nothing');
select pg_temp.fails('select * from public.developer_list()', 'removed developer loses the list at once', 'not_developer');

-- Signed-out visitors read nothing.
select pg_temp.as_db_owner();
set local role anon;
select pg_temp.fails('select * from public.account_roles', 'anon cannot read roles');
reset role;

rollback;
