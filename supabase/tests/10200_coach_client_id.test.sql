-- Server wave 2, stream s4: coach_messages.client_id and reply_to (10200). A message sent twice is saved once per
-- person; two people may use the same id; only the service writes either column; a person still reads only their
-- own conversation. Rolls back.
\set ON_ERROR_STOP 1
create function pg_temp.ok(c boolean, label text) returns void language plpgsql as $$
begin if c is not true then raise exception 'FAILED: %', label; end if; end $$;
create function pg_temp.fails(stmt text, label text) returns void language plpgsql as $$
begin
  begin execute stmt;
  exception when others then return;
  end;
  raise exception 'FAILED: % (no error)', label;
end $$;
create function pg_temp.act_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  execute 'set local role authenticated';
end $$;
create function pg_temp.as_service() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  execute 'set local role service_role';
end $$;
\set A 'b1020000-0000-0000-0000-00000000000a'
\set B 'b1020000-0000-0000-0000-00000000000b'
\set C1 'c1020000-0000-0000-0000-000000000001'
insert into auth.users (id, email) values (:'A', 'a@t10200.local'), (:'B', 'b@t10200.local');

select pg_temp.ok((select count(*) = 2 from information_schema.columns
                   where table_schema = 'public' and table_name = 'coach_messages'
                     and column_name in ('client_id', 'reply_to') and data_type = 'uuid'), 'client_id and reply_to exist as uuid');

-- The service saves A's message with its client_id, then the reply that answers it.
select pg_temp.as_service();
insert into public.coach_messages (id, user_id, role, body, client_id)
  values ('d1020000-0000-0000-0000-000000000001', :'A', 'user', 'Legs today?', :'C1');
insert into public.coach_messages (user_id, role, body, reply_to, model)
  values (:'A', 'coach', 'Front squats.', 'd1020000-0000-0000-0000-000000000001', 'claude-sonnet-5-5');
select pg_temp.fails($$insert into public.coach_messages (user_id, role, body, client_id)
  values ('b1020000-0000-0000-0000-00000000000a', 'user', 'again', 'c1020000-0000-0000-0000-000000000001')$$,
  'the same client_id twice for one person is refused');
with r as (
  insert into public.coach_messages (user_id, role, body, client_id)
  values (:'A', 'user', 'again', :'C1') on conflict (user_id, client_id) where client_id is not null do nothing
  returning id)
select pg_temp.ok((select count(*) = 0 from r), 'a resend finds the saved message (on conflict do nothing)');
insert into public.coach_messages (user_id, role, body, client_id) values (:'B', 'user', 'Arms?', :'C1');
select pg_temp.ok(true, 'another person may use the same client_id');
select pg_temp.fails($$insert into public.coach_messages (user_id, role, body, client_id)
  values ('b1020000-0000-0000-0000-00000000000a', 'coach', 'x', gen_random_uuid())$$, 'a coach reply has no client_id');
select pg_temp.fails($$insert into public.coach_messages (user_id, role, body, reply_to)
  values ('b1020000-0000-0000-0000-00000000000a', 'user', 'x', 'd1020000-0000-0000-0000-000000000001')$$, 'a user turn has no reply_to');

-- A reads their own message and reply; B sees nothing of A's; nobody writes the columns from the app.
select pg_temp.act_as(:'A');
select pg_temp.ok((select r.reply_to = m.id from public.coach_messages m join public.coach_messages r on r.reply_to = m.id
                   where m.client_id = :'C1'), 'A reads the reply linked to their message');
select pg_temp.fails($$update public.coach_messages set client_id = gen_random_uuid()$$, 'a person cannot change client_id');
select pg_temp.fails($$insert into public.coach_messages (user_id, role, body, client_id)
  values ('b1020000-0000-0000-0000-00000000000a', 'user', 'x', gen_random_uuid())$$, 'a person cannot write a message');
select pg_temp.act_as(:'B');
select pg_temp.ok((select count(*) = 1 from public.coach_messages), 'B reads only their own message');

-- A deletes their question: the reply stays, reply_to is emptied.
select pg_temp.act_as(:'A');
delete from public.coach_messages where client_id = :'C1';
select pg_temp.ok((select count(*) = 1 and bool_and(reply_to is null) from public.coach_messages), 'the reply stays without reply_to');
rollback;
