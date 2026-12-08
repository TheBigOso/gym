-- Server wave 1 joining: the local auth stand-in reads an empty claims setting as nobody signed in, the way a test
-- goes back to the database owner (set_config('request.jwt.claims', '', true)). Rolls back at the end.
\set ON_ERROR_STOP 1
select set_config('request.jwt.claims', '', true);
do $$ begin
  assert auth.uid() is null, 'empty claims: no user';
  assert auth.role() = 'anon', 'empty claims: anon';
end $$;
select set_config('request.jwt.claims', '{"sub": "b9060000-0000-0000-0000-000000000001", "role": "authenticated"}', true);
do $$ begin
  assert auth.uid() = 'b9060000-0000-0000-0000-000000000001', 'claims with a user: that user';
  assert auth.role() = 'authenticated', 'claims with a role: that role';
end $$;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
do $$ begin
  assert auth.uid() is null, 'service claims: no user';
  assert auth.role() = 'service_role', 'service claims: service_role';
end $$;
rollback;
