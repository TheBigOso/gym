-- Server wave 1 fixes from validation: the Photos sharing switch (GYM-20, GYM-171).
-- 4030 and 4040 let every accepted friend see a posted photo comparison whatever the poster's Photos switch said.
-- Rules in plain words now: the poster always sees their own posts. An accepted friend (no block either way) sees a
-- post that is not removed only while the poster's "Progress photos" sharing switch is on (off by default). A Free
-- friend sees it the same as a Pro friend (Ryan, 2026-12-05). Turning the switch off hides every post at once; the
-- rows stay for the poster. The service signs photo links only under the same rule.

drop policy photo_comparison_posts_read on public.photo_comparison_posts;
create policy photo_comparison_posts_read on public.photo_comparison_posts for select to authenticated
  using (user_id = auth.uid() or (removed_at is null and public.friend_can_see(user_id, 'photos')));

-- The service's signed-link check: owner, or a friend allowed to see photos right now.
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
             and not public.social_blocked_between(viewer, p.user_id)
             and public.social_setting(p.user_id, 'photos')))
$$;

-- The feed checks the switches itself as well as through the row rules (same columns as 4040).
create or replace function public.activity_feed(max_rows integer default 30, before timestamptz default null)
returns table (post_id uuid, kind text, author_id uuid, payload jsonb, pose text, last_photo_id uuid,
               today_photo_id uuid, last_taken_on date, today_taken_on date, posted_at timestamptz,
               kudos_count bigint, kudos_by_me boolean)
language sql stable security invoker set search_path = '' as $$
  select * from (
    select a.id, a.kind, a.user_id, a.payload, null::text, null::uuid, null::uuid, null::date, null::date, a.created_at,
           (select count(*) from public.kudos k where k.activity_post_id = a.id),
           exists (select 1 from public.kudos k where k.activity_post_id = a.id and k.user_id = auth.uid())
    from public.activity_posts a
    where a.removed_at is null and (before is null or a.created_at < before)
      and (a.user_id = auth.uid() or public.friend_can_see(a.user_id, public.social_post_switch(a.kind)))
    union all
    select p.id, 'photos', p.user_id, '{}'::jsonb, p.pose, p.last_photo_id, p.today_photo_id, p.last_taken_on, p.today_taken_on, p.posted_at,
           (select count(*) from public.kudos k where k.photo_post_id = p.id),
           exists (select 1 from public.kudos k where k.photo_post_id = p.id and k.user_id = auth.uid())
    from public.photo_comparison_posts p
    where p.removed_at is null and (before is null or p.posted_at < before)
      and (p.user_id = auth.uid() or public.friend_can_see(p.user_id, 'photos'))
  ) feed
  order by 10 desc
  limit least(greatest(max_rows, 1), 100)
$$;
