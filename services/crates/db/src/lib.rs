//! Postgres access.
//!
//! The service connects as its own role (`gymbro_service`, never the postgres superuser). Work
//! done for a signed-in user runs inside a transaction that first switches to the
//! `authenticated` role and sets `request.jwt.claims` to the user's verified token claims,
//! exactly as Supabase's own API does. So `auth.uid()` returns that user and every row level
//! security rule applies: the service cannot read or change another person's private rows on a
//! user's behalf, even by mistake. Only jobs and webhooks use the service's own rights.

use std::time::Duration;

use sqlx::postgres::{PgPool, PgPoolOptions};
use sqlx::{Postgres, Transaction};
use uuid::Uuid;

pub use sqlx::PgPool as Pool;

/// A transaction running as a signed-in user. Commit it to keep the changes; dropping it rolls
/// them back.
pub type UserTx = Transaction<'static, Postgres>;

#[derive(Debug, thiserror::Error)]
pub enum DbError {
    /// The claims given do not name a user.
    #[error("claims have no user id in sub")]
    NoSubject,
    /// A database function the code calls has not been created yet (Postgres code 42883).
    #[error("database function {0} does not exist yet")]
    MissingFunction(&'static str),
    /// Row level security or a grant refused the action (Postgres code 42501).
    #[error("not allowed by the database")]
    NotAllowed,
    #[error(transparent)]
    Sqlx(#[from] sqlx::Error),
}

impl DbError {
    /// True when the database could not be reached at all (as opposed to refusing a query).
    pub fn is_unavailable(&self) -> bool {
        matches!(
            self,
            DbError::Sqlx(sqlx::Error::PoolTimedOut | sqlx::Error::Io(_) | sqlx::Error::PoolClosed)
        )
    }
}

/// Opens the connection pool. Use the Supabase session pooler address or the direct address:
/// the transaction pooler (port 6543) does not keep prepared statements, which sqlx uses.
pub async fn connect(database_url: &str, max_connections: u32) -> Result<PgPool, DbError> {
    Ok(pool_options(max_connections).connect(database_url).await?)
}

/// A pool that connects on first use, so the service can start (and answer /health) while the
/// database is still waking up.
pub fn connect_lazy(database_url: &str, max_connections: u32) -> Result<PgPool, DbError> {
    Ok(pool_options(max_connections).connect_lazy(database_url)?)
}

fn pool_options(max_connections: u32) -> PgPoolOptions {
    PgPoolOptions::new()
        .max_connections(max_connections)
        .min_connections(0)
        .acquire_timeout(Duration::from_secs(5))
        .idle_timeout(Some(Duration::from_secs(300)))
        .max_lifetime(Some(Duration::from_secs(1800)))
}

/// Starts a transaction that acts as the user in `claims` (the verified token claims, which
/// must include `sub`). Inside it, `auth.uid()` is that user and row level security applies.
///
/// `set_config(..., true)` and `set local role` last only until the transaction ends, so a
/// pooled connection never carries one user's identity into the next request.
pub async fn begin_as_user(pool: &PgPool, claims: &serde_json::Value) -> Result<UserTx, DbError> {
    let sub = claims
        .get("sub")
        .and_then(|v| v.as_str())
        .and_then(|s| Uuid::parse_str(s).ok())
        .ok_or(DbError::NoSubject)?;
    // Whatever the token said, the database role is always `authenticated` here.
    let mut claims = claims.clone();
    claims["role"] = serde_json::Value::String("authenticated".into());

    let mut tx = pool.begin().await?;
    sqlx::query(
        "select set_config('request.jwt.claims', $1, true), \
                set_config('request.jwt.claim.sub', $2, true), \
                set_config('request.jwt.claim.role', 'authenticated', true)",
    )
    .bind(claims.to_string())
    .bind(sub.to_string())
    .execute(&mut *tx)
    .await?;
    sqlx::query("set local role authenticated")
        .execute(&mut *tx)
        .await?;
    Ok(tx)
}

/// Checks the database answers (for readiness checks).
pub async fn ping(pool: &PgPool) -> Result<(), DbError> {
    sqlx::query("select 1").execute(pool).await?;
    Ok(())
}

/// Deletes the signed-in user's account data by calling `public.delete_account()`, which
/// stream 1 (accounts) creates. The function works on `auth.uid()`, so it must run in a
/// transaction from [`begin_as_user`]. Until the function exists this returns
/// [`DbError::MissingFunction`] and nothing is changed.
pub async fn delete_account(tx: &mut UserTx) -> Result<(), DbError> {
    sqlx::query("select public.delete_account()")
        .execute(&mut **tx)
        .await
        .map_err(map_error("public.delete_account()"))?;
    Ok(())
}

fn map_error(function: &'static str) -> impl Fn(sqlx::Error) -> DbError {
    move |e| match &e {
        sqlx::Error::Database(d) if d.code().as_deref() == Some("42883") => {
            DbError::MissingFunction(function)
        }
        sqlx::Error::Database(d) if d.code().as_deref() == Some("42501") => DbError::NotAllowed,
        _ => DbError::Sqlx(e),
    }
}
