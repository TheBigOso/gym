//! Runs against the local PostgreSQL 16 (see supabase/README.md). Makes its own database
//! `gym_v5_db_<test>`, loads Supabase's auth stand-in (supabase/tests/auth-stub.sql), and checks
//! that a user transaction sees only that user's rows.
//!
//! Address of the server: GYMBRO_TEST_ADMIN_URL (default postgres://claude:claude@localhost:5432/postgres).
//! Set GYMBRO_SKIP_DB_TESTS=1 to skip these where no Postgres runs (for example inside Docker).

use gymbro_db::{begin_as_user, connect, delete_account, delete_login, DbError, StorageFile};
use serde_json::json;
use sqlx::PgPool;

const ALICE: &str = "11111111-1111-4111-8111-111111111111";
const BOB: &str = "22222222-2222-4222-8222-222222222222";

fn admin_url() -> String {
    std::env::var("GYMBRO_TEST_ADMIN_URL")
        .unwrap_or_else(|_| "postgres://claude:claude@localhost:5432/postgres".into())
}

fn skip() -> bool {
    std::env::var("GYMBRO_SKIP_DB_TESTS").is_ok_and(|v| v == "1")
}

/// A fresh database with the auth stand-in, two users and a private table with row level security.
async fn fresh_db(name: &str) -> PgPool {
    let db = format!("gym_v5_db_{name}");
    let admin = connect(&admin_url(), 1)
        .await
        .expect("local Postgres must run (or set GYMBRO_SKIP_DB_TESTS=1)");
    sqlx::raw_sql(sqlx::AssertSqlSafe(format!(
        "drop database if exists {db} with (force)"
    )))
    .execute(&admin)
    .await
    .unwrap();
    sqlx::raw_sql(sqlx::AssertSqlSafe(format!("create database {db}")))
        .execute(&admin)
        .await
        .unwrap();
    admin.close().await;

    let base = admin_url();
    let url = format!("{}/{db}", &base[..base.rfind('/').unwrap()]);
    let pool = connect(&url, 1).await.unwrap();
    let stub = std::fs::read_to_string(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../../../supabase/tests/auth-stub.sql"
    ))
    .unwrap();
    sqlx::raw_sql(sqlx::AssertSqlSafe(stub))
        .execute(&pool)
        .await
        .unwrap();
    sqlx::raw_sql(sqlx::AssertSqlSafe(format!(
        "insert into auth.users (id, email) values ('{ALICE}', 'alice@example.com'), ('{BOB}', 'bob@example.com');
         create table public.notes (id serial primary key, user_id uuid not null references auth.users(id), body text not null);
         alter table public.notes enable row level security;
         -- Each person reads, adds, changes and deletes only their own notes.
         create policy notes_own on public.notes for all to authenticated
           using (user_id = auth.uid()) with check (user_id = auth.uid());
         grant select, insert, update, delete on public.notes to authenticated;
         grant usage on sequence public.notes_id_seq to authenticated;
         insert into public.notes (user_id, body) values ('{ALICE}', 'alice private'), ('{BOB}', 'bob private');"
    )))
    .execute(&pool)
    .await
    .unwrap();
    pool
}

/// The body of migration 10400's private.delete_login, for these databases (the auth stand-in has
/// no `private` schema and no gymbro_service grants).
const DELETE_LOGIN_STAND_IN: &str = "create schema if not exists private;
  create or replace function private.delete_login(target uuid) returns integer
  language plpgsql security definer set search_path = '' as $$
  declare n integer;
  begin
    if target is null or target is distinct from auth.uid() then
      raise exception 'not yours' using errcode = '42501';
    end if;
    delete from auth.users where id = target;
    get diagnostics n = row_count;
    return n;
  end $$;";

fn claims(sub: &str) -> serde_json::Value {
    json!({"sub": sub, "role": "authenticated", "aud": "authenticated", "email": "x@example.com"})
}

#[tokio::test]
async fn a_user_sees_only_their_own_rows() {
    if skip() {
        return;
    }
    let pool = fresh_db("rls").await;

    let mut tx = begin_as_user(&pool, &claims(ALICE)).await.unwrap();
    let uid: String = sqlx::query_scalar("select auth.uid()::text")
        .fetch_one(&mut *tx)
        .await
        .unwrap();
    assert_eq!(uid, ALICE);
    let role: String = sqlx::query_scalar("select current_user::text")
        .fetch_one(&mut *tx)
        .await
        .unwrap();
    assert_eq!(role, "authenticated");
    let bodies: Vec<String> = sqlx::query_scalar("select body from public.notes order by id")
        .fetch_all(&mut *tx)
        .await
        .unwrap();
    assert_eq!(bodies, vec!["alice private".to_string()]);

    // Asking for Bob's rows directly returns nothing; changing or deleting them touches nothing.
    let bob_rows: i64 =
        sqlx::query_scalar("select count(*) from public.notes where user_id = $1::uuid")
            .bind(BOB)
            .fetch_one(&mut *tx)
            .await
            .unwrap();
    assert_eq!(bob_rows, 0);
    let changed = sqlx::query("update public.notes set body = 'hacked' where user_id = $1::uuid")
        .bind(BOB)
        .execute(&mut *tx)
        .await
        .unwrap();
    assert_eq!(changed.rows_affected(), 0);
    let deleted = sqlx::query("delete from public.notes where user_id = $1::uuid")
        .bind(BOB)
        .execute(&mut *tx)
        .await
        .unwrap();
    assert_eq!(deleted.rows_affected(), 0);
    tx.commit().await.unwrap();

    // Writing a row in Bob's name is refused.
    let mut tx = begin_as_user(&pool, &claims(ALICE)).await.unwrap();
    let err = sqlx::query("insert into public.notes (user_id, body) values ($1::uuid, 'forged')")
        .bind(BOB)
        .execute(&mut *tx)
        .await
        .unwrap_err();
    assert_eq!(
        err.as_database_error().and_then(|d| d.code()).as_deref(),
        Some("42501")
    );
    drop(tx);

    let bob_body: String =
        sqlx::query_scalar("select body from public.notes where user_id = $1::uuid")
            .bind(BOB)
            .fetch_one(&pool)
            .await
            .unwrap();
    assert_eq!(bob_body, "bob private");
}

#[tokio::test]
async fn identity_never_leaks_to_the_next_use_of_a_pooled_connection() {
    if skip() {
        return;
    }
    // The pool has one connection, so the next query reuses the same one.
    let pool = fresh_db("leak").await;
    let tx = begin_as_user(&pool, &claims(ALICE)).await.unwrap();
    tx.commit().await.unwrap();
    let (user, claims_now): (String, Option<String>) = sqlx::query_as(
        "select current_user::text, nullif(current_setting('request.jwt.claims', true), '')",
    )
    .fetch_one(&pool)
    .await
    .unwrap();
    assert_eq!(user, "claude");
    assert_eq!(claims_now, None);

    // Same after a rollback.
    let tx = begin_as_user(&pool, &claims(BOB)).await.unwrap();
    tx.rollback().await.unwrap();
    // (Read the setting directly: after a reset Postgres keeps it as an empty string, which the
    // local auth stand-in's auth.uid() cannot parse; real Supabase treats it as no user.)
    let (user, claims_now): (String, Option<String>) = sqlx::query_as(
        "select current_user::text, nullif(current_setting('request.jwt.claims', true), '')",
    )
    .fetch_one(&pool)
    .await
    .unwrap();
    assert_eq!(user, "claude");
    assert_eq!(claims_now, None);
}

#[tokio::test]
async fn the_role_claim_cannot_raise_rights() {
    if skip() {
        return;
    }
    let pool = fresh_db("role").await;
    let mut c = claims(ALICE);
    c["role"] = json!("service_role");
    let mut tx = begin_as_user(&pool, &c).await.unwrap();
    let (role, claim_role): (String, String) =
        sqlx::query_as("select current_user::text, auth.role()")
            .fetch_one(&mut *tx)
            .await
            .unwrap();
    assert_eq!(role, "authenticated");
    assert_eq!(claim_role, "authenticated");
    let n: i64 = sqlx::query_scalar("select count(*) from public.notes")
        .fetch_one(&mut *tx)
        .await
        .unwrap();
    assert_eq!(n, 1);
}

#[tokio::test]
async fn claims_without_a_user_are_refused() {
    if skip() {
        return;
    }
    let pool = fresh_db("nosub").await;
    assert!(matches!(
        begin_as_user(&pool, &json!({"role": "authenticated"})).await,
        Err(DbError::NoSubject)
    ));
    assert!(matches!(
        begin_as_user(&pool, &json!({"sub": "nope"})).await,
        Err(DbError::NoSubject)
    ));
}

#[tokio::test]
async fn delete_account_reports_a_missing_function_then_deletes_only_the_caller() {
    if skip() {
        return;
    }
    let pool = fresh_db("delete").await;

    // Before stream 1's function lands: a clear "missing" answer and nothing changed.
    let mut tx = begin_as_user(&pool, &claims(ALICE)).await.unwrap();
    assert!(matches!(
        delete_account(&mut tx).await,
        Err(DbError::MissingFunction(_))
    ));
    drop(tx);

    // A test stand-in shaped like the expected function: no arguments, acts on auth.uid().
    sqlx::raw_sql(
        "create function public.delete_account() returns jsonb language plpgsql security definer set search_path = '' as $$
         begin
           if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
           delete from public.notes where user_id = auth.uid();
           return jsonb_build_object('storage_files', jsonb_build_array(jsonb_build_object('bucket', 'progress-photos', 'path', auth.uid()::text || '/a.jpg')));
         end $$;
         revoke execute on function public.delete_account() from public;
         grant execute on function public.delete_account() to authenticated;",
    )
    .execute(&pool)
    .await
    .unwrap();

    let mut tx = begin_as_user(&pool, &claims(ALICE)).await.unwrap();
    let report = delete_account(&mut tx).await.unwrap();
    assert_eq!(
        report.storage_files,
        vec![StorageFile {
            bucket: "progress-photos".into(),
            path: format!("{ALICE}/a.jpg"),
        }]
    );
    // The function leaves the login; delete_login removes exactly the caller's, through
    // private.delete_login (migration 10400; a stand-in with the same body here).
    assert!(matches!(
        delete_login(&mut tx, ALICE.parse().unwrap()).await,
        Err(DbError::MissingFunction(_))
    ));
    drop(tx);
    sqlx::raw_sql(DELETE_LOGIN_STAND_IN)
        .execute(&pool)
        .await
        .unwrap();
    let mut tx = begin_as_user(&pool, &claims(ALICE)).await.unwrap();
    delete_account(&mut tx).await.unwrap();
    assert_eq!(
        delete_login(&mut tx, ALICE.parse().unwrap()).await.unwrap(),
        1
    );
    tx.commit().await.unwrap();

    let left: Vec<String> = sqlx::query_scalar("select email from auth.users order by email")
        .fetch_all(&pool)
        .await
        .unwrap();
    assert_eq!(left, vec!["bob@example.com".to_string()]);
    let notes: Vec<String> = sqlx::query_scalar("select body from public.notes")
        .fetch_all(&pool)
        .await
        .unwrap();
    assert_eq!(notes, vec!["bob private".to_string()]);
}

#[tokio::test]
async fn delete_login_that_removes_no_login_is_an_error_and_nothing_is_kept() {
    if skip() {
        return;
    }
    // GYM-222: on a real stack the login delete matched no row (row level security on auth.users)
    // and the account was reported deleted with its login still there. Anything but one deleted
    // login must now be an error, and the transaction is never committed.
    let pool = fresh_db("nologin").await;
    sqlx::raw_sql(
        "create schema if not exists private;
         create function private.delete_login(target uuid) returns integer language sql as $$ select 0 $$;",
    )
    .execute(&pool)
    .await
    .unwrap();
    let mut tx = begin_as_user(&pool, &claims(ALICE)).await.unwrap();
    sqlx::query("delete from public.notes where user_id = auth.uid()")
        .execute(&mut *tx)
        .await
        .unwrap();
    assert!(matches!(
        delete_login(&mut tx, ALICE.parse().unwrap()).await,
        Err(DbError::BadAnswer(_))
    ));
    drop(tx);
    let notes: i64 = sqlx::query_scalar("select count(*) from public.notes")
        .fetch_one(&pool)
        .await
        .unwrap();
    assert_eq!(
        notes, 2,
        "the rows must stay when the login could not be deleted"
    );

    // Someone else's login is refused by the real function's rule.
    sqlx::raw_sql(DELETE_LOGIN_STAND_IN)
        .execute(&pool)
        .await
        .unwrap();
    let mut tx = begin_as_user(&pool, &claims(ALICE)).await.unwrap();
    assert!(matches!(
        delete_login(&mut tx, BOB.parse().unwrap()).await,
        Err(DbError::NotAllowed)
    ));
}
