-- Friendships, requests, blocks and sharing switches (GYM-20.1, GYM-159, GYM-204).
-- People: A ...4101, B ...4102, C ...4103 (a stranger).
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000004101', 'a4100@example.com'),
  ('00000000-0000-0000-0000-000000004102', 'b4100@example.com'),
  ('00000000-0000-0000-0000-000000004103', 'c4100@example.com');
-- With the accounts stream present, plan and role rows point at a profile, so each person gets one.
do $$ begin
  if to_regclass('public.profiles') is not null then
    execute $q$insert into public.profiles (id, profile_name, tag_number)
      select id, 'T' || right(id::text, 4), 1 from auth.users
      where id::text like '00000000-0000-0000-0000-0000000041%' on conflict do nothing$q$;
  end if;
end $$;

-- A asks B.
select test_as('00000000-0000-0000-0000-000000004101');
do $$ begin
  assert public.send_friend_request('00000000-0000-0000-0000-000000004102') = 'sent', 'A sends';
  assert public.send_friend_request('00000000-0000-0000-0000-000000004102') = 'sent', 'second send is a no-op';
  assert (select state from public.my_friends()) = 'sent', 'A sees sent';
  -- Nobody can write friendships directly.
  begin
    update public.friendships set status = 'accepted';
    raise exception 'A changed a friendship row directly';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.friendships (requester_id, addressee_id) values ('00000000-0000-0000-0000-000000004101', '00000000-0000-0000-0000-000000004103');
    raise exception 'A inserted a friendship row directly';
  exception when insufficient_privilege then null; end;
  -- Only the addressee can answer.
  begin
    perform public.respond_friend_request('00000000-0000-0000-0000-000000004102', true);
    raise exception 'the sender accepted their own request';
  exception when raise_exception then
    if sqlerrm <> 'no_request' then raise; end if;
  end;
end $$;
reset role;

-- C, a stranger, sees nothing and cannot answer.
select test_as('00000000-0000-0000-0000-000000004103');
do $$ begin
  assert (select count(*) from public.friendships) = 0, 'C sees no friendship rows';
  assert (select count(*) from public.my_friends()) = 0, 'C has no friends list';
  assert (select count(*) from public.notifications) = 0, 'C sees no notices';
  begin
    perform public.respond_friend_request('00000000-0000-0000-0000-000000004101', true);
    raise exception 'C accepted a request not sent to C';
  exception when raise_exception then
    if sqlerrm <> 'no_request' then raise; end if;
  end;
end $$;
reset role;

-- B sees the request and its notice, then declines.
select test_as('00000000-0000-0000-0000-000000004102');
do $$ begin
  assert (select state from public.my_friends()) = 'incoming', 'B sees incoming';
  assert (select count(*) from public.notifications where kind = 'friend_request') = 1, 'B has one request notice';
  assert public.respond_friend_request('00000000-0000-0000-0000-000000004101', false) = 'declined', 'B declines';
  assert (select count(*) from public.my_friends()) = 0, 'declined request leaves B''s list';
  assert (select count(*) from public.notifications where kind = 'friend_request') = 0, 'request notice goes';
  -- Undo within the bar's time puts it back, then decline again.
  assert public.undo_decline('00000000-0000-0000-0000-000000004101'), 'undo works';
  assert (select state from public.my_friends()) = 'incoming', 'request is back';
  perform public.respond_friend_request('00000000-0000-0000-0000-000000004101', false);
end $$;
reset role;

-- A is never told: the request still reads as sent, the declined row is hidden, a new ask does nothing.
select test_as('00000000-0000-0000-0000-000000004101');
do $$ begin
  assert (select state from public.my_friends()) = 'sent', 'A still sees sent';
  assert (select count(*) from public.friendships) = 0, 'declined row hidden from the sender';
  assert public.send_friend_request('00000000-0000-0000-0000-000000004102') = 'sent', 'ask again within 30 days';
end $$;
reset role;
do $$ begin
  assert (select status from public.friendships where requester_id = '00000000-0000-0000-0000-000000004101') = 'declined',
    'asking again within 30 days changes nothing';
end $$;

-- After 30 days A can ask again.
update public.friendships set responded_at = now() - interval '31 days' where requester_id = '00000000-0000-0000-0000-000000004101';
select test_as('00000000-0000-0000-0000-000000004101');
do $$ begin
  assert public.send_friend_request('00000000-0000-0000-0000-000000004102') = 'sent', 'ask after 30 days';
  assert (select status from public.friendships) = 'requested', 'request is live again';
end $$;
reset role;

-- B accepts; both are friends; A gets the accepted notice.
select test_as('00000000-0000-0000-0000-000000004102');
do $$ begin
  assert public.respond_friend_request('00000000-0000-0000-0000-000000004101', true) = 'friends', 'B accepts';
  assert (select state from public.my_friends()) = 'friend', 'B sees friend';
  -- Sharing is all off by default: B sees none of A's kinds.
  assert not public.friend_can_see('00000000-0000-0000-0000-000000004101', 'workouts'), 'workouts off by default';
  assert not public.friend_can_see('00000000-0000-0000-0000-000000004101', 'stats'), 'stats off by default';
  assert not public.friend_can_see('00000000-0000-0000-0000-000000004101', 'body_weight'), 'body weight off by default';
  assert not public.friend_can_see('00000000-0000-0000-0000-000000004101', 'photos'), 'photos off by default';
  assert not public.friend_can_see('00000000-0000-0000-0000-000000004101', 'leaderboards'), 'leaderboards off by default';
  assert (select not (workouts or stats or body_weight or photos or leaderboards)
          from public.friend_sharing('00000000-0000-0000-0000-000000004101')), 'friend page shows all private';
end $$;
reset role;

-- A turns on workouts. A's own switches are A's alone.
select test_as('00000000-0000-0000-0000-000000004101');
do $$ begin
  assert (select count(*) from public.notifications where kind = 'request_accepted') = 1, 'A told of the accept';
  insert into public.sharing_settings (workouts) values (true);
  assert (select user_id from public.sharing_settings) = '00000000-0000-0000-0000-000000004101', 'row belongs to A';
  begin
    insert into public.sharing_settings (user_id, workouts) values ('00000000-0000-0000-0000-000000004102', true);
    raise exception 'A wrote B''s sharing switches';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

select test_as('00000000-0000-0000-0000-000000004102');
do $$ begin
  assert public.friend_can_see('00000000-0000-0000-0000-000000004101', 'workouts'), 'friend sees workouts once on';
  assert not public.friend_can_see('00000000-0000-0000-0000-000000004101', 'stats'), 'stats still off';
  assert (select count(*) from public.sharing_settings) = 0, 'B cannot read A''s switches';
  begin
    perform public.social_are_friends('00000000-0000-0000-0000-000000004101', '00000000-0000-0000-0000-000000004103');
    raise exception 'B could ask about other people''s friendships';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

select test_as('00000000-0000-0000-0000-000000004103');
do $$ begin
  assert not public.friend_can_see('00000000-0000-0000-0000-000000004101', 'workouts'), 'a stranger sees nothing';
  assert (select count(*) from public.friend_sharing('00000000-0000-0000-0000-000000004101')) = 0, 'no friend page for a stranger';
end $$;
reset role;

-- Turning the switch off hides it at once.
select test_as('00000000-0000-0000-0000-000000004101');
update public.sharing_settings set workouts = false;
reset role;
select test_as('00000000-0000-0000-0000-000000004102');
do $$ begin
  assert not public.friend_can_see('00000000-0000-0000-0000-000000004101', 'workouts'), 'off hides at once';
end $$;
reset role;

-- A blocks B: the friendship ends, B sees nothing, B's new request is silently dropped.
select test_as('00000000-0000-0000-0000-000000004101');
update public.sharing_settings set workouts = true, let_people_find_me = true;
select public.block_user('00000000-0000-0000-0000-000000004102');
do $$ begin
  assert (select count(*) from public.blocks) = 1, 'A sees the block';
  assert (select count(*) from public.my_friends()) = 0, 'friendship gone for A';
end $$;
reset role;

select test_as('00000000-0000-0000-0000-000000004102');
do $$ begin
  assert (select count(*) from public.blocks) = 0, 'B never sees the block';
  assert (select count(*) from public.my_friends()) = 0, 'friendship gone for B';
  assert not public.friend_can_see('00000000-0000-0000-0000-000000004101', 'workouts'), 'blocked sees nothing';
  assert not public.social_findable_by_me('00000000-0000-0000-0000-000000004101'), 'blocked cannot find A';
  assert public.send_friend_request('00000000-0000-0000-0000-000000004101') = 'sent', 'block not revealed';
  assert (select count(*) from public.my_friends()) = 0, 'but nothing was sent';
end $$;
reset role;

-- C can find A (findable, no block); after unblock B can ask again.
select test_as('00000000-0000-0000-0000-000000004103');
do $$ begin
  assert public.social_findable_by_me('00000000-0000-0000-0000-000000004101'), 'C finds A';
  assert not public.social_findable_by_me('00000000-0000-0000-0000-000000004102'), 'B is not findable (off by default)';
end $$;
reset role;
select test_as('00000000-0000-0000-0000-000000004101');
do $$ begin
  assert public.unblock_user('00000000-0000-0000-0000-000000004102'), 'unblock';
end $$;
reset role;
