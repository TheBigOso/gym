//! Daily clean-ups.
//!
//! - Removed saved workouts (GYM-201): restore is offered for 30 days (worked out by the training
//!   stream's functions); the contents are kept until day 90 so a share link still works, then
//!   `public.purge_removed_saved_workouts()` deletes them.
//! - Unconfirmed accounts (GYM-102): an email account not confirmed within 7 days is removed, which
//!   frees the email. An unconfirmed account has no profile, so no user rows go with it.

use sqlx::PgPool;

use super::JobError;

pub async fn purge_removed_saved_workouts(pool: &PgPool) -> Result<i32, JobError> {
    Ok(
        sqlx::query_scalar("select public.purge_removed_saved_workouts()")
            .fetch_one(pool)
            .await?,
    )
}

pub async fn remove_unconfirmed_accounts(pool: &PgPool) -> Result<u64, JobError> {
    Ok(sqlx::query(
        "delete from auth.users u
          where u.email_confirmed_at is null
            and u.created_at < now() - interval '7 days'
            and not exists (select 1 from public.profiles p where p.id = u.id)",
    )
    .execute(pool)
    .await?
    .rows_affected())
}

#[derive(Debug, Default, Clone, PartialEq, Eq)]
pub struct CleanupReport {
    pub saved_workouts: i32,
    pub accounts: u64,
}

pub async fn run(pool: &PgPool) -> Result<CleanupReport, JobError> {
    Ok(CleanupReport {
        saved_workouts: purge_removed_saved_workouts(pool).await?,
        accounts: remove_unconfirmed_accounts(pool).await?,
    })
}
