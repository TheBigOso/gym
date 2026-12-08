-- Server wave 1, after the dev push: the AI coach service (services/crates/clients, coach.rs) keeps on each coach
-- reply the model that wrote it, its token counts and its cost, so the Developer panel can show cost per answer.
-- The daily totals stay in coach_usage. User turns leave these empty.
-- Row rules are unchanged (4080): a person reads and deletes only their own conversation; only the service writes.
alter table public.coach_messages
  add column model text check (model is null or length(model) between 1 and 100),
  add column tokens_in integer check (tokens_in is null or tokens_in >= 0),
  add column tokens_out integer check (tokens_out is null or tokens_out >= 0),
  add column cost_cents numeric(10, 4) check (cost_cents is null or cost_cents >= 0);

comment on column public.coach_messages.model is 'Coach replies only: the Claude model id that wrote it. Written by the service.';
comment on column public.coach_messages.cost_cents is 'Coach replies only: the cost of this answer in US cents, from the real token counts.';
