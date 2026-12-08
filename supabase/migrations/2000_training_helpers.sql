-- Training stream (GYM-01.2, GYM-83.1): small helpers the training tables share.
-- Every training table keeps its own rows per person; these helpers only stamp times and guard server-only columns.

-- True when the caller is the app (a signed-in person or someone signed out), false for the server's own roles.
-- The Rust jobs and webhooks run as service_role (or the integrator's gymbro_service role), never as authenticated.
create or replace function public.training_is_client() returns boolean
language sql stable
set search_path = ''
as $$
  select current_user in ('authenticated', 'anon')
$$;

-- Stamps updated_at on every change, so the sync can pull rows changed since its last pull.
create or replace function public.training_touch() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end $$;

revoke all on function public.training_is_client() from public;
revoke all on function public.training_touch() from public;
grant execute on function public.training_is_client() to authenticated, service_role;
