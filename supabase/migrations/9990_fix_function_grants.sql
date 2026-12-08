-- Server wave 1 fixes from validation: who may run each function (runs last, after every other migration).
-- A real Supabase project grants EXECUTE on every new function in public to anon and authenticated by default,
-- so "revoke ... from public" alone leaves them open. This sweep, over every function in public and private that
-- is not part of an extension:
-- * removes EXECUTE from PUBLIC and anon, then gives anon back only the catalog calls a signed-out visitor needs
--   (catalog_version, catalog_changes, search_catalog, library_search and the word helpers those two run);
-- * removes EXECUTE from anon and authenticated on every trigger function (triggers run without it);
-- * removes EXECUTE from authenticated on functions only the server may run.
-- A migration added after this one must revoke for itself (the guard test 9990 checks every function).

do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as fn, p.prorettype = 'pg_catalog.trigger'::regtype as is_trigger
      from pg_catalog.pg_proc p
      join pg_catalog.pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'private')
       and p.prokind in ('f', 'p')
       and p.proname <> 'test_as' -- the local test helper only exists in the test stand-in
       and not exists (select 1 from pg_catalog.pg_depend d
                        where d.classid = 'pg_catalog.pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
  loop
    execute format('revoke execute on function %s from public, anon', f.fn);
    if f.is_trigger then
      execute format('revoke execute on function %s from authenticated', f.fn);
    end if;
  end loop;
end $$;

-- Signed-out visitors: the catalog only.
grant execute on function public.catalog_version(), public.catalog_changes(bigint),
  public.search_catalog(text, integer, boolean), public.library_search(text, text[]),
  public.catalog_words(text), public.catalog_typed_words(text) to anon;

-- Server only.
revoke execute on function public.purge_removed_saved_workouts(timestamptz) from authenticated;
