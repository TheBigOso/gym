-- Server wave 1 after the dev push: public.exercises_no_delete runs with a fixed, empty search_path (9100), and it
-- still refuses every delete of a catalog row. Rolls back at the end.
\set ON_ERROR_STOP 1
create function pg_temp.ok(c boolean, label text) returns void language plpgsql as $$
begin if c is not true then raise exception 'FAILED: %', label; end if; end $$;
select pg_temp.ok((select proconfig @> array['search_path=""'] from pg_proc where oid = 'public.exercises_no_delete()'::regprocedure),
  'exercises_no_delete has search_path pinned to empty');
-- No function in public or private is left without a fixed search_path (the advisor's warning).
select pg_temp.ok((select count(*) = 0 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                    where n.nspname in ('public', 'private') and p.prokind = 'f'
                      and p.proname <> 'test_as'
                      and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
                      and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')),
  'every function in public and private has a fixed search_path');
do $$ begin
  begin
    if not exists (select 1 from public.exercises) then return; end if; -- SKIP_SEED: no rows to try
    delete from public.exercises where id = (select id from public.exercises order by id limit 1);
    raise exception 'FAILED: a catalog row was deleted';
  exception when raise_exception then
    if sqlerrm not like 'Exercises are never deleted%' then raise; end if;
  end;
end $$;
rollback;
