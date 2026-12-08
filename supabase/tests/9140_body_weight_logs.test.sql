-- Server wave 1 after the dev push: body weight over time (9120). Own rows only; a friend reads them only with the
-- Body weight sharing switch on; strangers, pending requests, blocked friends and signed-out callers never do;
-- nobody but the owner changes a row; delete account removes them. People: A (owner), F (friend), S (stranger),
-- P (asked A, not accepted), K (friend A blocked). Rolls back at the end.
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
\set A 'b9140000-0000-0000-0000-00000000000a'
\set F 'b9140000-0000-0000-0000-00000000000f'
\set S 'b9140000-0000-0000-0000-000000000005'
\set P 'b9140000-0000-0000-0000-00000000000b'
\set K 'b9140000-0000-0000-0000-00000000000c'
\set W1 'b9140000-0000-0000-0000-0000000000a1'

insert into auth.users (id, email) values (:'A', 'a@t9140.local'), (:'F', 'f@t9140.local'), (:'S', 's@t9140.local'),
  (:'P', 'p@t9140.local'), (:'K', 'k@t9140.local');
insert into public.friendships (requester_id, addressee_id, status, responded_at) values
  (:'A', :'F', 'accepted', now()), (:'P', :'A', 'requested', null), (:'K', :'A', 'accepted', now());
insert into public.blocks (blocker_id, blocked_id) values (:'A', :'K');

create function pg_temp.seen_by(who uuid) returns bigint language plpgsql as $$
declare n bigint;
begin
  perform pg_temp.act_as(who);
  select count(*) into n from public.body_weight_logs where user_id = 'b9140000-0000-0000-0000-00000000000a';
  perform pg_temp.as_db_owner();
  return n;
end $$;

-- A logs two weigh-ins (one sent twice with the same id: kept once).
select pg_temp.act_as(:'A');
insert into public.body_weight_logs (id, weight, unit, logged_at) values (:'W1', 200, 'lb', now() - interval '8 days');
select pg_temp.fails($$insert into public.body_weight_logs (id, weight, unit) values ('b9140000-0000-0000-0000-0000000000a1', 200, 'lb')$$, 'same id twice is refused (kept once)');
insert into public.body_weight_logs (weight, unit) values (88.5, 'kg');
select pg_temp.ok((select count(*) = 2 and bool_and(user_id = :'A') from public.body_weight_logs), 'owner reads their two rows, filled with their id');
select pg_temp.fails($$insert into public.body_weight_logs (user_id, weight, unit) values ('b9140000-0000-0000-0000-00000000000f', 150, 'lb')$$, 'cannot log for someone else');
select pg_temp.fails($$insert into public.body_weight_logs (weight, unit) values (0, 'lb')$$, 'zero weight refused');
select pg_temp.fails($$insert into public.body_weight_logs (weight, unit) values (700, 'kg')$$, 'out of range refused');
select pg_temp.fails($$insert into public.body_weight_logs (weight, unit) values (180, 'st')$$, 'unknown unit refused');
update public.body_weight_logs set weight = 201 where id = :'W1';
select pg_temp.fails($$update public.body_weight_logs set user_id = 'b9140000-0000-0000-0000-00000000000f'$$, 'owner cannot hand a row to someone else');

-- Off by default: nobody else sees anything.
select pg_temp.ok(pg_temp.seen_by(:'F') = 0, 'friend sees nothing while the switch is off');
select pg_temp.ok(pg_temp.seen_by(:'S') = 0, 'stranger sees nothing');

-- A turns on Body weight sharing.
select pg_temp.act_as(:'A');
insert into public.sharing_settings (body_weight) values (true);
select pg_temp.ok(pg_temp.seen_by(:'F') = 2, 'switch on: the friend reads both rows');
select pg_temp.ok(pg_temp.seen_by(:'S') = 0, 'switch on: a stranger still reads nothing');
select pg_temp.ok(pg_temp.seen_by(:'P') = 0, 'switch on: a pending request reads nothing');
select pg_temp.ok(pg_temp.seen_by(:'K') = 0, 'switch on: a blocked friend reads nothing');

-- The friend never changes or removes A's rows.
select pg_temp.act_as(:'F');
update public.body_weight_logs set weight = 1 where user_id = :'A';
delete from public.body_weight_logs where user_id = :'A';
select pg_temp.as_db_owner();
select pg_temp.ok((select count(*) = 2 and min(weight) > 1 from public.body_weight_logs where user_id = :'A'), 'friend changed and removed nothing');

-- Other switches do not open body weight.
select pg_temp.act_as(:'A');
update public.sharing_settings set body_weight = false, stats = true, workouts = true;
select pg_temp.ok(pg_temp.seen_by(:'F') = 0, 'stats and workouts on, body weight off: friend reads nothing');

-- Signed out reads nothing.
select pg_temp.as_anon();
select pg_temp.fails($$select count(*) from public.body_weight_logs$$, 'signed out cannot read the table');
select pg_temp.as_db_owner();

-- The ranks job sees the latest weight in lb and the change over 7 days (services/crates/worker jobs/mod.rs).
select pg_temp.ok((select round(public.training_convert(weight, unit, 'lb'), 0) = 195 from public.body_weight_logs
                   where user_id = :'A' order by logged_at desc limit 1), 'latest weigh-in reads as 195 lb');

-- Registered for delete account, and removed with it.
select pg_temp.ok((select count(*) = 1 from private.account_data where table_name = 'public.body_weight_logs'::regclass and user_column = 'user_id'),
  'registered in private.account_data');
select pg_temp.act_as(:'A'); select public.create_profile('Weigher') is not null;
select pg_temp.as_service();
select public.delete_account(:'A') is not null;
select pg_temp.as_db_owner();
select pg_temp.ok((select count(*) = 0 from public.body_weight_logs where user_id = :'A'), 'delete account removed every weigh-in');
rollback;
