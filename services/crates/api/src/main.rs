use std::net::SocketAddr;
use std::sync::Arc;

use anyhow::Context;
use gymbro_api::{router, AppState};
use gymbro_auth::{Verifier, VerifierConfig};
use gymbro_clients::claude::ClaudeClient;
use gymbro_clients::coach::Coach;
use gymbro_clients::github::GitHubClient;
use gymbro_clients::revenuecat::{RevenueCatApi, WebhookAuth};
use gymbro_clients::ClientError;
use gymbro_common::Config;
use gymbro_worker::billing::BillingSettings;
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
    if cfg.api_public_url.is_none() {
        tracing::info!("API_PUBLIC_URL not set (optional)");
    }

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
    let base = AppState::new(
        verifier,
        db.clone(),
        gymbro_api::StorageCleaner::new(&cfg.supabase_url, cfg.supabase_secret_key.clone()),
    );
    let app = router(with_outside_clients(base), &cfg.cors_allowed_origins);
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

/// Adds the outside service clients whose settings are in the environment. Each one is
/// optional: a missing setting is logged once here and the routes that need that client answer
/// 503 `not_configured`, while every other route (and /health) keeps working.
///
/// - Claude (coach and ticket drafts): `ANTHROPIC_API_KEY`, optional `ANTHROPIC_BASE_URL`,
///   `COACH_MODEL`, `COACH_PRICE_IN_CENTS_PER_MTOK`, `COACH_PRICE_OUT_CENTS_PER_MTOK`.
/// - GitHub (developer tickets): `GITHUB_TOKEN`, `GITHUB_REPO`, optional `GITHUB_BRANCH`,
///   `GITHUB_TICKETS_PATH`, `GITHUB_API_URL`.
/// - RevenueCat webhook: `REVENUECAT_WEBHOOK_AUTH` (32 characters or more).
/// - RevenueCat REST: `REVENUECAT_SECRET_KEY`, optional `REVENUECAT_API_URL`.
/// - Billing settings (always set): `REVENUECAT_ENTITLEMENT`, `REVENUECAT_ALLOW_SANDBOX`.
fn with_outside_clients(base: AppState) -> AppState {
    let claude = optional("claude (coach, ticket drafts)", ClaudeClient::from_env());
    let coach = claude
        .as_ref()
        .map(|c| Arc::new(Coach::new(ClaudeClient::clone(c))));
    AppState {
        coach,
        claude,
        github: optional("github (developer tickets)", GitHubClient::from_env()),
        revenuecat_auth: optional("revenuecat webhook", WebhookAuth::from_env()),
        revenuecat_api: optional(
            "revenuecat api (billing refresh)",
            RevenueCatApi::from_env(),
        ),
        billing: BillingSettings::from_env(),
        ..base
    }
}

/// `Some` when the client was built. Otherwise logs why (never a value: the client errors name
/// only the variable) and returns `None`.
fn optional<T>(what: &'static str, built: Result<T, ClientError>) -> Option<Arc<T>> {
    match built {
        Ok(client) => {
            tracing::info!(client = what, "configured");
            Some(Arc::new(client))
        }
        Err(ClientError::MissingEnv(name)) => {
            tracing::warn!(
                client = what,
                missing = name,
                "not configured: its routes answer 503 not_configured"
            );
            None
        }
        Err(e) => {
            tracing::error!(
                client = what,
                error = %e,
                "setting not valid: its routes answer 503 not_configured"
            );
            None
        }
    }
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_missing_or_bad_setting_leaves_the_client_out() {
        assert!(optional::<u8>("x", Err(ClientError::MissingEnv("X_KEY"))).is_none());
        assert!(optional::<u8>(
            "x",
            Err(ClientError::BadEnv {
                name: "X_KEY",
                reason: "too short".into()
            })
        )
        .is_none());
        assert_eq!(optional("x", Ok(7u8)).as_deref(), Some(&7));
    }
}
