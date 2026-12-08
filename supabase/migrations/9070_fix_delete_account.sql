-- Server wave 1 fixes from validation: Delete account (GYM-208).
-- 1. delete_account(target) now also clears the person's id from other people's rows that only mention them
--    (every single-column foreign key to auth.users or profiles that is "on delete set null" and not registered in
--    private.account_data: for example notifications.from_user_id, exercise_youtube_videos.added_by,
--    dev_tickets.created_by, account_roles.granted_by, lift_reviews.reviewed_by). Before, that waited for the login
--    itself to be deleted, so a failed last step left the id behind.
-- 2. public.delete_account() with no arguments: the Rust service's endpoint. The service checks the token, then runs
--    it inside `set local role authenticated` with the person's claims, so it can only ever delete the caller.
--    Calls that come straight through the Supabase API (PostgREST logs in as `authenticator`) are refused, because
--    only the service also removes the Storage files and the login. Returns the same report as delete_account(id),
--    including the Storage files the service must delete.

create or replace function public.delete_account(target uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  t record;
  n bigint;
  counts jsonb := '{}'::jsonb;
  cleared jsonb := '{}'::jsonb;
  files jsonb;
begin
  if target is null then
    raise exception 'No account given.' using hint = 'no_account';
  end if;
  if private.is_owner(target) then
    raise exception 'The owner account cannot be deleted from the app.' using hint = 'owner_protected';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('bucket', f.bucket, 'path', f.path)), '[]'::jsonb)
    into files from public.account_storage_files(target) f;
  -- Other people's rows that mention the person: the mention goes, the row stays.
  for t in
    select c.conrelid::regclass as table_name, a.attname as column_name
      from pg_catalog.pg_constraint c
      join pg_catalog.pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
     where c.contype = 'f'
       and c.confrelid in ('auth.users'::regclass, 'public.profiles'::regclass)
       and c.confdeltype = 'n'
       and pg_catalog.array_length(c.conkey, 1) = 1
       and not exists (select 1 from private.account_data d where d.table_name = c.conrelid and d.user_column = a.attname)
     order by 1, 2
  loop
    execute format('update %s set %I = null where %I = $1', t.table_name, t.column_name, t.column_name) using target;
    get diagnostics n = row_count;
    cleared := cleared || jsonb_build_object(t.table_name::text || '.' || t.column_name, n);
  end loop;
  for t in
    select a.table_name, a.user_column from private.account_data a order by a.delete_order, a.table_name::text
  loop
    execute format('delete from %s where %I = $1', t.table_name, t.user_column) using target;
    get diagnostics n = row_count;
    counts := counts || jsonb_build_object(t.table_name::text || '.' || t.user_column, n);
  end loop;
  return jsonb_build_object('account', target, 'deleted', counts, 'cleared', cleared, 'storage_files', files);
end $$;

create or replace function public.delete_account() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if session_user::text = 'authenticator' then
    raise exception 'Delete account goes through the gymbro service.' using hint = 'use_service', errcode = '42501';
  end if;
  if me is null then
    raise exception 'Sign in first.' using hint = 'not_signed_in', errcode = '42501';
  end if;
  return public.delete_account(me);
end $$;

revoke execute on function public.delete_account(uuid) from public, anon, authenticated;
grant execute on function public.delete_account(uuid) to service_role;
revoke execute on function public.delete_account() from public, anon, service_role;
grant execute on function public.delete_account() to authenticated;
