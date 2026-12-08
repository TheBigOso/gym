-- Server wave 1 fixes from validation: guard over every function (9080, 9990). The test stand-in grants every new
-- function to anon and authenticated, as a real Supabase project does, so this catches a migration that forgot to
-- revoke. Rolls back at the end.
\set ON_ERROR_STOP 1
create temporary table fns as
  select p.oid, p.oid::regprocedure::text as fn, p.prosecdef, p.proconfig,
         p.prorettype = 'pg_catalog.trigger'::regtype as is_trigger
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname in ('public', 'private') and p.prokind in ('f', 'p') and p.proname <> 'test_as'
     and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e');

do $$
declare bad text;
begin
  -- Signed-out visitors run only the catalog calls.
  select string_agg(fn, ', ') into bad from fns
   where has_function_privilege('anon', oid, 'execute')
     and fn not in ('catalog_version()', 'catalog_changes(bigint)', 'search_catalog(text,integer,boolean)',
                    'library_search(text,text[])', 'catalog_words(text)', 'catalog_typed_words(text)');
  if bad is not null then raise exception 'FAILED: anon can run %', bad; end if;
  -- Nobody runs a trigger function directly.
  select string_agg(fn, ', ') into bad from fns
   where is_trigger and (has_function_privilege('anon', oid, 'execute') or has_function_privilege('authenticated', oid, 'execute'));
  if bad is not null then raise exception 'FAILED: trigger functions callable: %', bad; end if;
  -- PUBLIC holds no EXECUTE on any of them.
  select string_agg(fn, ', ') into bad from fns f
   where exists (select 1 from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                  where p.oid = f.oid and a.grantee = 0 and a.privilege_type = 'EXECUTE');
  if bad is not null then raise exception 'FAILED: PUBLIC can run %', bad; end if;
  -- Server-only functions are closed to signed-in people.
  select string_agg(fn, ', ') into bad from fns
   where has_function_privilege('authenticated', oid, 'execute')
     and fn in ('delete_account(uuid)', 'account_storage_files(uuid)', 'account_rows_left(uuid)',
                'service_set_entitlement(uuid,text,text,text,boolean,timestamp with time zone,timestamp with time zone,boolean,timestamp with time zone)',
                'purge_removed_saved_workouts(timestamp with time zone)', 'photo_post_paths(uuid,uuid)',
                'social_notify(uuid,text,uuid,uuid,text)', 'catalog_pending_version()', 'coach_take_message(uuid,date)',
                'coach_record_usage(uuid,date,bigint,bigint,numeric)', 'social_is_pro(uuid)', 'social_is_developer(uuid)',
                'social_register_account_data(text,text,integer,text,text)', 'social_are_friends(uuid,uuid)',
                'social_blocked_between(uuid,uuid)', 'social_setting(uuid,text)');
  if bad is not null then raise exception 'FAILED: signed-in people can run server-only %', bad; end if;
  -- Every security definer function runs with an empty search_path.
  select string_agg(fn, ', ') into bad from fns
   where prosecdef and (proconfig is null or not ('search_path=""' = any (proconfig)));
  if bad is not null then raise exception 'FAILED: definer functions without search_path '''': %', bad; end if;
end $$;

-- The catalog still answers signed-out visitors, and the app's calls still answer signed-in people.
select set_config('request.jwt.claims', '{"role": "anon"}', true);
set local role anon;
do $$ begin
  assert public.catalog_version() >= 0, 'anon reads the catalog version';
  assert (select count(*) from public.search_catalog('bench', 3)) > 0, 'anon searches the catalog';
  assert (select count(*) from public.library_search('bench', null)) > 0, 'anon lists the library';
  begin
    perform public.find_people('a');
    raise exception 'anon searched people';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select set_config('request.jwt.claims', '{"sub": "b9990000-0000-0000-0000-000000000001", "role": "authenticated"}', true);
set local role authenticated;
do $$ begin
  assert (select count(*) from public.stats_total(30, 'lb')) >= 0, 'signed-in people run their stats';
  assert (select count(*) from public.recently_removed_workouts()) = 0, 'signed-in people list Recently removed';
end $$;
rollback;
