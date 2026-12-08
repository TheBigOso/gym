-- Friends' activity on Social (screen 8) and kudos (GYM-87, GYM-25). Replaces social/store.ts posts and kudos.
-- Each kind of post needs the poster's matching sharing switch:
--   record -> stats; workout, streak and shared (a shared workout) -> workouts.
-- Photo comparisons are their own table (photo_comparison_posts). Turning a switch off hides those posts
-- from friends at once; the rows stay for the owner.

create table public.activity_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('record', 'workout', 'streak', 'shared')),
  -- What the card shows, for example {"exercise": "...", "lift": "225 lb for 3 reps"}. Small and loose.
  payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 8000),
  created_at timestamptz not null default now(),
  removed_at timestamptz
);
create index activity_posts_feed on public.activity_posts (user_id, created_at desc) where removed_at is null;

create or replace function public.social_post_switch(kind text) returns text
language sql immutable set search_path = '' as $$
  select case kind when 'record' then 'stats' else 'workouts' end
$$;

-- Row rules in plain words: the owner sees, adds and removes their own posts. An accepted friend (no block
-- either way) sees a post only while it is not removed and the poster's switch for that kind is on.
alter table public.activity_posts enable row level security;
create policy activity_posts_read on public.activity_posts for select to authenticated
  using (user_id = auth.uid()
         or (removed_at is null and public.friend_can_see(user_id, public.social_post_switch(kind))));
create policy activity_posts_add_own on public.activity_posts for insert to authenticated with check (user_id = auth.uid());
create policy activity_posts_remove_own on public.activity_posts for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy activity_posts_delete_own on public.activity_posts for delete to authenticated using (user_id = auth.uid());
revoke all on public.activity_posts from anon, authenticated;
grant select, delete on public.activity_posts to authenticated;
grant insert (id, kind, payload) on public.activity_posts to authenticated;
grant update (removed_at) on public.activity_posts to authenticated;

-- Kudos on an activity post or a photo comparison post. A second tap takes it back (delete).
create table public.kudos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  activity_post_id uuid references public.activity_posts (id) on delete cascade,
  photo_post_id uuid references public.photo_comparison_posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((activity_post_id is null) <> (photo_post_id is null))
);
create unique index kudos_once_activity on public.kudos (user_id, activity_post_id) where activity_post_id is not null;
create unique index kudos_once_photo on public.kudos (user_id, photo_post_id) where photo_post_id is not null;

-- Row rules in plain words: a person sees kudos only on posts they can see (never from someone blocked), gives kudos only as
-- themselves and only on posts they can see, and takes back only their own.
alter table public.kudos enable row level security;
create policy kudos_read on public.kudos for select to authenticated using (
  not public.social_blocked_with(kudos.user_id) and (
    exists (select 1 from public.activity_posts p where p.id = kudos.activity_post_id)
    or exists (select 1 from public.photo_comparison_posts p where p.id = kudos.photo_post_id)));
create policy kudos_give on public.kudos for insert to authenticated with check (
  user_id = auth.uid() and (
    exists (select 1 from public.activity_posts p where p.id = kudos.activity_post_id and p.removed_at is null)
    or exists (select 1 from public.photo_comparison_posts p where p.id = kudos.photo_post_id and p.removed_at is null)));
create policy kudos_take_back on public.kudos for delete to authenticated using (user_id = auth.uid());
revoke all on public.kudos from anon, authenticated;
grant select, delete on public.kudos to authenticated;
grant insert (activity_post_id, photo_post_id) on public.kudos to authenticated;

-- The feed: the signed-in person's own posts and what friends let them see, newest first, with kudos
-- counts. Runs with the caller's own rights, so the row rules above decide what comes back.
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
    union all
    select p.id, 'photos', p.user_id, '{}'::jsonb, p.pose, p.last_photo_id, p.today_photo_id, p.last_taken_on, p.today_taken_on, p.posted_at,
           (select count(*) from public.kudos k where k.photo_post_id = p.id),
           exists (select 1 from public.kudos k where k.photo_post_id = p.id and k.user_id = auth.uid())
    from public.photo_comparison_posts p
    where p.removed_at is null and (before is null or p.posted_at < before)
  ) feed
  order by 10 desc
  limit least(greatest(max_rows, 1), 100)
$$;
revoke execute on function public.activity_feed(integer, timestamptz) from public, anon;
grant execute on function public.activity_feed(integer, timestamptz) to authenticated;

-- Delete account (GYM-208): this file's tables in private.account_data (supabase/SHAPES.md; social uses 400 to 499).
do $$ begin
  perform public.social_register_account_data(t, c, o, b, p) from (values
  ('public.kudos', 'user_id', 400, null, null),
  ('public.activity_posts', 'user_id', 408, null, null)
  ) as r (t, c, o, b, p);
end $$;
