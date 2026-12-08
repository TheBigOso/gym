-- Progress photos (GYM-12, GYM-174, GYM-175, GYM-176, GYM-207), photo consent (GYM-175) and photo
-- comparisons posted to friends (GYM-171, GYM-205). Replaces profile/store.ts photos, posts and
-- photoPermission. The files live in the private Storage bucket "progress-photos" under the owner's id;
-- these rows hold only the storage path. Photos are kept until the person deletes them.

create table public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  pose text not null check (pose in ('front', 'side', 'back', 'flexed')),
  -- "<user id>/<file name>" in the progress-photos bucket.
  storage_path text not null unique check (split_part(storage_path, '/', 1) = user_id::text and storage_path !~ '\.\.'),
  -- The day the photo was added; never changed (GYM-174).
  taken_on date not null default current_date,
  -- The latest body weight when the photo was added, as typed.
  body_weight numeric(5, 1) check (body_weight > 0),
  weight_unit text check (weight_unit in ('lb', 'kg')),
  created_at timestamptz not null default now(),
  check ((body_weight is null) = (weight_unit is null))
);
create index progress_photos_user_pose on public.progress_photos (user_id, pose, taken_on desc);

-- Row rules in plain words: private. Only the owner sees, adds and deletes their photos; nobody else,
-- friends included, ever reads a row. A photo is never edited. Friends see a posted comparison only
-- through short-lived signed links the service makes (photo_post_paths).
alter table public.progress_photos enable row level security;
create policy progress_photos_read_own on public.progress_photos for select to authenticated using (user_id = auth.uid());
create policy progress_photos_add_own on public.progress_photos for insert to authenticated with check (user_id = auth.uid());
create policy progress_photos_delete_own on public.progress_photos for delete to authenticated using (user_id = auth.uid());
revoke all on public.progress_photos from anon, authenticated;
grant select, insert, delete on public.progress_photos to authenticated;

-- Permission before the first photo comparison (GYM-175). Posting needs the same permission.
create table public.photo_analysis_consent (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  status text not null check (status in ('allowed', 'not_now')),
  decided_at timestamptz not null default now()
);
-- Row rules in plain words: own row only.
alter table public.photo_analysis_consent enable row level security;
create policy photo_analysis_consent_own on public.photo_analysis_consent for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.photo_analysis_consent from anon, authenticated;
grant select, insert, update, delete on public.photo_analysis_consent to authenticated;

-- A comparison posted to friends: one pose, two photos and their dates. There is no column for the
-- What changed text, its estimate or body weight, so they cannot leak through a post (GYM-171).
-- Deleting either photo deletes the post. Remove marks it removed (GYM-205).
create table public.photo_comparison_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  pose text not null check (pose in ('front', 'side', 'back', 'flexed')),
  last_photo_id uuid not null references public.progress_photos (id) on delete cascade,
  today_photo_id uuid not null references public.progress_photos (id) on delete cascade,
  last_taken_on date not null,
  today_taken_on date not null,
  posted_at timestamptz not null default now(),
  removed_at timestamptz,
  check (last_photo_id <> today_photo_id)
);
create unique index photo_comparison_posts_one_live_per_pose on public.photo_comparison_posts (user_id, pose) where removed_at is null;
create index photo_comparison_posts_feed on public.photo_comparison_posts (user_id, posted_at desc) where removed_at is null;

-- Row rules in plain words: the owner sees their own posts; accepted friends (no block either way) see
-- posts that are not removed. A Free friend sees them too, and posts stay up if the poster goes back to
-- Free. Posting and removing go through post_photo_comparison and remove_photo_post.
alter table public.photo_comparison_posts enable row level security;
create policy photo_comparison_posts_read on public.photo_comparison_posts for select to authenticated
  using (user_id = auth.uid() or (removed_at is null and public.social_is_friend(user_id)));
revoke all on public.photo_comparison_posts from anon, authenticated;
grant select on public.photo_comparison_posts to authenticated;

-- Post this comparison to friends. Pro only, needs photo permission, both photos the poster's own and the
-- same pose. A new post for a pose replaces the old one.
create or replace function public.post_photo_comparison(last_id uuid, today_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  a public.progress_photos;
  b public.progress_photos;
  made uuid;
begin
  if not public.social_is_pro(me) then
    raise exception 'pro_only';
  end if;
  if not exists (select 1 from public.photo_analysis_consent c where c.user_id = me and c.status = 'allowed') then
    raise exception 'needs_permission';
  end if;
  select * into a from public.progress_photos p where p.id = last_id and p.user_id = me;
  select * into b from public.progress_photos p where p.id = today_id and p.user_id = me;
  if a.id is null or b.id is null or a.id = b.id then
    raise exception 'not_your_photos';
  end if;
  if a.pose <> b.pose then
    raise exception 'different_poses';
  end if;
  update public.photo_comparison_posts set removed_at = now() where user_id = me and pose = a.pose and removed_at is null;
  insert into public.photo_comparison_posts (user_id, pose, last_photo_id, today_photo_id, last_taken_on, today_taken_on)
  values (me, a.pose, a.id, b.id, a.taken_on, b.taken_on)
  returning id into made;
  return made;
end $$;

-- Remove on the person's own post: gone for every friend at once; the photos stay private.
create or replace function public.remove_photo_post(post uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.photo_comparison_posts set removed_at = now()
   where id = post and user_id = auth.uid() and removed_at is null;
  return found;
end $$;

-- Delete all my photos (GYM-207): deletes every photo row (posts go with them) and returns the storage
-- paths so the app or the service removes the files. The account and everything else stay.
create or replace function public.delete_all_my_photos() returns setof text
language sql security definer set search_path = '' as $$
  delete from public.progress_photos where user_id = auth.uid() returning storage_path
$$;

-- For the service only: the two storage paths of a post, when this viewer may see it right now
-- (the owner, or an accepted friend with no block and the post not removed). The service signs them
-- for a short time.
create or replace function public.photo_post_paths(viewer uuid, post uuid)
returns table (last_path text, today_path text)
language sql stable security definer set search_path = '' as $$
  select a.storage_path, b.storage_path
  from public.photo_comparison_posts p
  join public.progress_photos a on a.id = p.last_photo_id
  join public.progress_photos b on b.id = p.today_photo_id
  where p.id = post
    and (p.user_id = viewer
         or (p.removed_at is null
             and public.social_are_friends(viewer, p.user_id)
             and not public.social_blocked_between(viewer, p.user_id)))
$$;

revoke execute on function public.post_photo_comparison(uuid, uuid), public.remove_photo_post(uuid),
  public.delete_all_my_photos(), public.photo_post_paths(uuid, uuid) from public, anon, authenticated;
grant execute on function public.post_photo_comparison(uuid, uuid), public.remove_photo_post(uuid),
  public.delete_all_my_photos() to authenticated;
grant execute on function public.photo_post_paths(uuid, uuid) to service_role;

-- The private Storage bucket and its rules. Only on a real Supabase project (the local test database has
-- no storage schema). Rules in plain words: a person reads, adds and deletes files only in their own folder.
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public) values ('progress-photos', 'progress-photos', false)
    on conflict (id) do update set public = false;
    execute $p$create policy progress_photos_files_read on storage.objects for select to authenticated
      using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
    execute $p$create policy progress_photos_files_add on storage.objects for insert to authenticated
      with check (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
    execute $p$create policy progress_photos_files_delete on storage.objects for delete to authenticated
      using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
  end if;
end $$;

-- Delete account (GYM-208): this file's tables in private.account_data (supabase/SHAPES.md; social uses 400 to 499).
do $$ begin
  perform public.social_register_account_data(t, c, o, b, p) from (values
  ('public.photo_comparison_posts', 'user_id', 405, null, null),
  ('public.progress_photos', 'user_id', 406, 'progress-photos', 'storage_path'),
  ('public.photo_analysis_consent', 'user_id', 407, null, null)
  ) as r (t, c, o, b, p);
end $$;
