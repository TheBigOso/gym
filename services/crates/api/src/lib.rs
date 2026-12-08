//! The gymbro HTTP api.
//!
//! Routes so far:
//! - `GET /health`: always 200 while the process runs (Fly's health check). Touches nothing.
//! - `GET /v1/me`: the signed-in user, from the verified access token.
//! - `DELETE /v1/account`: deletes the signed-in user's account (GYM-208): every row, the
//!   Storage files and the login, all or nothing. Needs the body `{"confirm": true}`. The owner
//!   account is refused (403). Answers 501 until `public.delete_account()` exists.

mod error;
mod extract;
mod routes;
mod storage;

use std::sync::Arc;
use std::time::Duration;

use axum::extract::DefaultBodyLimit;
use axum::http::{header, HeaderValue, Method, StatusCode};
use axum::routing::{delete, get};
use axum::Router;
use tower_http::cors::CorsLayer;
use tower_http::request_id::{MakeRequestUuid, PropagateRequestIdLayer, SetRequestIdLayer};
use tower_http::timeout::TimeoutLayer;
use tower_http::trace::TraceLayer;

pub use error::ApiError;
pub use extract::AuthUser;
pub use storage::{StorageCleaner, StorageError};

/// What every handler can reach.
#[derive(Clone)]
pub struct AppState {
    pub verifier: Arc<gymbro_auth::Verifier>,
    pub db: gymbro_db::Pool,
    /// Deletes a deleted account's Storage files.
    pub storage: StorageCleaner,
}

/// Every route with its middleware. `cors_origins` are the browser origins allowed to call
/// (the web build of the app); with none, browsers on other sites are refused by CORS.
pub fn router(state: AppState, cors_origins: &[String]) -> Router {
    let request_id = header::HeaderName::from_static("x-request-id");
    let mut app = Router::new()
        .route("/health", get(routes::health))
        .route("/v1/me", get(routes::me))
        .route("/v1/account", delete(routes::delete_account))
        .with_state(state)
        .layer(DefaultBodyLimit::max(64 * 1024))
        .layer(TimeoutLayer::with_status_code(
            StatusCode::SERVICE_UNAVAILABLE,
            Duration::from_secs(20),
        ))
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
                .allow_headers([header::AUTHORIZATION, header::CONTENT_TYPE])
                .max_age(Duration::from_secs(600)),
        );
    }
    app
}
