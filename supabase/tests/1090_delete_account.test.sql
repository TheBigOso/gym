-- Accounts: Delete account, the data side (GYM-208, GYM-197). Every row of the person goes, other people's rows stay,
-- name#tag is free at once, the Storage files are listed for the service, the owner cannot be deleted, and a guard
-- fails if any stream's table could keep a person's rows after delete. Rolls back at the end.
\set ON_ERROR_STOP 1
\set O 'a9000000-0000-0000-0000-00000000000f'
\set A 'a9000000-0000-0000-0000-000000000001'
\set B 'a9000000-0000-0000-0000-000000000002'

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

-- ---------- The guard: no table may keep a person's rows after delete ----------
-- Every foreign key to auth.users or public.profiles must cascade or set null, or its table must be registered
-- in private.account_data for that column. Runs over every stream's tables once they are merged.
select pg_temp.ok(not exists (
  select 1
  from pg_constraint c
  join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
  where c.contype = 'f'
    and c.confrelid in ('auth.users'::regclass, 'public.profiles'::regclass)
    and c.confdeltype not in ('c', 'n')
    and not exists (select 1 from private.account_data d where d.table_name = c.conrelid and d.user_column = a.attname)
), 'every foreign key to a person cascades, sets null, or is registered for delete account');
-- Every public table with a user_id column is reached by delete account (registered, or cascading from a person).
select pg_temp.ok(not exists (
  select 1 from information_schema.columns col
  join information_schema.tables tab on tab.table_schema = col.table_schema and tab.table_name = col.table_name
  where col.table_schema = 'public' and col.column_name = 'user_id'
    and tab.table_type = 'BASE TABLE' -- views (training_done_sets) hold no rows of their own
    and not exists (select 1 from private.account_data d
                    where d.table_name = format('%I.%I', col.table_schema, col.table_name)::regclass and d.user_column = 'user_id')
    and not exists (select 1 from pg_constraint c
                    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
                    where c.contype = 'f' and c.conrelid = format('%I.%I', col.table_schema, col.table_name)::regclass
                      and a.attname = 'user_id' and c.confdeltype = 'c'
                      and c.confrelid in ('auth.users'::regclass, 'public.profiles'::regclass))
), 'every user_id column is registered or cascades from the person');
-- Every registered table and column exists.
select pg_temp.ok(not exists (
  select 1 from private.account_data d
  where not exists (select 1 from pg_attribute a where a.attrelid = d.table_name and a.attname = d.user_column and not a.attisdropped)
), 'every registered column exists');

-- A stand-in for another stream's table that names Storage files and does NOT cascade, to prove the hook works.
create table public.zz_test_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  storage_path text not null
);
insert into private.account_data (table_name, user_column, delete_order, storage_bucket, storage_path_column, stream)
values ('public.zz_test_photos', 'user_id', 450, 'progress-photos', 'storage_path', 'test');

-- ---------- People with data everywhere ----------
insert into auth.users (id, email) values (:'O', 'o@test.local'), (:'A', 'a@test.local'), (:'B', 'b@test.local');
select pg_temp.act_as(:'O'); select public.create_profile('Ryan') is not null;
select pg_temp.act_as(:'A'); select public.create_profile('Gone Soon') is not null;
select public.register_push_token('tok-a', 'ios');
select pg_temp.act_as(:'B'); select public.create_profile('Stays') is not null;
select public.register_push_token('tok-b', 'web');
select pg_temp.as_db_owner();
select set_config('app.owner_change', 'allow', true);
insert into public.account_roles (user_id, role) values (:'O', 'owner');
select set_config('app.owner_change', '', true);
select pg_temp.as_service();
select (public.service_set_entitlement(:'A', 'pro', 'monthly', 'web', false, null, now() + interval '20 days')).plan;
insert into public.billing_events (id, user_id, kind, payload) values ('evt_a', :'A', 'CANCELLATION', '{}');
insert into public.pro_end_notices (user_id, period_ends_at, days_before, channel) values (:'A', now() + interval '20 days', 14, 'email');
insert into public.zz_test_photos (user_id, storage_path) values (:'A', :'A' || '/front-1.jpg'), (:'B', :'B' || '/front-1.jpg');
select pg_temp.act_as(:'A'); select public.set_avatar(:'A' || '/me.jpg');
select pg_temp.as_db_owner();
insert into public.friendships (requester_id, addressee_id, status, responded_at) values (:'O', :'A', 'accepted', now());
select pg_temp.act_as(:'O', 'aal2'); select (public.grant_developer(:'A')).role;
select pg_temp.as_db_owner();
select profile_name as a_name, tag_number as a_tag from public.profiles where id = :'A' \gset
select pg_temp.as_service();
select pg_temp.ok((select count(*) >= 9 from public.account_rows_left(:'A')), 'A has rows in at least 9 tables before delete');

-- ---------- Only the service can delete ----------
select pg_temp.act_as(:'A');
select pg_temp.fails(format('select public.delete_account(%L)', :'A'), 'a user cannot call delete_account, even on self');
select pg_temp.fails(format('select public.delete_account(%L)', :'B'), 'a user cannot delete someone else');
select pg_temp.fails(format('select * from public.account_rows_left(%L)', :'B'), 'a user cannot count someone else''s rows');
select pg_temp.fails(format('select * from public.account_storage_files(%L)', :'B'), 'a user cannot list someone else''s files');
select pg_temp.as_service();
select pg_temp.fails(format('select public.delete_account(%L)', :'O'), 'the owner account cannot be deleted', 'owner_protected');

-- ---------- The delete ----------
select pg_temp.ok((select count(*) = 2 from public.account_storage_files(:'A')), 'the service gets A''s two files to remove');
select public.delete_account(:'A') as result \gset
select pg_temp.ok(jsonb_array_length((:'result'::jsonb) -> 'storage_files') = 2, 'delete returns the files: picture and photo');
select pg_temp.ok(((:'result'::jsonb) -> 'deleted' ->> 'public.zz_test_photos.user_id')::int = 1, 'the other stream''s registered row went');
select pg_temp.ok(((:'result'::jsonb) -> 'deleted' ->> 'public.profiles.id')::int = 1, 'the profile went');
select pg_temp.ok((select count(*) = 0 from public.account_rows_left(:'A')), 'no row of A is left in any registered table');
select pg_temp.ok((select count(*) = 0 from public.profile_cards where id = :'A'), 'A''s card is gone');
select pg_temp.ok((select count(*) = 0 from public.account_roles where user_id = :'A'), 'A''s developer status is gone');
select pg_temp.ok((select count(*) = 0 from public.push_tokens where token = 'tok-a'), 'A''s device token is gone');

-- Other people's rows stay.
select pg_temp.ok((select count(*) = 1 from public.profiles where id = :'B'), 'B''s profile stays');
select pg_temp.ok((select count(*) = 1 from public.zz_test_photos where user_id = :'B'), 'B''s photo stays');
select pg_temp.ok((select count(*) = 1 from public.push_tokens where token = 'tok-b'), 'B''s token stays');
select pg_temp.ok((select count(*) = 1 from public.account_roles where user_id = :'O'), 'the owner stays');

-- name#tag is free for others at once (GYM-197).
select pg_temp.act_as(:'B');
select pg_temp.ok(public.tag_available(:'a_name', :a_tag), 'A''s name and number are free right away');

-- The service then deletes the login; nothing blocks it.
select pg_temp.as_db_owner();
delete from auth.users where id = :'A';
select pg_temp.ok((select count(*) = 0 from auth.users where id = :'A'), 'the login is deleted');

rollback;
