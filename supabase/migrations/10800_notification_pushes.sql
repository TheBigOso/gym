-- Push notifications (GYM-244): which notices inside the app were already pushed to the phone (GYM-136 reply
-- notices), so the worker's pushes job sends each one once, even after a restart or with two workers.
-- The worker claims a notice here before sending and gives the claim back if the send fails
-- (services/crates/worker/src/jobs/pushes.rs). The Pro end pushes (GYM-200) keep their own pro_end_notices.

create table public.notification_pushes (
  notification_id uuid primary key references public.notifications (id) on delete cascade,
  claimed_at timestamptz not null default now()
);
comment on table public.notification_pushes is
  'GYM-244: a notice the worker pushed (or is pushing) to the phone. Service only.';

-- Row level security in plain words: nobody in the app reads, adds, changes or removes these rows. Only the
-- service (the worker) does. There is no policy, so signed-in people and visitors see nothing.
alter table public.notification_pushes enable row level security;
revoke all on public.notification_pushes from public, anon, authenticated;
grant select, insert, delete on public.notification_pushes to service_role;

-- The pushes job looks only at recent reply notices.
create index notifications_reply_push on public.notifications (created_at) where kind = 'comment_reply';

-- Sign out on a phone removes that phone's token with a plain delete ("remove own push tokens" in
-- 1070_notifications.sql), so no new function is needed for it.
