-- Open comments on every exercise, likes and reports (GYM-15.1, GYM-15.3, GYM-63.2, GYM-136).
-- Replaces gymbro/src/workout/community.ts comments and liked. Comments are public to everyone signed in
-- and are never hidden automatically; a report only tells the app team. The only things that hide a
-- comment from a person are a block (either way) and deletion.

-- Words the basic filter refuses. The app team adds more through the service.
create table public.blocked_words (
  word text primary key check (word = lower(word) and word ~ '^[a-z0-9]+$')
);
-- Row rules in plain words: nobody reads or writes the list from the app; the filter function reads it.
alter table public.blocked_words enable row level security;
revoke all on public.blocked_words from anon, authenticated;
insert into public.blocked_words (word) values
  ('fuck'), ('fucking'), ('fucker'), ('motherfucker'), ('shit'), ('shitty'), ('bullshit'), ('cunt'),
  ('bitch'), ('asshole'), ('dick'), ('pussy'), ('bastard'), ('whore'), ('slut');

-- True when the text holds a blocked word as a whole word, in any letter case.
create or replace function public.contains_blocked_word(body text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.blocked_words w
    where lower(body) ~ ('(^|[^a-z0-9])' || w.word || '($|[^a-z0-9])'))
$$;
revoke execute on function public.contains_blocked_word(text) from public, anon;
grant execute on function public.contains_blocked_word(text) to authenticated, service_role;

create table public.exercise_comments (
  -- Made on the phone, so a comment written offline and retried is saved once (GYM-63, GYM-136).
  id uuid primary key default gen_random_uuid(),
  exercise_id text not null check (length(exercise_id) between 1 and 200),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Set when Reply was tapped on another comment.
  parent_comment_id uuid references public.exercise_comments (id) on delete set null,
  -- Shown exactly as typed, never run as code or formatting.
  body text not null check (length(btrim(body)) between 1 and 500),
  -- The App team badge. Only the service sets it (Ryan's replies).
  app_team boolean not null default false,
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index exercise_comments_newest on public.exercise_comments (exercise_id, created_at desc);
create index exercise_comments_parent on public.exercise_comments (parent_comment_id);

-- Row rules in plain words: everyone signed in reads every comment, except comments by someone they
-- blocked or who blocked them. A person posts only as themselves and without the App team badge, edits
-- the text of only their own comments, and deletes only their own. The app team removes others' comments
-- through the service.
alter table public.exercise_comments enable row level security;
create policy exercise_comments_read on public.exercise_comments for select to authenticated
  using (not public.social_blocked_with(user_id));
create policy exercise_comments_post on public.exercise_comments for insert to authenticated
  with check (user_id = auth.uid() and app_team = false);
create policy exercise_comments_edit_own on public.exercise_comments for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy exercise_comments_delete_own on public.exercise_comments for delete to authenticated
  using (user_id = auth.uid());
revoke all on public.exercise_comments from anon, authenticated;
grant select, delete on public.exercise_comments to authenticated;
grant insert (id, exercise_id, parent_comment_id, body) on public.exercise_comments to authenticated;
grant update (body) on public.exercise_comments to authenticated;

-- Before saving: the basic filter, the edited time, and a reply stays on the same exercise.
create or replace function public.exercise_comments_check() returns trigger
language plpgsql set search_path = '' as $$
begin
  if public.contains_blocked_word(new.body) then
    raise exception 'blocked_word' using hint = 'Please remove the offensive word and post again.';
  end if;
  if tg_op = 'UPDATE' then
    if new.body is distinct from old.body then
      new.edited_at := now();
    end if;
  elsif new.parent_comment_id is not null
        and not exists (select 1 from public.exercise_comments c
                        where c.id = new.parent_comment_id and c.exercise_id = new.exercise_id) then
    raise exception 'reply_to_other_exercise';
  end if;
  return new;
end $$;
create trigger exercise_comments_check before insert or update on public.exercise_comments
  for each row execute function public.exercise_comments_check();

-- A reply notifies the person replied to (GYM-136): not for a reply to yourself, not across a block.
create or replace function public.exercise_comments_notify_reply() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  parent_author uuid;
begin
  select c.user_id into parent_author from public.exercise_comments c where c.id = new.parent_comment_id;
  if parent_author is not null and parent_author <> new.user_id
     and not public.social_blocked_between(parent_author, new.user_id) then
    perform public.social_notify(parent_author, 'comment_reply', new.id, new.user_id, new.exercise_id);
  end if;
  return null;
end $$;
create trigger exercise_comments_notify_reply after insert on public.exercise_comments
  for each row when (new.parent_comment_id is not null) execute function public.exercise_comments_notify_reply();

create table public.comment_likes (
  comment_id uuid not null references public.exercise_comments (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);
create index comment_likes_user on public.comment_likes (user_id);

-- Row rules in plain words: likes are counted openly on comments a person can see; a person likes only
-- as themselves, only comments they can see, and takes back only their own like.
alter table public.comment_likes enable row level security;
create policy comment_likes_read on public.comment_likes for select to authenticated
  using (exists (select 1 from public.exercise_comments c where c.id = comment_likes.comment_id));
create policy comment_likes_add on public.comment_likes for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.exercise_comments c where c.id = comment_likes.comment_id));
create policy comment_likes_remove on public.comment_likes for delete to authenticated using (user_id = auth.uid());
revoke all on public.comment_likes from anon, authenticated;
grant select, delete on public.comment_likes to authenticated;
grant insert (comment_id) on public.comment_likes to authenticated;

create table public.comment_reports (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.exercise_comments (id) on delete cascade,
  reporter_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reason text check (length(reason) <= 500),
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  unique (comment_id, reporter_id)
);

-- Row rules in plain words: a person reports only as themselves and sees only their own reports. A report
-- never hides the comment. The app team reads reports through the service.
alter table public.comment_reports enable row level security;
create policy comment_reports_add on public.comment_reports for insert to authenticated
  with check (reporter_id = auth.uid() and exists (select 1 from public.exercise_comments c where c.id = comment_reports.comment_id));
create policy comment_reports_read_own on public.comment_reports for select to authenticated using (reporter_id = auth.uid());
revoke all on public.comment_reports from anon, authenticated;
grant select on public.comment_reports to authenticated;
grant insert (comment_id, reason) on public.comment_reports to authenticated;

-- A report tells the app team, with a link to the comment (GYM-15.3).
create or replace function public.comment_reports_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  team uuid;
  ex text;
begin
  select c.exercise_id into ex from public.exercise_comments c where c.id = new.comment_id;
  for team in select public.social_app_team_ids() loop
    perform public.social_notify(team, 'comment_report', new.id, new.reporter_id, ex);
  end loop;
  return null;
end $$;
create trigger comment_reports_notify after insert on public.comment_reports
  for each row execute function public.comment_reports_notify();

-- One page of an exercise's comments, newest first or most liked, 20 at a time (GYM-63.2). Runs with the
-- caller's own rights, so blocks apply. The name, tag and picture come from the accounts stream's public
-- profile view, joined by author_id.
create or replace function public.exercise_comments_page(exercise text, sort text default 'newest',
                                                         max_rows integer default 20, skip integer default 0)
returns table (comment_id uuid, author_id uuid, parent_comment_id uuid, body text, app_team boolean,
               created_at timestamptz, edited_at timestamptz, likes bigint, liked_by_me boolean)
language sql stable security invoker set search_path = '' as $$
  select c.id, c.user_id, c.parent_comment_id, c.body, c.app_team, c.created_at, c.edited_at,
         (select count(*) from public.comment_likes l where l.comment_id = c.id),
         exists (select 1 from public.comment_likes l where l.comment_id = c.id and l.user_id = auth.uid())
  from public.exercise_comments c
  where c.exercise_id = exercise
  order by case when sort = 'liked' then (select count(*) from public.comment_likes l where l.comment_id = c.id) end desc nulls last,
           c.created_at desc, c.id
  limit least(greatest(max_rows, 1), 100) offset greatest(skip, 0)
$$;
revoke execute on function public.exercise_comments_page(text, text, integer, integer) from public, anon;
grant execute on function public.exercise_comments_page(text, text, integer, integer) to authenticated;

-- Delete account (GYM-208): this file's tables in private.account_data (supabase/SHAPES.md; social uses 400 to 499).
do $$ begin
  perform public.social_register_account_data(t, c, o, b, p) from (values
  ('public.comment_likes', 'user_id', 401, null, null),
  ('public.comment_reports', 'reporter_id', 402, null, null),
  ('public.exercise_comments', 'user_id', 404, null, null)
  ) as r (t, c, o, b, p);
end $$;
