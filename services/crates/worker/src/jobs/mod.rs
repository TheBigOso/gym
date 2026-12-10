//! The scheduled jobs. Each is a plain async function over a pool, so tests call them directly.

pub mod cleanup;
pub mod expire;
pub mod hashes;
pub mod notices;
pub mod pushes;
pub mod ranks;
pub mod stamp;

use thiserror::Error;

#[derive(Debug, Error)]
pub enum JobError {
    #[error("database error: {0}")]
    Db(#[from] sqlx::Error),
    #[error(transparent)]
    Client(#[from] gymbro_clients::ClientError),
}

/// Latest body weight in lb per person, when the body weight table exists (a later stream adds
/// `body_weight_logs(user_id, weight, unit, logged_at)`). Fills the temp table `worker_body_weight`
/// for the rest of the transaction.
pub(crate) async fn load_body_weights(tx: &mut sqlx::PgConnection) -> Result<(), sqlx::Error> {
    sqlx::query(
        "create temp table if not exists worker_body_weight
           (user_id uuid primary key, lb numeric, change_7d_lb numeric) on commit drop",
    )
    .execute(&mut *tx)
    .await?;
    sqlx::query("truncate worker_body_weight")
        .execute(&mut *tx)
        .await?;
    let exists: bool =
        sqlx::query_scalar("select to_regclass('public.body_weight_logs') is not null")
            .fetch_one(&mut *tx)
            .await?;
    if exists {
        sqlx::query(
            "insert into worker_body_weight (user_id, lb, change_7d_lb)
             select distinct on (b.user_id) b.user_id,
                    public.training_convert(b.weight, b.unit, 'lb'),
                    public.training_convert(b.weight, b.unit, 'lb') - (
                      select public.training_convert(o.weight, o.unit, 'lb') from public.body_weight_logs o
                       where o.user_id = b.user_id and o.logged_at <= b.logged_at - interval '7 days'
                       order by o.logged_at desc limit 1)
               from public.body_weight_logs b
              order by b.user_id, b.logged_at desc",
        )
        .execute(&mut *tx)
        .await?;
    }
    Ok(())
}
