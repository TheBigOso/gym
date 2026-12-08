//! Billing routes (stream s3 fills these). Phase 0: they answer 501 `not_implemented`.
//!
//! - `POST /v1/webhooks/revenuecat`: no user token. RevenueCat's Authorization header is checked
//!   with `state.revenuecat_auth()` (401 when wrong or empty), the event is applied with
//!   `gymbro_worker::billing::apply_revenuecat_event` in one transaction, and the answer is
//!   `{"ok": true, "outcome": "applied" | "duplicate" | "ignored"}`; a database failure is 500.
//! - `POST /v1/billing/refresh`: signed in. Reads the subscriber from `state.revenuecat_api()`
//!   (app_user_id = the Supabase user id), applies it, answers the Entitlement
//!   `{plan, billing_period, store, will_renew, renews_at, ends_at, payment_problem}`.

use axum::extract::State;
use axum::Json;
use serde_json::Value;

use super::not_ready;
use crate::{ApiError, AppState, AuthUser};

pub async fn revenuecat_webhook(State(_state): State<AppState>) -> Result<Json<Value>, ApiError> {
    Err(not_ready("POST /v1/webhooks/revenuecat"))
}

pub async fn refresh(
    State(_state): State<AppState>,
    AuthUser(_user): AuthUser,
) -> Result<Json<Value>, ApiError> {
    Err(not_ready("POST /v1/billing/refresh"))
}
