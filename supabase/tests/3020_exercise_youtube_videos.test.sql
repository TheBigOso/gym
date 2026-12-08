-- YouTube links on exercises (GYM-40.1, GYM-56, GYM-135). Fails by raising an exception.

-- Link reading, the same links the app's box accepts and more.
do $$
declare r record;
begin
  for r in select * from (values
      ('https://www.youtube.com/watch?v=zZX5AGyg3VQ', 'zZX5AGyg3VQ'),
      ('youtube.com/watch?v=zZX5AGyg3VQ', 'zZX5AGyg3VQ'),
      ('https://m.youtube.com/watch?feature=share&v=hUZ85OKtuDQ&t=42', 'hUZ85OKtuDQ'),
      ('https://youtu.be/Z2plyYaToHQ?t=1m30s', 'Z2plyYaToHQ'),
      ('  https://youtu.be/Z2plyYaToHQ  ', 'Z2plyYaToHQ'),
      ('https://www.youtube.com/shorts/fUWA_KAXKyQ', 'fUWA_KAXKyQ'),
      ('https://www.youtube.com/embed/sIfC9QsjHys?start=10', 'sIfC9QsjHys'),
      ('https://www.youtube.com/watch?v=B1AUuOzWG5U&list=PL123', 'B1AUuOzWG5U'),
      ('https://www.youtube-nocookie.com/embed/SePa6ADv1gM', 'SePa6ADv1gM'),
      ('HTTPS://WWW.YOUTUBE.COM/watch?v=fFdEw3f6WaA', 'fFdEw3f6WaA')) v(link, id)
  loop
    if public.youtube_video_id(r.link) is distinct from r.id then
      raise exception 'link % read as %, wanted %', r.link, public.youtube_video_id(r.link), r.id;
    end if;
  end loop;
  for r in select * from (values ('https://vimeo.com/123456789'), ('https://www.youtube.com/'), ('https://youtu.be/short'),
                                  ('https://evil.com/?u=youtube.com/watch?v=zZX5AGyg3VQ'), ('https://notyoutube.com/watch?v=zZX5AGyg3VQ'),
                                  ('just words'), ('')) v(link)
  loop
    if public.youtube_video_id(r.link) is not null then raise exception 'not a YouTube link but read: %', r.link; end if;
  end loop;
  if public.youtube_start_seconds('https://youtu.be/Z2plyYaToHQ?t=1m30s') <> 90 then raise exception 't=1m30s should be 90'; end if;
  if public.youtube_start_seconds('https://m.youtube.com/watch?v=hUZ85OKtuDQ&t=42') <> 42 then raise exception 't=42 should be 42'; end if;
  if public.youtube_start_seconds('https://youtu.be/Z2plyYaToHQ?t=42s') <> 42 then raise exception 't=42s should be 42'; end if;
  if public.youtube_start_seconds('https://youtu.be/Z2plyYaToHQ') is not null then raise exception 'no time should be null'; end if;
end $$;

insert into public.exercises (id, name, muscle_group, equipment, model_path) values
  ('t3y-press', 'T3y Press', 'Chest', 'Barbell', 'm'), ('t3y-row', 'T3y Row', 'Back', 'Cable', 'm'),
  ('t3y-gone', 'T3y Gone', 'Back', 'Cable', 'm');
update public.exercises set removed_at = now() where id = 't3y-gone';
insert into auth.users (id, email) values
  ('30000000-0000-0000-0000-000000000021', 't3y-a@example.com'),
  ('30000000-0000-0000-0000-000000000022', 't3y-b@example.com') on conflict do nothing;

-- User A adds a link: saved as theirs, pending, with the id, thumbnail and start time filled in.
select test_as('30000000-0000-0000-0000-000000000021');
insert into public.exercise_youtube_videos (exercise_id, url) values ('t3y-press', 'https://youtu.be/zZX5AGyg3VQ?t=15');
do $$
declare v public.exercise_youtube_videos;
begin
  select * into v from public.exercise_youtube_videos where exercise_id = 't3y-press';
  if v.id is null then raise exception 'user A cannot see their own link'; end if;
  if v.added_by <> '30000000-0000-0000-0000-000000000021' or v.status <> 'pending' or v.match_rating <> 'needs_a_look' then
    raise exception 'new link should be A''s and pending: % % %', v.added_by, v.status, v.match_rating;
  end if;
  if v.youtube_id <> 'zZX5AGyg3VQ' or v.start_seconds <> 15 or v.thumbnail_url <> 'https://i.ytimg.com/vi/zZX5AGyg3VQ/hqdefault.jpg' then
    raise exception 'id, start or thumbnail wrong';
  end if;

  -- The box's messages.
  begin
    insert into public.exercise_youtube_videos (exercise_id, url) values ('t3y-press', '   ');
    raise exception 'expected failure: empty link';
  exception when raise_exception then if sqlerrm <> 'Paste a YouTube link first.' then raise; end if; end;
  begin
    insert into public.exercise_youtube_videos (exercise_id, url) values ('t3y-press', 'https://vimeo.com/1');
    raise exception 'expected failure: not YouTube';
  exception when raise_exception then if sqlerrm <> 'That is not a YouTube link.' then raise; end if; end;
  -- The same video twice on one exercise is refused, written differently or not.
  begin
    insert into public.exercise_youtube_videos (exercise_id, url) values ('t3y-press', 'https://www.youtube.com/watch?v=zZX5AGyg3VQ');
    raise exception 'expected failure: duplicate';
  exception when raise_exception then if sqlerrm <> 'That video is already on this exercise.' then raise; end if; end;
  begin
    insert into public.exercise_youtube_videos (exercise_id, url) values ('t3y-gone', 'https://youtu.be/hUZ85OKtuDQ');
    raise exception 'expected failure: removed exercise';
  exception when raise_exception then if sqlerrm <> 'That exercise is not in the library.' then raise; end if; end;

  -- A user can never set the status, rating or who added it, and never change or delete a row.
  begin
    insert into public.exercise_youtube_videos (exercise_id, url, status) values ('t3y-row', 'https://youtu.be/hUZ85OKtuDQ', 'approved');
    raise exception 'expected failure: user set the status';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.exercise_youtube_videos (exercise_id, url, added_by)
      values ('t3y-row', 'https://youtu.be/hUZ85OKtuDQ', '30000000-0000-0000-0000-000000000022');
    raise exception 'expected failure: user added as someone else';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.exercise_youtube_videos (exercise_id, url, match_rating) values ('t3y-row', 'https://youtu.be/hUZ85OKtuDQ', 'exact');
    raise exception 'expected failure: user set the rating';
  exception when insufficient_privilege then null; end;
  begin
    update public.exercise_youtube_videos set status = 'approved' where exercise_id = 't3y-press';
    raise exception 'expected failure: user approved their own link';
  exception when insufficient_privilege then null; end;
  begin
    delete from public.exercise_youtube_videos where exercise_id = 't3y-press';
    raise exception 'expected failure: user deleted a link';
  exception when insufficient_privilege then null; end;
end $$;

-- Up to 5 links waiting at a time per person.
insert into public.exercise_youtube_videos (exercise_id, url) values
  ('t3y-row', 'https://youtu.be/hUZ85OKtuDQ'), ('t3y-row', 'https://youtu.be/Z2plyYaToHQ'),
  ('t3y-row', 'https://youtu.be/fUWA_KAXKyQ'), ('t3y-row', 'https://youtu.be/sIfC9QsjHys');
do $$ begin
  insert into public.exercise_youtube_videos (exercise_id, url) values ('t3y-row', 'https://youtu.be/B1AUuOzWG5U');
  raise exception 'expected failure: sixth pending link';
exception when raise_exception then
  if sqlerrm not like 'You have 5 links waiting for review.%' then raise; end if;
end $$;
reset role;

-- User B never sees A's pending links, and cannot ask how many A has waiting.
select test_as('30000000-0000-0000-0000-000000000022');
do $$ begin
  if exists (select 1 from public.exercise_youtube_videos where exercise_id like 't3y-%') then raise exception 'user B sees A''s pending links'; end if;
  -- B's own limit is separate from A's.
  insert into public.exercise_youtube_videos (exercise_id, url) values ('t3y-row', 'https://youtu.be/B1AUuOzWG5U');
  if (select count(*) from public.exercise_youtube_videos where exercise_id like 't3y-%') <> 1 then raise exception 'B should see only their own link'; end if;
end $$;
reset role;
select set_config('request.jwt.claims', '{}', true);

-- Signed out: sees nothing pending and cannot add.
set local role anon;
do $$ begin
  if exists (select 1 from public.exercise_youtube_videos where exercise_id like 't3y-%') then raise exception 'anon sees pending links'; end if;
  begin
    insert into public.exercise_youtube_videos (exercise_id, url) values ('t3y-press', 'https://youtu.be/SePa6ADv1gM');
    raise exception 'expected failure: anon added a link';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- The app team (service role) approves one and rejects another. Approval needs an exact or variation rating.
set local role service_role;
do $$ begin
  begin
    update public.exercise_youtube_videos set status = 'approved' where youtube_id = 'zZX5AGyg3VQ';
    raise exception 'expected failure: approved without a match rating';
  exception when check_violation then null; end;
  update public.exercise_youtube_videos set status = 'approved', match_rating = 'exact', title = 'How To: Close Grip Dumbbell Press', channel = 'HybridFitness'
   where youtube_id = 'zZX5AGyg3VQ';
  update public.exercise_youtube_videos set status = 'rejected', match_rating = 'not_a_match' where youtube_id = 'hUZ85OKtuDQ';
  if (select reviewed_at from public.exercise_youtube_videos where youtube_id = 'zZX5AGyg3VQ') is null then raise exception 'reviewed_at not set'; end if;
  -- The app team can add a link with no user and approve it straight away.
  insert into public.exercise_youtube_videos (exercise_id, url, match_rating, status, sort_order)
    values ('t3y-row', 'https://youtu.be/fFdEw3f6WaA', 'variation', 'approved', 1);
end $$;
reset role;

-- Now B and signed-out visitors see the approved links, each on its own exercise only; never the rejected one.
select test_as('30000000-0000-0000-0000-000000000022');
do $$ begin
  if not exists (select 1 from public.exercise_youtube_videos where youtube_id = 'zZX5AGyg3VQ' and exercise_id = 't3y-press') then raise exception 'B cannot see the approved link'; end if;
  if exists (select 1 from public.exercise_youtube_videos where youtube_id = 'zZX5AGyg3VQ' and exercise_id <> 't3y-press') then raise exception 'approved link shows on another exercise'; end if;
  if exists (select 1 from public.exercise_youtube_videos where youtube_id = 'hUZ85OKtuDQ') then raise exception 'B sees a rejected link'; end if;
end $$;
reset role;
select set_config('request.jwt.claims', '{}', true);
set local role anon;
do $$ begin
  if (select count(*) from public.exercise_youtube_videos where exercise_id like 't3y-%') <> 2 then raise exception 'anon should see exactly the two approved links'; end if;
end $$;
reset role;

-- A still sees their own rejected link (to tell them it was turned down), and now has room for a new pending one.
select test_as('30000000-0000-0000-0000-000000000021');
do $$ begin
  if not exists (select 1 from public.exercise_youtube_videos where youtube_id = 'hUZ85OKtuDQ' and status = 'rejected') then raise exception 'A cannot see their rejected link'; end if;
  insert into public.exercise_youtube_videos (exercise_id, url) values ('t3y-press', 'https://youtu.be/SePa6ADv1gM');
end $$;
reset role;
select set_config('request.jwt.claims', '{}', true);
