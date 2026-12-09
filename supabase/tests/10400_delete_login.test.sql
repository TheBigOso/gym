-- 10400 private.delete_login: with row level security on auth.users (as Supabase Auth sets it), the service role
-- cannot delete a login directly, but the function deletes exactly the signed-in person's login and nobody else's.
alter table auth.users enable row level security;
insert into auth.users (id, email) values
  ('a4000000-0000-4000-8000-000000000001', 'login-a@example.com'),
  ('a4000000-0000-4000-8000-000000000002', 'login-b@example.com');

do $$
declare
  n integer;
begin
  -- Acting for person A, as the api does: claims of A, then back to the service's own role.
  perform set_config('request.jwt.claims', '{"sub":"a4000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
  set local role gymbro_service;

  -- The old way matched no row (the bug).
  delete from auth.users where id = 'a4000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'expected row level security to hide auth.users from gymbro_service, deleted %', n; end if;

  -- Someone else's login: refused.
  begin
    perform private.delete_login('a4000000-0000-4000-8000-000000000002');
    raise exception 'deleted another person''s login';
  exception when insufficient_privilege then null;
  end;

  -- Their own: exactly one.
  n := private.delete_login('a4000000-0000-4000-8000-000000000001');
  if n <> 1 then raise exception 'delete_login deleted % logins, expected 1', n; end if;
  reset role;
end $$;

do $$ begin
  if exists (select from auth.users where id = 'a4000000-0000-4000-8000-000000000001') then raise exception 'login A still there'; end if;
  if not exists (select from auth.users where id = 'a4000000-0000-4000-8000-000000000002') then raise exception 'login B was deleted'; end if;
end $$;

-- The app's roles may not call it.
do $$ begin
  if has_function_privilege('authenticated', 'private.delete_login(uuid)', 'execute') then raise exception 'authenticated may call delete_login'; end if;
  if has_function_privilege('anon', 'private.delete_login(uuid)', 'execute') then raise exception 'anon may call delete_login'; end if;
  if has_function_privilege('service_role', 'private.delete_login(uuid)', 'execute') then raise exception 'service_role may call delete_login'; end if;
end $$;

-- Leave the shared stand-in as the other tests expect it (each test file runs in its own transaction anyway).
alter table auth.users disable row level security;
