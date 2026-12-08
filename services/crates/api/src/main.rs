use std::net::SocketAddr;
use std::sync::Arc;

use anyhow::Context;
use gymbro_api::{router, AppState};
use gymbro_auth::{Verifier, VerifierConfig};
use gymbro_common::Config;
use tracing_subscriber::EnvFilter;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    tracing_subscriber::fmt()
        .json()
        .with_env_filter(
            EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| EnvFilter::new("info,tower_http=info")),
        )
        .init();

    // Exactly one crypto backend must be built in; fail at start, not on the first request.
    jsonwebtoken::crypto::CryptoProvider::try_get_default()
        .context("jsonwebtoken has no single crypto backend (check the aws_lc_rs feature)")?;

    let cfg = Config::from_env().context("reading settings")?;
    tracing::info!(config = ?cfg, "starting gymbro-api");

    let mut vcfg = VerifierConfig::new(&cfg.jwks_url, &cfg.jwt_issuer, &cfg.jwt_audience);
    vcfg.cache_ttl = cfg.jwks_cache_ttl;
    vcfg.leeway = cfg.jwt_leeway;
    let verifier = Arc::new(Verifier::new(vcfg)?);
    match verifier.prefetch().await {
        Ok(n) => tracing::info!(keys = n, "signing keys loaded"),
        Err(e) => {
            tracing::warn!(error = %e, "signing keys not loaded yet; will retry on the first request")
        }
    }

    if cfg.supabase_secret_key.is_none() {
        tracing::warn!(
            "SUPABASE_SECRET_KEY not set: Delete account is refused for anyone with Storage files"
        );
    }
    let db = gymbro_db::connect_lazy(&cfg.database_url, cfg.db_max_connections)?;
    let app = router(
        // Phase 0: no outside service clients yet (stream s2 builds them from the environment).
        AppState::new(
            verifier,
            db.clone(),
            gymbro_api::StorageCleaner::new(&cfg.supabase_url, cfg.supabase_secret_key.clone()),
        ),
        &cfg.cors_allowed_origins,
    );

    let addr = SocketAddr::from(([0, 0, 0, 0], cfg.port));
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .with_context(|| format!("binding {addr}"))?;
    tracing::info!(%addr, "listening");
    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await?;
    db.close().await;
    Ok(())
}

/// Stops taking new requests on Ctrl+C or SIGTERM (what Fly sends before stopping a machine).
async fn shutdown_signal() {
    let ctrl_c = async {
        let _ = tokio::signal::ctrl_c().await;
    };
    #[cfg(unix)]
    let term = async {
        if let Ok(mut s) = tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
        {
            s.recv().await;
        }
    };
    #[cfg(not(unix))]
    let term = std::future::pending::<()>();
    tokio::select! {
        _ = ctrl_c => {},
        _ = term => {},
    }
    tracing::info!("shutting down");
}
