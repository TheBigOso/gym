-- Developer tickets (GYM-43.3, GYM-77, GYM-184). Replaces developer/stand-in.ts standInTickets and
-- developer/store.ts tickets. The service makes the GitHub issue and writes the row; the app never writes.

create table public.dev_tickets (
  number text primary key check (number ~ '^GYM-[0-9]+$'),
  title text not null check (length(btrim(title)) between 1 and 200),
  description text not null default '' check (length(description) <= 10000),
  kind text check (kind in ('bug', 'change', 'new_idea')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'done')),
  -- The screen the developer came from, when "Attach the screen I was on" was on.
  attached_screen text check (length(attached_screen) <= 200),
  created_by uuid references auth.users (id) on delete set null,
  github_issue integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index dev_tickets_newest on public.dev_tickets (created_at desc);
create trigger dev_tickets_touch before update on public.dev_tickets
  for each row execute function public.social_touch_updated_at();

-- Row rules in plain words: only people with developer status (the owner included) read tickets. Nobody
-- writes from the app; the service does.
alter table public.dev_tickets enable row level security;
create policy dev_tickets_developers_read on public.dev_tickets for select to authenticated
  using (public.social_i_am_developer());
revoke all on public.dev_tickets from anon, authenticated;
grant select on public.dev_tickets to authenticated;
