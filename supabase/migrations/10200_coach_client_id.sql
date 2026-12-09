-- Server wave 2, stream s4 (POST /v1/coach/messages, GYM-19.1): a message sent twice is answered once.
-- The phone makes a client_id (a UUID) for each message it sends and keeps it when it sends the message again
-- (no connection, app closed, a retry). The service saves the person's message with that client_id before it asks
-- Claude; a second send with the same client_id finds the saved message and gets the saved reply back, without a
-- second Claude call and without counting against the 30 a day.
-- * client_id: on the person's own messages only. Unique per person, so two people can never collide or learn
--   anything from each other's ids.
-- * reply_to: on the coach's reply, the person's message it answers. If the person deletes their message the reply
--   stays and reply_to is emptied.
-- Row rules are unchanged (4080, 9110): a person reads and deletes only their own conversation; only the service
-- writes, so neither column can be written from the app.

alter table public.coach_messages
  add column client_id uuid,
  add column reply_to uuid references public.coach_messages (id) on delete set null,
  add constraint coach_messages_client_id_user_only check (client_id is null or role = 'user'),
  add constraint coach_messages_reply_to_coach_only check (reply_to is null or role = 'coach');

create unique index coach_messages_client_id on public.coach_messages (user_id, client_id) where client_id is not null;
create index coach_messages_reply_to on public.coach_messages (reply_to) where reply_to is not null;

comment on column public.coach_messages.client_id is
  'The person''s own messages only: the id the phone made for this message, so a resend is answered once. Written by the service.';
comment on column public.coach_messages.reply_to is
  'Coach replies only: the person''s message this reply answers. Written by the service.';
