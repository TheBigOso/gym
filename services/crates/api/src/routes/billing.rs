//! Billing routes (stream s3, GYM-42.3, GYM-117). The app never trusts its own receipt: a plan
//! changes only through these two routes, and both write through the same worker functions.
//!
//! - `POST /v1/webhooks/revenuecat`: no user token. RevenueCat's Authorization header is checked
//!   with `state.revenuecat_auth()` (401 when wrong or empty, 503 `not_configured` when this server
//!   has no webhook value). The event is applied with
//!   `gymbro_worker::billing::apply_revenuecat_event_in` in one transaction as `service_role`, and
//!   the answer is `{"ok": true, "outcome": "applied" | "duplicate" | "ignored"}`. A body that is
//!   not a RevenueCat event is 400; a database failure is 500 so RevenueCat sends it again. The
//!   body limit is the router's 64 KB.
//! - `POST /v1/billing/refresh`: signed in. Reads the subscriber from `state.revenuecat_api()`
//!   (app_user_id = the Supabase user id), applies it as `service_role`, and answers the
//!   Entitlement `{plan, billing_period, store, will_renew, renews_at, ends_at, payment_problem}`.
//!   One call per user per 10 seconds (429 `rate_limited`); RevenueCat down is 503 `unavailable`.

use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant};

use axum::body::Bytes;
use axum::extract::State;
use axum::http::{header, HeaderMap};
use axum::Json;
use gymbro_clients::revenuecat::Event;
use gymbro_common::AppError;
use gymbro_worker::billing::{apply_revenuecat_event_in, apply_subscriber_in, Outcome};
use serde_json::{json, Value};

use crate::{ApiError, AppState, AuthUser};

/// How often one user may refresh.
pub const REFRESH_EVERY: Duration = Duration::from_secs(10);

fn db_error(what: &'static str) -> impl FnOnce(sqlx::Error) -> ApiError {
    move |e| AppError::Internal(format!("{what}: {e}")).into()
}

/// Starts a transaction as `service_role` (the service's own rights; RevenueCat events and
/// subscriber reads are not done on a user's behalf). `set local role` ends with the transaction.
async fn begin_as_service(
    state: &AppState,
) -> Result<sqlx::Transaction<'static, sqlx::Postgres>, ApiError> {
    let mut tx = state.db.begin().await.map_err(db_error("begin"))?;
    sqlx::query("set local role service_role")
        .execute(&mut *tx)
        .await
        .map_err(db_error("set role service_role"))?;
    Ok(tx)
}

pub async fn revenuecat_webhook(
    State(state): State<AppState>,
    headers: HeaderMap,
    body: Bytes,
) -> Result<Json<Value>, ApiError> {
    let auth = state.revenuecat_auth()?;
    let given = headers
        .get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok());
    if !auth.verify(given) {
        return Err(AppError::Unauthorized("RevenueCat webhook authorization".into()).into());
    }
    let event = Event::parse(&body)
        .map_err(|e| AppError::BadRequest(format!("not a RevenueCat event: {e}")))?;

    let mut tx = begin_as_service(&state).await?;
    let outcome = apply_revenuecat_event_in(&mut tx, &event, &state.billing)
        .await
        .map_err(db_error("apply RevenueCat event"))?;
    tx.commit().await.map_err(db_error("commit"))?;

    let word = match outcome {
        Outcome::Applied => "applied",
        Outcome::Duplicate => "duplicate",
        Outcome::Recorded | Outcome::NoProfile => "ignored",
    };
    tracing::info!(event_id = %event.id, kind = event.kind.as_str(), ?outcome, "RevenueCat event");
    Ok(Json(json!({"ok": true, "outcome": word})))
}

static LAST_REFRESH: OnceLock<Mutex<HashMap<u128, Instant>>> = OnceLock::new();

/// True when `user` (the user id as a number) may refresh now (and records the call). Old entries are dropped once the map
/// grows, so it stays small. One api machine runs, so an in-process map is enough.
fn may_refresh(user: u128, now: Instant) -> bool {
    let mut last = LAST_REFRESH
        .get_or_init(Default::default)
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner());
    if last.len() > 10_000 {
        last.retain(|_, at| now.duration_since(*at) < REFRESH_EVERY);
    }
    match last.get(&user) {
        Some(at) if now.duration_since(*at) < REFRESH_EVERY => false,
        _ => {
            last.insert(user, now);
            true
        }
    }
}

fn rate_limited() -> AppError {
    AppError::Refused {
        status: 429,
        code: "rate_limited",
        message: "Please wait a few seconds and try again.",
        detail: "billing refresh more than once in 10 seconds".into(),
    }
}

pub async fn refresh(
    State(state): State<AppState>,
    AuthUser(user): AuthUser,
) -> Result<Json<Value>, ApiError> {
    let api = state.revenuecat_api()?;
    if !may_refresh(user.user_id.as_u128(), Instant::now()) {
        return Err(rate_limited().into());
    }
    let subscriber = api
        .subscriber(&user.user_id.to_string())
        .await
        .map_err(|e| AppError::Unavailable(format!("RevenueCat subscriber: {e}")))?;

    let mut tx = begin_as_service(&state).await?;
    let entitlement = apply_subscriber_in(&mut tx, user.user_id, &subscriber, &state.billing)
        .await
        .map_err(db_error("apply RevenueCat subscriber"))?;
    tx.commit().await.map_err(db_error("commit"))?;
    tracing::info!(user_id = %user.user_id, plan = %entitlement["plan"], "billing refresh");
    Ok(Json(entitlement))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_refresh_per_user_per_ten_seconds() {
        let me = 0x1111_u128;
        let other = 0x2222_u128;
        let t = Instant::now();
        assert!(may_refresh(me, t));
        assert!(!may_refresh(me, t + Duration::from_secs(9)));
        assert!(may_refresh(other, t + Duration::from_secs(1)));
        assert!(may_refresh(me, t + Duration::from_secs(10)));
    }
}
