-- Comments, likes, reports, notifications and the suggestion box (GYM-15.1, GYM-15.3, GYM-16.1, GYM-16.4, GYM-63.2, GYM-136).
-- People: A ...4401, B ...4402, C ...4403 (blocked by A), O ...4404 (the owner, the app team).
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000004401', 'a4400@example.com'),
  ('00000000-0000-0000-0000-000000004402', 'b4400@example.com'),
  ('00000000-0000-0000-0000-000000004403', 'c4400@example.com'),
  ('00000000-0000-0000-0000-000000004404', 'o4400@example.com');
-- With the accounts stream present, plan and role rows point at a profile, so each person gets one.
do $$ begin
  if to_regclass('public.profiles') is not null then
    execute $q$insert into public.profiles (id, profile_name, tag_number)
      select id, 'T' || right(id::text, 4), 1 from auth.users
      where id::text like '00000000-0000-0000-0000-0000000044%' on conflict do nothing$q$;
  end if;
end $$;
-- Stand-in for the accounts stream's roles table, when it is not there (see social_app_team_ids).
create table if not exists public.account_roles (user_id uuid primary key, role text not null);
-- There is one owner at most; if another test already made one, that person stands in for O.
select set_config('app.owner_change', 'allow', true);
insert into public.account_roles (user_id, role) values ('00000000-0000-0000-0000-000000004404', 'owner') on conflict do nothing;

select test_as('00000000-0000-0000-0000-000000004401');
insert into public.exercise_comments (id, exercise_id, body) values
  ('00000000-0000-0000-0000-0000000044c1', 'barbell-bench-press', 'Keep your shoulder blades <b>pinned</b>; drop table x;');
do $$ begin
  -- Basic filter, whole words only.
  begin
    insert into public.exercise_comments (exercise_id, body) values ('barbell-bench-press', 'This is SHIT form');
    raise exception 'filter let a blocked word through';
  exception when raise_exception then
    if sqlerrm <> 'blocked_word' then raise; end if;
  end;
  insert into public.exercise_comments (exercise_id, body) values ('barbell-bench-press', 'Shitake mushrooms after the gym');
  -- Empty and too long comments are refused.
  begin
    insert into public.exercise_comments (exercise_id, body) values ('barbell-bench-press', '   ');
    raise exception 'empty comment saved';
  exception when check_violation then null; end;
  begin
    insert into public.exercise_comments (exercise_id, body) values ('barbell-bench-press', repeat('a', 501));
    raise exception '501 character comment saved';
  exception when check_violation then null; end;
  -- Nobody gives themselves the App team badge.
  begin
    insert into public.exercise_comments (exercise_id, body, app_team) values ('barbell-bench-press', 'Official', true);
    raise exception 'badge set from the app';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
-- Every insert in this test shares one transaction time; move A's comments an hour back for the sort checks.
update public.exercise_comments set created_at = now() - interval '1 hour';

-- B sees the comment exactly as typed, replies, likes it, cannot touch it.
select test_as('00000000-0000-0000-0000-000000004402');
insert into public.exercise_comments (id, exercise_id, parent_comment_id, body) values
  ('00000000-0000-0000-0000-0000000044c2', 'barbell-bench-press', '00000000-0000-0000-0000-0000000044c1', '@A thanks, that helped');
insert into public.comment_likes (comment_id) values ('00000000-0000-0000-0000-0000000044c1');
do $$ begin
  assert (select body from public.exercise_comments where id = '00000000-0000-0000-0000-0000000044c1')
         = 'Keep your shoulder blades <b>pinned</b>; drop table x;', 'text kept exactly as typed';
  -- The same reply retried from the phone is saved once.
  begin
    insert into public.exercise_comments (id, exercise_id, parent_comment_id, body) values
      ('00000000-0000-0000-0000-0000000044c2', 'barbell-bench-press', '00000000-0000-0000-0000-0000000044c1', '@A thanks, that helped');
    raise exception 'retry saved a second comment';
  exception when unique_violation then null; end;
  update public.exercise_comments set body = 'changed by B' where id = '00000000-0000-0000-0000-0000000044c1';
  delete from public.exercise_comments where id = '00000000-0000-0000-0000-0000000044c1';
  assert (select body from public.exercise_comments where id = '00000000-0000-0000-0000-0000000044c1')
         like 'Keep your%', 'B cannot edit or delete A''s comment';
  begin
    insert into public.comment_likes (comment_id, user_id) values ('00000000-0000-0000-0000-0000000044c2', '00000000-0000-0000-0000-000000004401');
    raise exception 'B liked as A';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.notifications (user_id, kind, source_id) values ('00000000-0000-0000-0000-000000004401', 'comment_reply', gen_random_uuid());
    raise exception 'B made a notice';
  exception when insufficient_privilege then null; end;
  -- Most liked first puts A's liked comment on top; newest first puts B's reply on top.
  assert (select comment_id from public.exercise_comments_page('barbell-bench-press', 'liked') limit 1) = '00000000-0000-0000-0000-0000000044c1', 'most liked';
  assert (select comment_id from public.exercise_comments_page('barbell-bench-press', 'newest') limit 1) = '00000000-0000-0000-0000-0000000044c2', 'newest';
  assert (select liked_by_me from public.exercise_comments_page('barbell-bench-press', 'liked') limit 1), 'liked by me';
  -- B reports A's comment.
  insert into public.comment_reports (comment_id, reason) values ('00000000-0000-0000-0000-0000000044c1', 'spam?');
  assert (select count(*) from public.comment_reports) = 1, 'B sees own report';
end $$;
reset role;

-- A got exactly one reply notice; a reply to yourself makes none; A cannot see B's report; the comment stays up.
select test_as('00000000-0000-0000-0000-000000004401');
insert into public.exercise_comments (exercise_id, parent_comment_id, body) values
  ('barbell-bench-press', '00000000-0000-0000-0000-0000000044c1', 'Replying to myself');
do $$ begin
  assert (select count(*) from public.notifications where kind = 'comment_reply') = 1, 'one notice for one reply';
  assert (select from_user_id from public.notifications where kind = 'comment_reply') = '00000000-0000-0000-0000-000000004402', 'notice from B';
  assert (select count(*) from public.comment_reports) = 0, 'A cannot see who reported';
  assert (select count(*) from public.exercise_comments where id = '00000000-0000-0000-0000-0000000044c1') = 1, 'report hides nothing';
  update public.notifications set read_at = now();
  begin
    update public.notifications set user_id = '00000000-0000-0000-0000-000000004402';
    raise exception 'A moved a notice';
  exception when insufficient_privilege then null; end;
  -- A edits own comment: allowed, edited time set.
  update public.exercise_comments set body = 'Keep your shoulder blades pinned' where id = '00000000-0000-0000-0000-0000000044c1';
  assert (select edited_at is not null from public.exercise_comments where id = '00000000-0000-0000-0000-0000000044c1'), 'edited time';
end $$;
reset role;

-- The owner was told about the report; B cannot read A's notices.
select test_as((select user_id from public.account_roles where role = 'owner'));
do $$ begin
  assert (select count(*) from public.notifications where kind = 'comment_report') = 1, 'app team told of the report';
end $$;
reset role;
select test_as('00000000-0000-0000-0000-000000004402');
do $$ begin
  assert (select count(*) from public.notifications) = 0, 'B reads no one else''s notices';
end $$;
reset role;

-- An App team reply from the service carries the badge and notifies A.
set local role service_role;
insert into public.exercise_comments (exercise_id, user_id, parent_comment_id, body, app_team) values
  ('barbell-bench-press', '00000000-0000-0000-0000-000000004404', '00000000-0000-0000-0000-0000000044c1', 'Thanks, fixed in 1.4', true);
reset role;
select test_as('00000000-0000-0000-0000-000000004401');
do $$ begin
  assert (select count(*) from public.notifications where kind = 'comment_reply') = 2, 'App team reply notifies';
  assert (select count(*) from public.exercise_comments where app_team) = 1, 'badge shows to everyone';
end $$;
reset role;

-- Blocks hide comments both ways.
select test_as('00000000-0000-0000-0000-000000004403');
insert into public.exercise_comments (id, exercise_id, body) values ('00000000-0000-0000-0000-0000000044c3', 'barbell-bench-press', 'From C');
reset role;
insert into public.blocks (blocker_id, blocked_id) values ('00000000-0000-0000-0000-000000004401', '00000000-0000-0000-0000-000000004403');
select test_as('00000000-0000-0000-0000-000000004403');
do $$ begin
  assert (select count(*) from public.exercise_comments where user_id = '00000000-0000-0000-0000-000000004401') = 0, 'blocked person sees none of A''s comments';
  assert (select count(*) from public.exercise_comments_page('barbell-bench-press') where author_id = '00000000-0000-0000-0000-000000004401') = 0, 'not in the page either';
  assert (select count(*) from public.exercise_comments where user_id = '00000000-0000-0000-0000-000000004402') = 1, 'others still show';
  -- A reply to A across the block makes no notice.
  begin
    insert into public.exercise_comments (exercise_id, parent_comment_id, body) values
      ('barbell-bench-press', '00000000-0000-0000-0000-0000000044c1', 'sneaky reply');
    raise exception 'blocked person replied to a hidden comment';
  exception when raise_exception then
    if sqlerrm <> 'reply_to_other_exercise' then raise; end if;
  end;
end $$;
reset role;
select test_as('00000000-0000-0000-0000-000000004401');
do $$ begin
  assert (select count(*) from public.exercise_comments where user_id = '00000000-0000-0000-0000-000000004403') = 0, 'A sees none of C''s comments';
end $$;
reset role;

-- Suggestion box: private, one per category per exercise per day, the team replies through the service.
select test_as('00000000-0000-0000-0000-000000004402');
insert into public.exercise_feedback (id, exercise_id, category, details, moment_seconds) values
  ('00000000-0000-0000-0000-0000000044f1', 'pull-up', 'wrong_muscles', 'Lats should glow brighter', 1.25);
do $$ begin
  begin
    insert into public.exercise_feedback (exercise_id, category, details) values ('pull-up', 'wrong_muscles', 'again');
    raise exception 'second suggestion in a day';
  exception when unique_violation then null; end;
  insert into public.exercise_feedback (exercise_id, category, details) values ('pull-up', 'other', 'Another category is fine');
  begin
    insert into public.exercise_feedback (exercise_id, category, details) values ('push-up', 'other', '');
    raise exception 'empty details saved';
  exception when check_violation then null; end;
  begin
    update public.exercise_feedback set status = 'fixed';
    raise exception 'B changed the status';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.exercise_feedback (exercise_id, category, details, status) values ('push-up', 'other', 'x', 'fixed');
    raise exception 'B set the status';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

select test_as('00000000-0000-0000-0000-000000004401');
do $$ begin
  assert (select count(*) from public.exercise_feedback) = 0, 'A cannot read B''s suggestions';
end $$;
reset role;
select test_as((select user_id from public.account_roles where role = 'owner'));
do $$ begin
  assert (select count(*) from public.notifications where kind = 'feedback_new') = 2, 'team told of each suggestion';
  assert (select count(*) from public.exercise_feedback) = 0, 'even the owner reads suggestions only through the service';
end $$;
reset role;

set local role service_role;
update public.exercise_feedback set reply = 'Thanks, fixed', status = 'fixed' where id = '00000000-0000-0000-0000-0000000044f1';
reset role;
select test_as('00000000-0000-0000-0000-000000004402');
do $$ begin
  assert (select reply from public.exercise_feedback where id = '00000000-0000-0000-0000-0000000044f1') = 'Thanks, fixed', 'reply under My suggestions';
  assert (select count(*) from public.notifications where kind = 'feedback_reply') = 1, 'told of the reply';
  assert (select count(*) from public.notifications where kind = 'feedback_status') = 1, 'told of the status';
end $$;
reset role;
