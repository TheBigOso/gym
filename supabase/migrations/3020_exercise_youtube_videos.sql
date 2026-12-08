-- YouTube videos on each exercise (GYM-40.1, GYM-56, GYM-135).
-- Any signed-in user can add a YouTube link; it waits as pending until the app team approves it.
-- Videos are linked, never downloaded or re-hosted.
set search_path = public, extensions;

-- The 11 character video id from a YouTube link, or null when the text is not a YouTube link.
-- Accepts youtube.com/watch?v=, /shorts/, /embed/, /live/, youtu.be/ and youtube-nocookie.com/embed/,
-- with or without https://, www. or m., with time stamps or playlists after the id.
create function public.youtube_video_id(link text) returns text
language sql immutable parallel safe set search_path = pg_catalog as $$
  select coalesce(
    (regexp_match(btrim(link), '^(?:https?://)?(?:www\.|m\.|music\.)?youtube\.com/(?:watch\?(?:[^#]*&)?v=|shorts/|embed/|live/|v/)([A-Za-z0-9_-]{11})(?:[?&#/].*)?$', 'i'))[1],
    (regexp_match(btrim(link), '^(?:https?://)?(?:www\.)?youtube-nocookie\.com/embed/([A-Za-z0-9_-]{11})(?:[?&#/].*)?$', 'i'))[1],
    (regexp_match(btrim(link), '^(?:https?://)?youtu\.be/([A-Za-z0-9_-]{11})(?:[?&#/].*)?$', 'i'))[1]
  )
$$;

-- The start time in seconds from a link's t= or start= part (90, 90s, 1m30s, 1h2m3s), or null.
create function public.youtube_start_seconds(link text) returns integer
language sql immutable parallel safe set search_path = pg_catalog as $$
  with m as (
    select regexp_match(link, '[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?(?:&|#|$)') as p
  )
  select case when p is null or (p[1] is null and p[2] is null and p[3] is null) then null
              else coalesce(p[1]::int, 0) * 3600 + coalesce(p[2]::int, 0) * 60 + coalesce(p[3]::int, 0) end
    from m
$$;

create table public.exercise_youtube_videos (
  id uuid primary key default gen_random_uuid(),
  exercise_id text not null references public.exercises (id),
  url text not null,
  youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  thumbnail_url text,
  title text,
  channel text,
  length_seconds integer check (length_seconds > 0),
  start_seconds integer not null default 0 check (start_seconds >= 0),
  match_rating text not null default 'needs_a_look'
    check (match_rating in ('exact', 'variation', 'not_a_match', 'needs_a_look')),
  sort_order integer not null default 0,
  added_by uuid references auth.users (id) on delete set null default auth.uid(),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'removed')),
  reviewed_at timestamptz,
  checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- The same video twice on one exercise is refused (GYM-135).
  unique (exercise_id, youtube_id),
  -- Only exact matches and clearly labelled variations are ever shown (GYM-40).
  check (status <> 'approved' or match_rating in ('exact', 'variation'))
);
comment on table public.exercise_youtube_videos is 'YouTube links on exercises. Rules: anyone, signed in or not, sees approved links. A signed-in user also sees the links they added, whatever the status ("Waiting for review"). A signed-in user may add a link only as themselves; it always starts pending, and they cannot set the status, rating or review fields, change or delete rows. At most 5 pending links per user. Only the service role (the app team) approves, rejects, rates, orders and edits.';
create index exercise_youtube_videos_shown_idx on public.exercise_youtube_videos (exercise_id, sort_order) where status = 'approved';
create index exercise_youtube_videos_added_by_idx on public.exercise_youtube_videos (added_by, status);

-- Checks that need to see every row, not only the ones the caller can read. Returns a message, or null when fine.
-- The pending limit is counted for the signed-in caller only (never for another user).
create function public.youtube_link_problem(p_exercise text, p_video text, p_check_limit boolean) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := auth.uid();
begin
  if not exists (select 1 from public.exercises where id = p_exercise and removed_at is null) then
    return 'That exercise is not in the library.';
  end if;
  if exists (select 1 from public.exercise_youtube_videos where exercise_id = p_exercise and youtube_id = p_video) then
    return 'That video is already on this exercise.';
  end if;
  if p_check_limit and uid is not null then
    perform pg_advisory_xact_lock(hashtext('exercise_youtube_videos'), hashtext(uid::text));
    if (select count(*) from public.exercise_youtube_videos where added_by = uid and status = 'pending') >= 5 then
      return 'You have 5 links waiting for review. You can add more once they are checked.';
    end if;
  end if;
  return null;
end $$;
revoke execute on function public.youtube_link_problem(text, text, boolean) from public, anon;
grant execute on function public.youtube_link_problem(text, text, boolean) to authenticated, service_role;

create function public.exercise_youtube_videos_before_insert() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare
  problem text;
begin
  new.url := btrim(coalesce(new.url, ''));
  if new.url = '' then
    raise exception 'Paste a YouTube link first.' using errcode = 'P0001', hint = 'empty_link';
  end if;
  new.youtube_id := public.youtube_video_id(new.url);
  if new.youtube_id is null then
    raise exception 'That is not a YouTube link.' using errcode = 'P0001', hint = 'not_youtube';
  end if;
  new.thumbnail_url := coalesce(new.thumbnail_url, 'https://i.ytimg.com/vi/' || new.youtube_id || '/hqdefault.jpg');
  new.start_seconds := coalesce(public.youtube_start_seconds(new.url), new.start_seconds, 0);
  if current_user in ('anon', 'authenticated') then
    -- A user's link: always theirs, always pending, never rated or reviewed by them.
    if auth.uid() is null then
      raise exception 'Sign in to add a YouTube link.' using errcode = '42501';
    end if;
    new.added_by := auth.uid();
    new.status := 'pending';
    new.match_rating := 'needs_a_look';
    new.reviewed_at := null;
    new.checked_at := null;
  end if;
  problem := public.youtube_link_problem(new.exercise_id, new.youtube_id, current_user in ('anon', 'authenticated'));
  if problem is not null then
    raise exception '%', problem using errcode = 'P0001';
  end if;
  new.created_at := now();
  new.updated_at := now();
  return new;
end $$;
create trigger exercise_youtube_videos_before_insert before insert on public.exercise_youtube_videos
  for each row execute function public.exercise_youtube_videos_before_insert();

create function public.exercise_youtube_videos_before_update() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if new.url is distinct from old.url then
    new.youtube_id := public.youtube_video_id(new.url);
    if new.youtube_id is null then
      raise exception 'That is not a YouTube link.' using errcode = 'P0001';
    end if;
  end if;
  if new.status is distinct from old.status and new.status in ('approved', 'rejected') then
    new.reviewed_at := now();
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger exercise_youtube_videos_before_update before update on public.exercise_youtube_videos
  for each row execute function public.exercise_youtube_videos_before_update();

alter table public.exercise_youtube_videos enable row level security;

-- Anyone, signed in or not, sees approved links (approved also means rated exact or variation).
create policy exercise_youtube_videos_read_approved on public.exercise_youtube_videos
  for select to anon, authenticated using (status = 'approved');
-- A signed-in user also sees every link they added, so their own shows "Waiting for review".
create policy exercise_youtube_videos_read_own on public.exercise_youtube_videos
  for select to authenticated using (added_by = auth.uid());
-- A signed-in user adds a link only as themselves, and only as pending.
create policy exercise_youtube_videos_add_own on public.exercise_youtube_videos
  for insert to authenticated with check (added_by = auth.uid() and status = 'pending');
-- No update or delete policy: only the service role (which bypasses row level security) changes rows.

revoke all on public.exercise_youtube_videos from anon, authenticated;
grant select on public.exercise_youtube_videos to anon, authenticated;
-- Users may name only the exercise and the link; every other column is set by defaults and the trigger.
grant insert (exercise_id, url) on public.exercise_youtube_videos to authenticated;
grant select, insert, update, delete on public.exercise_youtube_videos to service_role;
