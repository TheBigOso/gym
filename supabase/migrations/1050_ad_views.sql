-- Accounts stream, part 6: the once-a-day video ad record (GYM-74.1, GYM-111, GYM-112, GYM-42.2).

-- One row per person per day the video ad was shown or counted as shown. The day is the date in the person's
-- own time zone, so the ad comes back at their midnight, on every device (GYM-74).
-- reason: 'shown' (the ad played or was skipped), 'go_pro' (the person tapped Go Pro, no ads: counts as shown,
-- GYM-112), 'first_day' (written by create_profile: a brand new person's whole first day is ad free, GYM-111).
-- Row level security in plain words: a person reads only their own rows and may add a row only for themselves,
-- only for today in their own time zone, and only as 'shown' or 'go_pro'. Rows are never changed or removed
-- from the app.
create table public.ad_views (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  reason text not null default 'shown' check (reason in ('shown', 'go_pro', 'first_day')),
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.ad_views enable row level security;
revoke all on public.ad_views from public, anon, authenticated;
grant select on public.ad_views to authenticated;
grant insert (user_id, day, reason) on public.ad_views to authenticated;
grant select, insert, update, delete on public.ad_views to service_role;

create policy "read own ad days" on public.ad_views for select to authenticated
  using (user_id = auth.uid());
create policy "add own ad day for today" on public.ad_views for insert to authenticated
  with check (user_id = auth.uid() and day = private.today_for(auth.uid()) and reason in ('shown', 'go_pro'));

insert into private.account_data (table_name, user_column, delete_order, storage_bucket, storage_path_column, stream) values
  ('public.ad_views', 'user_id', 920, null, null, 'accounts')
on conflict (table_name, user_column) do nothing;

-- The one call the app makes after sign-in or on the first open of the day (GYM-74.1, GYM-111):
-- whether to play today's video ad, whether banners show, and whether the account is Pro.
-- Pro: no ads. A brand new person's first day (in their time zone): no ads at all.
-- Otherwise one video ad per day; banners every day after the first.
create or replace function public.ad_status()
returns table (show_video_ad boolean, show_banners boolean, is_pro boolean, today date)
language plpgsql stable security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  pro boolean;
  first_day boolean;
  local_today date;
begin
  if caller is null then
    raise exception 'Sign in first.' using hint = 'not_signed_in';
  end if;
  pro := private.is_pro(caller);
  local_today := private.today_for(caller);
  select (p.created_at at time zone p.time_zone)::date = local_today into first_day
  from public.profiles p where p.id = caller;
  first_day := coalesce(first_day, true);
  return query select
    not pro and not first_day
      and not exists (select 1 from public.ad_views a where a.user_id = caller and a.day = local_today),
    not pro and not first_day,
    pro,
    local_today;
end $$;

-- Today's ad counts as shown (it played, was skipped, or Go Pro was tapped). Safe to call twice.
create or replace function public.record_ad_shown(how text default 'shown') returns date
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  local_today date;
begin
  if caller is null then
    raise exception 'Sign in first.' using hint = 'not_signed_in';
  end if;
  if how not in ('shown', 'go_pro') then
    raise exception 'Unknown reason: %', how using hint = 'bad_reason';
  end if;
  if not exists (select 1 from public.profiles p where p.id = caller) then
    raise exception 'Pick a profile name first.' using hint = 'no_profile';
  end if;
  local_today := private.today_for(caller);
  insert into public.ad_views (user_id, day, reason) values (caller, local_today, how)
  on conflict (user_id, day) do nothing;
  return local_today;
end $$;

revoke execute on function public.ad_status() from public, anon;
revoke execute on function public.record_ad_shown(text) from public, anon;
grant execute on function public.ad_status() to authenticated;
grant execute on function public.record_ad_shown(text) to authenticated;
