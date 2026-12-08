-- Server wave 2, stream s1: the private avatars bucket and its file rules (GYM-94), and Delete account returning
-- every file a person has in Storage (GYM-208).
--
-- Files are named "<user id>/<name>.<jpg|jpeg|png|webp>" (the app uses "<user id>/<uuid>.<ext>"), then the app calls
-- set_avatar(path). profile_cards.avatar_path shows the path to others only while the person is Pro now (1030).
--
-- File rules in plain words (storage.objects, bucket avatars):
-- * Add or replace a file: signed in, Pro now, and only directly inside their own folder, with a plain file name
--   and a picture ending. No subfolders, no "..", nothing in anyone else's folder.
-- * Read a file: signed in, and the file is the picture on someone's card right now (so a Free person's or a
--   removed picture is not readable by others), or the file is in their own folder.
-- * Delete a file: signed in, only in their own folder, on any plan. (A person who is no longer Pro can still take
--   their own picture down; the plan said "while Pro" for every change, see docs/changes/GYM-94-server2-db.md.)
-- * Signed-out visitors read and write nothing. The service (service_role) is not bound by these rules.
-- * The bucket is private (files only through signed links), at most 2 MB a file, JPEG, PNG or WebP only. The
--   Storage API enforces the size and type; these rules enforce who and where.
--
-- Only on a database that has Supabase Storage (a real project, or the local stand-in in tests/auth-stub.sql).

do $$
begin
  if to_regclass('storage.buckets') is null or to_regclass('storage.objects') is null then
    raise notice 'No Storage schema here: the avatars bucket is not made.';
    return;
  end if;

  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
  on conflict (id) do update set
    public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

  execute 'drop policy if exists avatars_files_read on storage.objects';
  execute 'drop policy if exists avatars_files_add on storage.objects';
  execute 'drop policy if exists avatars_files_change on storage.objects';
  execute 'drop policy if exists avatars_files_delete on storage.objects';

  execute $p$create policy avatars_files_read on storage.objects for select to authenticated
    using (bucket_id = 'avatars'
           and ((storage.foldername(name))[1] = (select auth.uid())::text
                or exists (select 1 from public.profile_cards c where c.avatar_path = name)))$p$;

  execute $p$create policy avatars_files_add on storage.objects for insert to authenticated
    with check (bucket_id = 'avatars'
                and name ~ '^[0-9a-f-]{36}/[A-Za-z0-9_-]{1,64}\.(jpg|jpeg|png|webp)$'
                and split_part(name, '/', 1) = (select auth.uid())::text
                and private.is_pro((select auth.uid())))$p$;

  execute $p$create policy avatars_files_change on storage.objects for update to authenticated
    using (bucket_id = 'avatars'
           and split_part(name, '/', 1) = (select auth.uid())::text
           and private.is_pro((select auth.uid())))
    with check (bucket_id = 'avatars'
                and name ~ '^[0-9a-f-]{36}/[A-Za-z0-9_-]{1,64}\.(jpg|jpeg|png|webp)$'
                and split_part(name, '/', 1) = (select auth.uid())::text
                and private.is_pro((select auth.uid())))$p$;

  execute $p$create policy avatars_files_delete on storage.objects for delete to authenticated
    using (bucket_id = 'avatars' and split_part(name, '/', 1) = (select auth.uid())::text)$p$;
end $$;

-- The read rule looks pictures up by path.
create index if not exists profile_cards_avatar_path on public.profile_cards (avatar_path) where avatar_path is not null;

-- Delete account (GYM-208): before, account_storage_files returned only the paths the person's rows name (the
-- current picture in profiles.avatar_path, the progress photos). A person who replaced their picture left the old
-- files behind. Now it also returns every file in the person's own folder in each bucket that a registered table
-- names (avatars, progress-photos), once each. Same name, arguments and result as before; delete_account uses it.
create or replace function public.account_storage_files(target uuid)
returns table (bucket text, path text)
language plpgsql stable security definer set search_path = '' as $$
declare
  parts text[] := '{}';
  t record;
begin
  for t in
    select a.table_name, a.user_column, a.storage_bucket, a.storage_path_column
    from private.account_data a where a.storage_path_column is not null
    order by a.delete_order
  loop
    parts := parts || format(
      'select %L::text as bucket, %I::text as path from %s where %I = $1 and %I is not null',
      t.storage_bucket, t.storage_path_column, t.table_name, t.user_column, t.storage_path_column);
  end loop;
  if to_regclass('storage.objects') is not null then
    parts := parts || ('select o.bucket_id::text, o.name::text from storage.objects o'
      || ' where o.bucket_id in (select distinct a.storage_bucket from private.account_data a'
      || ' where a.storage_bucket is not null)'
      || ' and split_part(o.name, ''/'', 1) = $1::text');
  end if;
  if cardinality(parts) = 0 then
    return;
  end if;
  return query execute
    'select distinct f.bucket, f.path from (' || array_to_string(parts, ' union all ') || ') f order by 1, 2'
    using target;
end $$;
revoke execute on function public.account_storage_files(uuid) from public, anon, authenticated;
grant execute on function public.account_storage_files(uuid) to service_role;
