-- Accounts stream, part 1: the private schema, shared helpers and the delete account list (GYM-01.1, GYM-208).

-- The private schema is never exposed by the Supabase API. Row level security rules may call its functions.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- Sets updated_at on every update. Any stream may reuse it.
create or replace function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- The list of tables that hold a person's rows. delete_account (migration 1090) removes the person's rows
-- from every table in it, smallest delete_order first. Each stream adds its own tables (see supabase/SHAPES.md).
-- Row level security in plain words: nobody but the database owner reads or changes this list.
create table if not exists private.account_data (
  table_name regclass not null,
  user_column name not null,
  delete_order integer not null,
  storage_bucket text,
  storage_path_column name,
  stream text not null,
  primary key (table_name, user_column),
  check ((storage_bucket is null) = (storage_path_column is null))
);
alter table private.account_data enable row level security;
revoke all on private.account_data from public, anon, authenticated, service_role;
