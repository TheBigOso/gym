//! The job schedule (tokio-cron-scheduler, six fields with seconds, times in UTC).

use std::future::Future;
use std::sync::Arc;

use sqlx::PgPool;
use tokio_cron_scheduler::{Job, JobScheduler, JobSchedulerError};

use crate::jobs::{cleanup, expire, hashes, notices, pushes, ranks, stamp, JobError};

/// Every job, its schedule and what it does. Shown by `gymbro-worker list`.
pub const JOBS: &[(&str, &str, &str)] = &[
    (
        "stamp",
        "0 */5 * * * *",
        "every 5 minutes: hold suspicious new sets, stamp logged_on_pro",
    ),
    (
        "ranks",
        "30 */15 * * * *",
        "every 15 minutes: stamp, then rebuild leaderboard_rows",
    ),
    (
        "expire",
        "15 * * * * *",
        "every minute: turn Pro off at ends_at",
    ),
    (
        "notices",
        "0 7 * * * *",
        "hourly: 30, 14 and 3 day Pro end email and push",
    ),
    (
        "pushes",
        "45 * * * * *",
        "every minute: reply notices to the phone, each once (GYM-136, GYM-244)",
    ),
    (
        "hashes",
        "0 37 * * * *",
        "hourly: keep findable_hashes in step",
    ),
    (
        "cleanup",
        "0 23 10 * * *",
        "daily 10:23 UTC: purge removed saved workouts at 90 days, unconfirmed accounts at 7 days",
    ),
];

/// Runs one job by name once and returns a one-line summary.
pub async fn run_once(
    name: &str,
    pool: &PgPool,
    senders: &notices::Senders,
) -> Result<String, JobError> {
    Ok(match name {
        "stamp" => format!("{:?}", stamp::run(pool).await?),
        "ranks" => format!("{:?}", ranks::run(pool).await?),
        "expire" => format!("plans turned to Free: {}", expire::run(pool).await?),
        "notices" => format!("{:?}", notices::run(pool, senders).await?),
        "pushes" => format!("{:?}", pushes::run(pool, senders.push.as_ref()).await?),
        "hashes" => format!("{:?}", hashes::run(pool).await?),
        "cleanup" => format!("{:?}", cleanup::run(pool).await?),
        other => return Ok(format!("unknown job {other}")),
    })
}

async fn logged<F>(name: &'static str, work: F)
where
    F: Future<Output = Result<String, JobError>> + Send,
{
    match work.await {
        Ok(summary) => tracing::info!(job = name, %summary, "job done"),
        Err(error) => tracing::error!(job = name, %error, "job failed"),
    }
}

/// Builds the scheduler with every job. Call `start()` on the result.
pub async fn build(
    pool: PgPool,
    senders: notices::Senders,
) -> Result<JobScheduler, JobSchedulerError> {
    let scheduler = JobScheduler::new().await?;
    let senders = Arc::new(senders);
    for &(name, cron, _) in JOBS {
        let pool = pool.clone();
        let senders = senders.clone();
        let job = Job::new_async(cron, move |_id, _lock| {
            let pool = pool.clone();
            let senders = senders.clone();
            Box::pin(logged(name, async move {
                run_once(name, &pool, &senders).await
            }))
        })?;
        scheduler.add(job).await?;
    }
    Ok(scheduler)
}
