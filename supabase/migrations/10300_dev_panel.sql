-- Server wave 2, stream s5: the developer panel api (services/crates/api/src/routes/developer.rs).
--
-- 1. dev_tickets.client_id: the UUID the phone makes for each Create tap. Unique, so a resend after a lost answer
--    finds the ticket already made and never opens a second GitHub issue. Older rows have none (null).
-- 2. dev_tickets.github_url: the issue's web address, so a resend can answer with the same url.
-- 3. public.dev_whoami(): is the signed-in person a developer, and are they the owner. The api's
--    TwoFactorDeveloper check (crates/api/src/extract.rs, stream s2) calls it inside a transaction that acts as
--    the user, after it has checked the token is aal2. Contract: one row, (is_developer boolean, is_owner boolean),
--    both false for anyone without a role and for a signed-out caller. The owner counts as a developer.
-- 4. The service writes tickets as service_role (only after GitHub made the issue); grants spelled out here so
--    they do not rest on Supabase default privileges.
--
-- Row rules are unchanged (4090, 4080): only developers (owner included) read tickets and everyone's coach usage;
-- nobody writes tickets from the app.

alter table public.dev_tickets
  add column client_id uuid,
  add column github_url text check (github_url is null or length(github_url) <= 500);
alter table public.dev_tickets add constraint dev_tickets_client_id_key unique (client_id);

comment on column public.dev_tickets.client_id is 'The Create tap''s UUID from the phone. Unique: a resend never makes a second issue.';
comment on column public.dev_tickets.github_url is 'The GitHub issue web address, written by the service.';

grant select, insert, update on public.dev_tickets to service_role;
grant select on public.coach_usage to service_role;

-- Developer and owner status of the signed-in person. Reads only the caller's own role row.
create or replace function public.dev_whoami()
returns table (is_developer boolean, is_owner boolean)
language sql stable security definer set search_path = '' as $$
  select coalesce(private.is_developer(auth.uid()), false), coalesce(private.is_owner(auth.uid()), false)
$$;
revoke execute on function public.dev_whoami() from public, anon;
grant execute on function public.dev_whoami() to authenticated, service_role;
