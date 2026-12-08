-- Accounts stream, part 10: Delete account, the data side (GYM-208, GYM-197).
--
-- How the whole delete runs (the Rust service, crates/api, owns the steps around this function):
--   1. The app asks twice, then calls the service with the person's token. The service checks the token.
--   2. The service calls public.account_storage_files(id) and deletes those files from Storage
--      (avatars, progress photos and anything other streams register).
--   3. The service calls public.delete_account(id): every row of the person in every registered table is removed
--      in one transaction, and name#tag is free for others at once (GYM-197).
--   4. The service deletes the auth user (Supabase admin API), which signs out every device. Any table that points
--      at auth.users or profiles with on delete cascade is cleared again by that step, as a second net.
--   5. public.account_rows_left(id) must then return no rows (the GYM-208 check task uses it).
-- Other streams hook in by adding their tables to private.account_data (see supabase/SHAPES.md).

-- Every Storage file the person's rows name, from every registered table that has a path column.
create or replace function public.account_storage_files(target uuid)
returns table (bucket text, path text)
language plpgsql stable security definer set search_path = '' as $$
declare
  t record;
begin
  for t in
    select a.table_name, a.user_column, a.storage_bucket, a.storage_path_column
    from private.account_data a where a.storage_path_column is not null
    order by a.delete_order
  loop
    return query execute format(
      'select %L::text, %I::text from %s where %I = $1 and %I is not null',
      t.storage_bucket, t.storage_path_column, t.table_name, t.user_column, t.storage_path_column
    ) using target;
  end loop;
end $$;

-- Removes every row of the person from every registered table, smallest delete_order first, and returns
-- how many rows went from each table and the Storage files the rows named.
-- The owner account cannot be deleted this way (the owner row is set and removed by hand in SQL).
create or replace function public.delete_account(target uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  t record;
  n bigint;
  counts jsonb := '{}'::jsonb;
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
  for t in
    select a.table_name, a.user_column from private.account_data a order by a.delete_order, a.table_name::text
  loop
    execute format('delete from %s where %I = $1', t.table_name, t.user_column) using target;
    get diagnostics n = row_count;
    counts := counts || jsonb_build_object(t.table_name::text || '.' || t.user_column, n);
  end loop;
  return jsonb_build_object('account', target, 'deleted', counts, 'storage_files', files);
end $$;

-- Rows of the person still in any registered table. Empty after a complete delete (GYM-208 check task).
create or replace function public.account_rows_left(target uuid)
returns table (table_name text, user_column text, rows_left bigint)
language plpgsql stable security definer set search_path = '' as $$
declare
  t record;
  n bigint;
begin
  for t in select a.table_name, a.user_column from private.account_data a order by a.delete_order loop
    execute format('select count(*) from %s where %I = $1', t.table_name, t.user_column) into n using target;
    if n > 0 then
      table_name := t.table_name::text; user_column := t.user_column::text; rows_left := n;
      return next;
    end if;
  end loop;
end $$;

revoke execute on function public.account_storage_files(uuid) from public, anon, authenticated;
revoke execute on function public.delete_account(uuid) from public, anon, authenticated;
revoke execute on function public.account_rows_left(uuid) from public, anon, authenticated;
grant execute on function public.account_storage_files(uuid) to service_role;
grant execute on function public.delete_account(uuid) to service_role;
grant execute on function public.account_rows_left(uuid) to service_role;
