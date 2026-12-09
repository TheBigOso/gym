-- Wave 3 fixes: a developer ticket is made once, even when the request times out at GitHub.
--
-- POST /v1/dev/tickets (services/crates/api/src/routes/developer.rs) used to hold one database transaction open
-- while it waited on GitHub. When the 20 second timeout fired after GitHub had made the issue, the transaction rolled
-- back, no dev_tickets row was kept, and a resend opened a second issue.
--
-- Now the service first reserves the Create tap's client_id here (a short transaction), calls GitHub with no
-- transaction open, then fills in this row and writes the dev_tickets row (another short transaction).
-- * A resend whose reservation already has a GitHub issue gets that issue back (and the dev_tickets row is written if
--   it was missing).
-- * A resend while the reservation is fresh and has no issue yet waits a moment, then is told to try again.
-- * A resend after the reservation has been pending for a few minutes first looks on GitHub for an issue whose body
--   carries the client_id marker, and only creates a new one when there is none.
--
-- Row rules in plain words: nobody reads or writes these rows from the app; only the service (service_role) does.
-- RLS is on with no policies, so signed-in and signed-out callers see nothing.

create table public.dev_ticket_creates (
  client_id uuid primary key,
  created_by uuid references auth.users (id) on delete set null,
  reserved_at timestamptz not null default now(),
  attempts integer not null default 1 check (attempts >= 1),
  number text check (number is null or number ~ '^GYM-[0-9]+$'),
  github_issue integer,
  github_url text check (github_url is null or length(github_url) <= 500),
  finished_at timestamptz,
  constraint dev_ticket_creates_finished_whole check (
    (finished_at is null and github_issue is null)
    or (finished_at is not null and github_issue is not null and number is not null)
  )
);

comment on table public.dev_ticket_creates is
  'One row per developer panel Create tap (client_id), reserved before GitHub is called. Service only.';
comment on column public.dev_ticket_creates.reserved_at is
  'When the latest attempt started. A row with no issue older than a few minutes may be taken over by a resend.';

alter table public.dev_ticket_creates enable row level security;
revoke all on public.dev_ticket_creates from public, anon, authenticated;
grant select, insert, update on public.dev_ticket_creates to service_role;
