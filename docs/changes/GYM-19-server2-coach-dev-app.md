# GYM-19, GYM-43: AI coach and Developer panel on the server (server wave 2, stream s11)

Branch server2-coach-dev-app, from server2-contracts (Phase 0).

## What changed
- `gymbro/src/coach/server.ts` (new): the coach's server adapter.
  - `send`: POST /v1/coach/messages through fetchApi with a client_id made on the phone (also sent as x-client-id).
    After no connection, a busy coach or a server error, sending the same words again reuses the same client_id, so
    the server answers once. needs_pro and daily_limit start a fresh id next time.
  - `history`: the person's own coach_messages rows (newest 50, shown oldest first), with model and cost on coach replies.
  - `messagesLeft`: coach_messages_left(on_day) for today on the phone's calendar.
  - `lineFor`: plain words for each code: needs_pro (opens Go Pro with ?from=/ai-coach), daily_limit, coach_busy
    (message kept, not counted), offline (draft kept), not_configured, unauthorized.
- `gymbro/src/developer/server.ts` (new): GET /v1/dev/tickets, POST /v1/dev/tickets/draft, POST /v1/dev/tickets
  (client_id reused when the same ticket is sent again after a failure worth retrying), GET /v1/dev/costs, and the
  Supabase functions developer_list, grant_developer, remove_developer, my_friends (plus profile_cards for names).
  Function hints (needs_two_factor, not_owner, owner_protected, not_friend, not_developer) become plain words.
- Stores load the adapters only through `process.env.EXPO_PUBLIC_USE_SERVER === '1' ? require('./server') : null`
  and check isServerOn() at run time. Not `serverBuild ? ...` as gate.ts suggests: a serverBuild imported from
  another module is not folded by the minifier, and the first switch-off export had the adapters and supabase-js
  (gotrue) in it (check-sync.py step 4 failed). Reading the flag in the store itself fixed it. With the switch off nothing changes: same stand-ins, same screens, same test overrides.
- Switch on, coach screen: the stand-in saved conversation is not shown; the saved conversation and messages left
  load once (loadLiveCoach); "N messages left today" under the box; "The AI coach is answering." while sending; a
  refusal takes your message back out of the chat, keeps the box and shows the line; the coach's suggested plan
  fills Your next workout (no card until there is one) and the message's Add to today's workout; the critique card
  becomes a Get the critique button (critique goes into the prompt); "About X:" sends the library id as
  about.exercise_id; the cost line ("Developers only: model, cents") shows only when the session is a developer;
  Add a video says form checks are not ready yet (no stand-in answer pretending to be real); ?offline and ?limit
  are ignored.
- Switch on, Developer panel: tickets, drafts (Claude through the api; "drafting" and "No draft" states), Approve
  and Create ticket (GitHub through the api), AI coach cost for 30 days (new section), who has developer status
  and friends without it. The owner view comes from developer_list (the owner row is the signed-in user), never
  ?owner=0. needs_two_factor shows a line with "Set up two-step sign in", which opens `/sign-in?step=mfa`
  (`twoFactorPath` in developer/store.ts; the integrator points it at s6's step if it differs).
- Developer type: ticketsSent is optional (the server does not count tickets per person); the line then shows
  only Owner or Developer.

## Tests
- `gymbro/scripts/check-coach-dev-server.py [times]`: compiles src/coach/server.test.ts and
  src/developer/server.test.ts and runs them with node --test against a fake fetch and fake Supabase (22 tests:
  every error code gives the right line, client_id reused on retry and fresh after success or a changed message,
  ticket and kind mapping, two-step refusal, owner_protected, switch off touches nothing).
- Switch off: check-coach.py and check-developer.py at phone, tablet, desktop; check-sync.py 3 with the bundle.

## Not in this stream / left
- The server routes themselves (s4 coach api, s5 developer api) and the MFA step (s6).
- Speech for Talk and video form checks have no server yet.
- The accepted coach workout still lives in the coach store and the Saved workouts coach row (stand-in, s8 area).
