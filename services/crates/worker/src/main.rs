//! gymbro-worker: runs the scheduled jobs, or one job once.
//!
//! Usage:
//!   gymbro-worker              run every job on its schedule until stopped
//!   gymbro-worker once <job>   run one job now (stamp, ranks, expire, notices, pushes, hashes, cleanup)
//!   gymbro-worker list         show the jobs and their schedules
//!
//! Settings come from environment variables only (see services/crates/worker/.env.example).

use anyhow::Context;
use gymbro_worker::jobs::notices::Senders;
use gymbro_worker::schedule;
use sqlx::postgres::PgPoolOptions;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env().unwrap_or_else(|_| "info".into()),
        )
        .init();
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.first().map(String::as_str) == Some("list") {
        for (name, cron, what) in schedule::JOBS {
            println!("{name:8} {cron:16} {what}");
        }
        return Ok(());
    }

    let url = std::env::var("DATABASE_URL").context("DATABASE_URL is not set")?;
    let pool = PgPoolOptions::new()
        .max_connections(5)
        .connect(&url)
        .await
        .context("connecting to the database")?;
    let senders = Senders::from_env();

    if args.first().map(String::as_str) == Some("once") {
        let name = args
            .get(1)
            .context("name a job: stamp, ranks, expire, notices, pushes, hashes, cleanup")?;
        let summary = schedule::run_once(name, &pool, &senders).await?;
        println!("{name}: {summary}");
        return Ok(());
    }

    if senders.email.is_none() {
        tracing::warn!("RESEND_API_KEY or EMAIL_FROM not set: Pro end emails are skipped");
    }
    let mut scheduler = schedule::build(pool, senders).await?;
    scheduler.start().await?;
    tracing::info!("gymbro-worker started");
    tokio::signal::ctrl_c().await?;
    tracing::info!("stopping");
    scheduler.shutdown().await?;
    Ok(())
}
