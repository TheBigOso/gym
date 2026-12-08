use axum::extract::State;
use axum::Json;
use gymbro_common::AppError;
use serde::Deserialize;
use serde_json::{json, Value};

use crate::{ApiError, AppState, AuthUser};

pub async fn health() -> Json<Value> {
    Json(json!({"status": "ok", "version": env!("CARGO_PKG_VERSION")}))
}

/// The signed-in user as the token describes them. Profile details (name#tag, plan) come later
/// from the accounts tables.
pub async fn me(AuthUser(user): AuthUser) -> Json<Value> {
    Json(json!({
        "id": user.user_id,
        "email": user.email,
        "role": user.role,
        "aal": user.aal,
        "session_id": user.session_id,
        "is_anonymous": user.is_anonymous,
        "expires_at": user.expires_at,
    }))
}

#[derive(Deserialize)]
pub struct DeleteAccountBody {
    #[serde(default)]
    confirm: bool,
}

/// Deletes the signed-in user's account (GYM-208). The app asks twice before calling; the api
/// also needs `{"confirm": true}` so a stray call can never delete an account.
///
/// Runs `public.delete_account()` as the user (row level security on), so it can only ever
/// remove the caller's own account. Store subscriptions are not cancelled here: the app tells
/// the person to cancel in the App Store or Google Play.
pub async fn delete_account(
    State(state): State<AppState>,
    AuthUser(user): AuthUser,
    body: Option<Json<DeleteAccountBody>>,
) -> Result<Json<Value>, ApiError> {
    if !body.is_some_and(|Json(b)| b.confirm) {
        return Err(AppError::BadRequest("delete account needs {\"confirm\": true}".into()).into());
    }
    let mut tx = gymbro_db::begin_as_user(&state.db, &user.claims).await?;
    gymbro_db::delete_account(&mut tx).await?;
    tx.commit().await.map_err(gymbro_db::DbError::from)?;
    tracing::info!(user_id = %user.user_id, "account deleted");
    Ok(Json(json!({"deleted": true})))
}
