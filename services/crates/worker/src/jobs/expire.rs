//! Pro expiry (GYM-117): a cancelled Pro runs to ends_at, then the plan turns to Free through
//! service_set_entitlement, which closes the open pro_periods row at that time. Nothing is deleted.

use sqlx::PgPool;
use time::OffsetDateTime;
use uuid::Uuid;

use super::JobError;

pub async fn run(pool: &PgPool) -> Result<u64, JobError> {
    let due: Vec<(Uuid, OffsetDateTime)> = sqlx::query_as(
        "select user_id, ends_at from public.entitlements
          where plan = 'pro' and ends_at is not null and ends_at <= now()",
    )
    .fetch_all(pool)
    .await?;
    let mut changed = 0;
    for (user_id, ends_at) in due {
        // Checked again inside the call's own row lock, so a renewal that lands at the same moment wins.
        let done = sqlx::query(
            "select public.service_set_entitlement(e.user_id, 'free', null, e.store, false, null, e.ends_at, e.payment_problem, e.ends_at)
               from public.entitlements e
              where e.user_id = $1 and e.plan = 'pro' and e.ends_at = $2 and e.ends_at <= now()",
        )
        .bind(user_id)
        .bind(ends_at)
        .execute(pool)
        .await?
        .rows_affected();
        changed += done;
    }
    Ok(changed)
}
