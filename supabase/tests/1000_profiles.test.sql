-- Accounts: profiles, name rules, first-login step, profile cards, and no cross-user reads (GYM-11.6, GYM-97, GYM-01.5).
-- Runs in one transaction and rolls back at the end, so it leaves nothing behind.
\set ON_ERROR_STOP 1
\set A 'a0000000-0000-0000-0000-000000000001'
\set B 'a0000000-0000-0000-0000-000000000002'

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

insert into auth.users (id, email) values (:'A', 'a@test.local'), (:'B', 'b@test.local');

-- Name rules: the server repeats the app's checks.
select pg_temp.ok(public.name_problem('') is not null, 'empty name refused');
select pg_temp.ok(public.name_problem(repeat('x', 25)) is not null, '25 characters refused');
select pg_temp.ok(public.name_problem(repeat('x', 24)) is null, '24 characters accepted');
select pg_temp.ok(public.name_problem('Z') is null, 'one character accepted');
select pg_temp.ok(public.name_problem('a#b') is not null, '# refused');
select pg_temp.ok(public.name_problem('bad-name') is not null, 'dash refused');
select pg_temp.ok(public.name_problem('Zoë the_Lifter 9') is null, 'letters, numbers, spaces and underscores accepted');
select pg_temp.ok(public.name_problem('Admin') = 'That name is reserved. Pick another.', 'Admin is reserved');
select pg_temp.ok(public.name_problem('Gym Bro') is not null, 'the app name with a space is reserved');
select pg_temp.ok(public.name_problem('sup_port') is not null, 'reserved word with underscore is reserved');
select pg_temp.ok(public.name_problem('xxShitxx') = 'That name is not allowed. Pick another.', 'offensive word inside a name refused');
select pg_temp.ok(public.name_problem('Admiral') is null, 'a name that only starts like a reserved word is fine');

-- Signed out: no profile can be made, and nothing can be read.
select pg_temp.fails($$select public.create_profile('Nobody')$$, 'signed out cannot make a profile', 'not_signed_in');

-- The first-login step as A.
select pg_temp.act_as(:'A');
select pg_temp.fails($$select public.create_profile('Admin')$$, 'reserved name refused at first login', 'bad_name');
select pg_temp.fails($$select public.create_profile('Sam', 'Mars/Base')$$, 'unknown time zone refused', 'bad_time_zone');
select public.create_profile('  Sam  ', 'America/Los_Angeles') is not null as made;
select pg_temp.ok((select profile_name = 'Sam' and tag_number between 1 and 9999 and not tag_chosen
                   from public.profiles where id = :'A'), 'profile made with trimmed name and a server number');
select pg_temp.fails($$select public.create_profile('Sam again')$$, 'second profile refused', 'profile_exists');
select pg_temp.ok((select plan = 'free' from public.entitlements where user_id = :'A'), 'new account starts on Free');
select pg_temp.ok((select goal = 'muscle_size' and style = 'straight' and standard_sets = 4 and standard_reps = 10 and units = 'lb'
                   from public.workout_settings where user_id = :'A'), 'workout settings start at Muscle size, Straight sets 4 x 10, lb');
select pg_temp.ok((select push_enabled and friend_request and request_accepted and friend_record and comment_replies and pro_ending
                   from public.notification_prefs where user_id = :'A'), 'every notice starts on');
select pg_temp.ok((select reason = 'first_day' from public.ad_views where user_id = :'A'), 'first day recorded as ad free');
select tag_number as a_tag from public.profiles where id = :'A' \gset

-- A changes their own private fields.
update public.profiles set first_name = 'Ann', last_name = 'Private', phone = '555', birth_year = 1990,
  height_value = 70.5, height_unit = 'in' where id = :'A';
select pg_temp.ok((select first_name = 'Ann' from public.profiles where id = :'A'), 'owner changes own first name');

-- A cannot change the server-kept columns or make, remove rows directly.
select pg_temp.fails(format('update public.profiles set tag_number = 7777 where id = %L', :'A'), 'owner cannot set own number directly');
select pg_temp.fails(format('update public.profiles set profile_name = %L where id = %L', 'Other', :'A'), 'owner cannot set own name directly');
select pg_temp.fails(format('update public.profiles set avatar_path = %L where id = %L', 'x', :'A'), 'owner cannot set picture directly');
select pg_temp.fails(format('update public.profiles set tag_chosen = true where id = %L', :'A'), 'owner cannot mark number as chosen');
select pg_temp.fails(format('update public.profiles set free_tag_choice = true where id = %L', :'A'), 'owner cannot give self a free number choice');
select pg_temp.fails(format('update public.profiles set name_changed_at = null where id = %L', :'A'), 'owner cannot reset the 30 day limit');
select pg_temp.fails(format('delete from public.profiles where id = %L', :'A'), 'owner cannot delete the profile row directly');
select pg_temp.fails(format('insert into public.profiles (id, profile_name, tag_number) values (%L, %L, 1)', :'B', 'Fake'), 'nobody inserts profiles directly');

-- B makes a profile with the same name in different capitals: allowed, different number.
select pg_temp.act_as(:'B');
select public.create_profile('SAM') is not null as made;
select pg_temp.ok((select tag_number <> :a_tag from public.profiles where id = :'B'), 'same name, different capitals, gets a different number');
select pg_temp.ok(not public.tag_available('sam', :a_tag), 'A''s pair shows as taken to B, ignoring capitals');
select pg_temp.ok(public.tag_available('Sam', (select tag_number from public.profiles where id = :'B')), 'own pair counts as free');
select pg_temp.ok(not public.tag_available('Admin', 5), 'reserved name is never available');
select pg_temp.ok(not public.tag_available('Sam', 0) and not public.tag_available('Sam', 10000), 'numbers outside 1 to 9999 refused');
select pg_temp.ok((select cardinality(public.suggest_tags('Sam', 5)) = 5
                   and not (:a_tag = any (public.suggest_tags('Sam', 50)))), 'suggestions never offer a held pair');

-- No cross-user reads of profiles: B sees only B's own row.
select pg_temp.ok((select count(*) = 0 from public.profiles where id = :'A'), 'B cannot read A''s profile');
select pg_temp.ok((select count(*) = 1 from public.profiles), 'B sees exactly one profile, their own');
select pg_temp.ok((select count(*) = 0 from public.entitlements where user_id = :'A'), 'B cannot read A''s plan');
select pg_temp.ok((select count(*) = 0 from public.workout_settings where user_id = :'A'), 'B cannot read A''s workout settings');
select pg_temp.ok((select count(*) = 0 from public.notification_prefs where user_id = :'A'), 'B cannot read A''s notification settings');
select pg_temp.ok((select count(*) = 0 from public.ad_views where user_id = :'A'), 'B cannot read A''s ad days');
update public.profiles set first_name = 'Hacked' where id = :'A';
update public.workout_settings set goal = 'hiit' where user_id = :'A';
update public.notification_prefs set push_enabled = false where user_id = :'A';

-- B sees A's card: name and number only.
select pg_temp.ok((select profile_name = 'Sam' and tag_number = :a_tag and avatar_path is null
                   from public.profile_cards where id = :'A'), 'B reads A''s name#tag on the card');
select pg_temp.ok(not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'profile_cards'
                  and column_name in ('first_name', 'last_name', 'phone', 'birth_year', 'email', 'height_value')),
                  'cards carry nothing private');
select pg_temp.fails(format('update public.profile_cards set profile_name = %L where id = %L', 'X', :'A'), 'nobody writes cards');
select pg_temp.fails(format('insert into public.profile_cards (id, profile_name, tag_number) values (%L, %L, 1)', :'B', 'X'), 'nobody inserts cards');

-- B's attempts above changed nothing.
select pg_temp.as_db_owner();
select pg_temp.ok((select first_name = 'Ann' from public.profiles where id = :'A'), 'B could not change A''s profile');
select pg_temp.ok((select goal = 'muscle_size' from public.workout_settings where user_id = :'A'), 'B could not change A''s settings');
select pg_temp.ok((select push_enabled from public.notification_prefs where user_id = :'A'), 'B could not change A''s notices');

-- The unique index is the final guard on name#tag, ignoring capitals.
select pg_temp.fails(format('update public.profiles set profile_name = %L, tag_number = %s where id = %L', 'sAm', :a_tag, :'B'),
  'database refuses a second sam#same-number');

-- Signed-out visitors read nothing.
set local role anon;
select pg_temp.fails('select * from public.profiles', 'anon cannot read profiles');
select pg_temp.fails('select * from public.profile_cards', 'anon cannot read cards');
select pg_temp.fails('select * from public.entitlements', 'anon cannot read plans');
select pg_temp.fails('select * from public.reserved_names', 'anon cannot read the reserved list');
select pg_temp.fails($$select public.create_profile('Anon')$$, 'anon cannot call create_profile');
reset role;

-- Signed-in users cannot read the reserved and offensive list.
select pg_temp.act_as(:'A');
select pg_temp.fails('select * from public.reserved_names', 'users cannot read the reserved list');
select pg_temp.as_db_owner();

rollback;
