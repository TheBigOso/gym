-- Server wave 2, stream s1: "Use last time" and "Use standard" on workout_settings (GYM-89.5). Rolls back at the end.
\set ON_ERROR_STOP 1
\set A 'a1000000-0000-0000-0000-00000000000a'
\set B 'a1000000-0000-0000-0000-00000000000b'

create function pg_temp.ok(c boolean, label text) returns void language plpgsql as $$
begin if c is not true then raise exception 'FAILED: %', label; end if; end $$;
create function pg_temp.fails(stmt text, label text) returns void language plpgsql as $$
begin
  begin execute stmt; exception when others then return; end;
  raise exception 'FAILED: % (no error)', label;
end $$;
create function pg_temp.act_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  execute 'set local role authenticated';
end $$;
create function pg_temp.as_db_owner() returns void language plpgsql as $$
begin perform set_config('request.jwt.claims', '', true); execute 'reset role'; end $$;
create function pg_temp.as_anon() returns void language plpgsql as $$
begin perform set_config('request.jwt.claims', '{"role": "anon"}', true); execute 'set local role anon'; end $$;

insert into auth.users (id, email) values (:'A', 'a10000@test.local'), (:'B', 'b10000@test.local');
select pg_temp.act_as(:'A'); select public.create_profile('Ann', 'UTC') is not null;
select pg_temp.act_as(:'B'); select public.create_profile('Ben', 'UTC') is not null;

-- Both switches start on.
select pg_temp.act_as(:'A');
select pg_temp.ok((select use_last_time and use_standard from public.workout_settings where user_id = :'A'), 'both start on');

-- The sync's direct update of its own row (the columns in sync/rules.ts).
update public.workout_settings set use_last_time = false where user_id = :'A';
select pg_temp.ok((select not use_last_time and use_standard from public.workout_settings where user_id = :'A'), 'own update');
-- The sync's upsert of every column in sync/rules.ts.
insert into public.workout_settings as w (user_id, goal, style, standard_sets, standard_reps, units, use_last_time, use_standard)
values (:'A', 'strength', 'straight', 4, 10, 'kg', false, false)
on conflict (user_id) do update set use_last_time = excluded.use_last_time, use_standard = excluded.use_standard, units = excluded.units;
select pg_temp.ok((select not use_last_time and not use_standard and units = 'kg' from public.workout_settings where user_id = :'A'), 'own upsert');

-- save_workout_choices: a null leaves that switch alone.
select pg_temp.ok((select use_standard and not use_last_time from public.save_workout_choices(null, true)), 'save one switch');
select pg_temp.ok((select use_last_time and use_standard from public.save_workout_choices(new_use_last_time => true)), 'save the other');
select pg_temp.ok((select use_last_time and use_standard from public.save_workout_choices()), 'nothing given changes nothing');
-- save_workout_settings still works and leaves the switches alone.
select public.save_workout_choices(false, false) is not null;
select pg_temp.ok((select goal = 'endurance' and not use_last_time and not use_standard
                   from public.save_workout_settings('endurance', 'pyramid')), 'goal and style save keeps the switches');

-- B never reads or changes A's switches.
select pg_temp.act_as(:'B');
select pg_temp.ok((select count(*) from public.workout_settings where user_id = :'A') = 0, 'B reads nothing of A');
update public.workout_settings set use_last_time = true where user_id = :'A';
select pg_temp.ok((select use_last_time and use_standard from public.save_workout_choices(true, true)), 'B saves only B');
select pg_temp.as_db_owner();
select pg_temp.ok((select not use_last_time and not use_standard from public.workout_settings where user_id = :'A'), 'A untouched by B');
select pg_temp.ok((select use_last_time and use_standard from public.workout_settings where user_id = :'B'), 'B saved');

-- Signed out: no call, no row.
select pg_temp.as_anon();
select pg_temp.fails($$select public.save_workout_choices(true, true)$$, 'anon cannot call');
select pg_temp.fails($$select 1 from public.workout_settings$$, 'anon cannot read');
select pg_temp.as_db_owner();
select pg_temp.ok(not has_function_privilege('anon', 'public.save_workout_choices(boolean, boolean)', 'execute'), 'anon has no execute');
select pg_temp.ok(has_column_privilege('authenticated', 'public.workout_settings', 'use_standard', 'update'), 'update grant');
select pg_temp.ok(not has_column_privilege('authenticated', 'public.workout_settings', 'user_id', 'update'), 'user_id still fixed');
rollback;
