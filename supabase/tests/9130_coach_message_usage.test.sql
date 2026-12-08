-- Server wave 1 after the dev push: coach replies carry their model, token counts and cost (9110), written only by
-- the service; a person still reads only their own conversation and can never write these columns. Rolls back.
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
\set A 'b9130000-0000-0000-0000-000000000001'
\set B 'b9130000-0000-0000-0000-000000000002'
insert into auth.users (id, email) values (:'A', 'a@t9130.local'), (:'B', 'b@t9130.local');

select pg_temp.ok((select array_agg(column_name::text || ':' || data_type order by column_name)
                     = '{cost_cents:numeric,model:text,tokens_in:integer,tokens_out:integer}'
                   from information_schema.columns
                   where table_schema = 'public' and table_name = 'coach_messages'
                     and column_name in ('model', 'tokens_in', 'tokens_out', 'cost_cents')), 'the four columns exist with their types');
select pg_temp.ok((select numeric_precision = 10 and numeric_scale = 4 from information_schema.columns
                   where table_schema = 'public' and table_name = 'coach_messages' and column_name = 'cost_cents'), 'cost_cents is numeric(10, 4)');

-- The service writes both turns, the reply with its usage (the shape services/crates/clients coach.rs writes).
select pg_temp.as_service();
insert into public.coach_messages (user_id, role, body) values (:'A', 'user', 'Legs today?');
insert into public.coach_messages (user_id, role, body, model, tokens_in, tokens_out, cost_cents)
  values (:'A', 'coach', 'Front squats, 4 sets of 6.', 'claude-sonnet-5-5', 1200, 300, 0.5400);
select pg_temp.fails($$insert into public.coach_messages (user_id, role, body, tokens_in) values ('b9130000-0000-0000-0000-000000000001', 'coach', 'x', -1)$$, 'negative tokens refused');
select pg_temp.fails($$insert into public.coach_messages (user_id, role, body, cost_cents) values ('b9130000-0000-0000-0000-000000000001', 'coach', 'x', -0.01)$$, 'negative cost refused');

-- A reads their own reply with its usage; B reads nothing of A's.
select pg_temp.act_as(:'A');
select pg_temp.ok((select model = 'claude-sonnet-5-5' and tokens_in = 1200 and tokens_out = 300 and cost_cents = 0.54
                   from public.coach_messages where role = 'coach'), 'owner reads model, tokens and cost of their reply');
select pg_temp.ok((select count(*) = 1 and bool_and(model is null) from public.coach_messages where role = 'user'), 'user turns leave them empty');
select pg_temp.fails($$insert into public.coach_messages (user_id, role, body, model) values ('b9130000-0000-0000-0000-000000000001', 'coach', 'fake', 'x')$$, 'a person cannot write a coach reply');
select pg_temp.fails($$update public.coach_messages set cost_cents = 0$$, 'a person cannot change the cost');
select pg_temp.act_as(:'B');
select pg_temp.ok((select count(*) = 0 from public.coach_messages), 'another person reads none of it');
select pg_temp.as_anon();
select pg_temp.fails($$select count(*) from public.coach_messages$$, 'signed out reads nothing');
rollback;
