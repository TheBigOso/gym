//! The gymbro HTTP api.
//!
//! Routes so far:
//! - `GET /health`: always 200 while the process runs (Fly's health check). Touches nothing.
//! - `GET /v1/me`: the signed-in user, from the verified access token.
//! - `DELETE /v1/account`: deletes the signed-in user's account (GYM-208): every row, the
//!   Storage files and the login, all or nothing. Needs the body `{"confirm": true}`. The owner
//!   account is refused (403 `owner_protected`). Answers 501 until `public.delete_account()` exists.
//!
//! Wave 2 routes:
//! - `POST /v1/webhooks/revenuecat` (s3, routes/billing.rs): no user token, RevenueCat's
//!   Authorization header instead.
//! - `POST /v1/billing/refresh` (s3, routes/billing.rs): signed in.
//! - `POST /v1/coach/messages` (s4, routes/coach.rs): signed in; 60 second timeout (others 20).
//! - `GET /v1/dev/tickets`, `POST /v1/dev/tickets/draft`, `POST /v1/dev/tickets`,
//!   `GET /v1/dev/costs` (s5, routes/developer.rs): developers with two-step sign in.
//!
//! Error bodies are always `{"error": {"code", "message"}}`; codes in `gymbro_common::AppError`.

mod error;
mod extract;
mod routes;
mod storage;

use std::sync::Arc;
use std::time::Duration;

use axum::extract::DefaultBodyLimit;
use axum::http::{header, HeaderValue, Method, StatusCode};
use axum::routing::{delete, get, post};
use axum::Router;
use tower_http::cors::CorsLayer;
use tower_http::request_id::{MakeRequestUuid, PropagateRequestIdLayer, SetRequestIdLayer};
use tower_http::timeout::TimeoutLayer;
use tower_http::trace::TraceLayer;

pub use error::ApiError;
pub use extract::{developer_roles, AuthUser, DeveloperRoles, RequireAal2, TwoFactorDeveloper};
pub use storage::{StorageCleaner, StorageError};

/// What every handler can reach.
///
/// The outside service clients are optional: a server without their settings still starts and
/// serves everything else, and a route that needs a missing one answers 503 `not_configured`
/// (use the accessors below). Build with [`AppState::new`] and set the ones you have:
/// `AppState { coach: Some(..), ..AppState::new(verifier, db, storage) }`.
#[derive(Clone)]
pub struct AppState {
    pub verifier: Arc<gymbro_auth::Verifier>,
    pub db: gymbro_db::Pool,
    /// Deletes a deleted account's Storage files.
    pub storage: StorageCleaner,
    /// The AI coach (POST /v1/coach/messages).
    pub coach: Option<Arc<gymbro_clients::coach::Coach>>,
    /// Claude for developer ticket drafts (POST /v1/dev/tickets/draft).
    pub claude: Option<Arc<gymbro_clients::claude::ClaudeClient>>,
    /// GitHub for developer tickets (POST /v1/dev/tickets).
    pub github: Option<Arc<gymbro_clients::github::GitHubClient>>,
    /// Checks RevenueCat's webhook Authorization header.
    pub revenuecat_auth: Option<Arc<gymbro_clients::revenuecat::WebhookAuth>>,
    /// RevenueCat REST api (POST /v1/billing/refresh).
    pub revenuecat_api: Option<Arc<gymbro_clients::revenuecat::RevenueCatApi>>,
    /// Which RevenueCat entitlement is Pro, and whether sandbox purchases count.
    pub billing: gymbro_worker::billing::BillingSettings,
}

fn configured<T>(client: &Option<Arc<T>>, name: &'static str) -> Result<Arc<T>, ApiError> {
    client
        .clone()
        .ok_or_else(|| gymbro_common::AppError::NotConfigured(name).into())
}

impl AppState {
    /// The state with no outside service clients and default billing settings.
    pub fn new(
        verifier: Arc<gymbro_auth::Verifier>,
        db: gymbro_db::Pool,
        storage: StorageCleaner,
    ) -> Self {
        Self {
            verifier,
            db,
            storage,
            coach: None,
            claude: None,
            github: None,
            revenuecat_auth: None,
            revenuecat_api: None,
            billing: Default::default(),
        }
    }

    pub fn coach(&self) -> Result<Arc<gymbro_clients::coach::Coach>, ApiError> {
        configured(&self.coach, "coach")
    }

    pub fn claude(&self) -> Result<Arc<gymbro_clients::claude::ClaudeClient>, ApiError> {
        configured(&self.claude, "claude")
    }

    pub fn github(&self) -> Result<Arc<gymbro_clients::github::GitHubClient>, ApiError> {
        configured(&self.github, "github")
    }

    pub fn revenuecat_auth(
        &self,
    ) -> Result<Arc<gymbro_clients::revenuecat::WebhookAuth>, ApiError> {
        configured(&self.revenuecat_auth, "revenuecat_webhook_auth")
    }

    pub fn revenuecat_api(
        &self,
    ) -> Result<Arc<gymbro_clients::revenuecat::RevenueCatApi>, ApiError> {
        configured(&self.revenuecat_api, "revenuecat_api")
    }
}

/// How long POST /v1/coach/messages may take (every other route: 20 seconds).
pub const COACH_TIMEOUT: Duration = Duration::from_secs(60);

/// The header the app sends with a per-message UUID so a resend is never applied twice.
pub const CLIENT_ID_HEADER: &str = "x-client-id";

/// Every route with its middleware. `cors_origins` are the browser origins allowed to call
/// (the web build of the app); with none, browsers on other sites are refused by CORS.
pub fn router(state: AppState, cors_origins: &[String]) -> Router {
    let request_id = header::HeaderName::from_static("x-request-id");
    // Every route but the coach gets 20 seconds. The coach waits on Claude, so it gets 60: a long answer
    // still reaches the app in the same request (the reply is saved either way, and a resend with the same
    // client_id gets it).
    let short = Router::new()
        .route("/health", get(routes::health))
        .route("/v1/me", get(routes::me))
        .route("/v1/account", delete(routes::delete_account))
        .route(
            "/v1/webhooks/revenuecat",
            post(routes::billing::revenuecat_webhook),
        )
        .route("/v1/billing/refresh", post(routes::billing::refresh))
        .route(
            "/v1/dev/tickets",
            get(routes::developer::list_tickets).post(routes::developer::create_ticket),
        )
        .route(
            "/v1/dev/tickets/draft",
            post(routes::developer::draft_ticket),
        )
        .route("/v1/dev/costs", get(routes::developer::costs))
        .layer(TimeoutLayer::with_status_code(
            StatusCode::SERVICE_UNAVAILABLE,
            Duration::from_secs(20),
        ));
    let coach = Router::new()
        .route("/v1/coach/messages", post(routes::coach::send_message))
        .layer(TimeoutLayer::with_status_code(
            StatusCode::SERVICE_UNAVAILABLE,
            COACH_TIMEOUT,
        ));
    let mut app = short
        .merge(coach)
        .with_state(state)
        .layer(DefaultBodyLimit::max(64 * 1024))
        .layer(TraceLayer::new_for_http())
        .layer(PropagateRequestIdLayer::new(request_id.clone()))
        .layer(SetRequestIdLayer::new(request_id, MakeRequestUuid));

    let origins: Vec<HeaderValue> = cors_origins
        .iter()
        .filter_map(|o| HeaderValue::from_str(o).ok())
        .collect();
    if !origins.is_empty() {
        app = app.layer(
            CorsLayer::new()
                .allow_origin(origins)
                .allow_methods([
                    Method::GET,
                    Method::POST,
                    Method::PUT,
                    Method::PATCH,
                    Method::DELETE,
                ])
                .allow_headers([
                    header::AUTHORIZATION,
                    header::CONTENT_TYPE,
                    header::HeaderName::from_static(CLIENT_ID_HEADER),
                ])
                .max_age(Duration::from_secs(600)),
        );
    }
    app
}
