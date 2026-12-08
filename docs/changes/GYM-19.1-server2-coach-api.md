# GYM-19.1 Coach api (server wave 2, stream s4)

## What changed
- `POST /v1/coach/messages` (services/crates/api/src/routes/coach.rs) now answers. Signed in. Body
  `{client_id, message, about?: {exercise_id?, workout_name?}, critique?}`. Answers the CoachReply
  `{id, reply, suggested_plan: {name, exercises: [{exercise_id, sets, reps, weight, unit}]} | null, messages_left, model, cost_cents}`.
- Refusals: 400 `bad_request` (body not JSON, no or bad client_id, message not 1 to 2000 characters after trimming),
  402 `needs_pro` (Free or lapsed Pro), 429 `daily_limit` (31st message, no Claude call), 503 `coach_busy` (Claude
  failed: the count is given back and the message is not kept, so the app can send the same client_id again; or the
  same client_id is still being answered), 503 `not_configured` (no coach settings on the server).
- A message sent twice is answered once. Migration 10200 adds `coach_messages.client_id` (unique per person, on the
  person's own turns) and `reply_to` (on the reply, `on delete set null`). The person's message is saved and counted in
  one transaction before Claude is asked; a resend gets the saved reply with no Claude call and no count. A message
  left with no reply for 3 minutes (server stopped mid-call) is taken over by the resend without counting again.
- The coach runs in its own task, so if the request is dropped (the 20 second router timeout, the app gives up) the
  reply is still saved and the resend gets it.
- `about` and `critique` go into the system prompt: the exercise only if it is in the library (not removed), the
  workout name on one line, at most 100 characters, quotes turned to single quotes.
- Suggested plan: library ids only (removed exercises dropped too), unit lb or kg, blank weight becomes 0, blank unit
  becomes the person's unit, blank name becomes "Your next workout".
- Every database step runs in a short transaction as `service_role` (the service login `gymbro_service` is a member,
  migration 10010 from s1). No transaction stays open while Claude answers.
- Model: `COACH_MODEL`, default `claude-sonnet-5-5`; cap from `public.coach_daily_cap` (30 on Pro).
- services/crates/clients/tests/coach.rs (wave 1, ran against the worker fixture schema) is removed; its cases (cap,
  concurrent cap, give back, library filter, prompt data) now run through the route in api/tests/coach.rs against the
  real migrations.

## How to test
- `supabase/scripts/db-test.sh gym_w2s4` (33 passed, includes 10200_coach_client_id).
- In services: `cargo test --locked -p gymbro-api --test coach` (11 tests; builds template database
  `gym_w2s4_api_tpl` from auth-stub, every migration in version order and the catalog seed, then one copy per test).

## What is left
- The router timeout is 20 seconds for every route; a long coach answer may outlast it. The reply is still saved and
  the resend gets it, but a longer timeout for the coach route (60 seconds) in api lib.rs would save a round trip.
- The library list in the prompt is the first 400 ids by name; a better pick (popular or matching the person's
  equipment) would help the coach suggest more useful exercises.
