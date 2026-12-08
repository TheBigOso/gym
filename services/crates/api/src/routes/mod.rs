use axum::extract::State;
use axum::Json;
use gymbro_common::AppError;
use serde::Deserialize;
use serde_json::{json, Value};

use crate::{ApiError, AppState, AuthUser};

pub mod billing;
pub mod coach;
pub mod developer;

/// What a Phase 0 stub answers until its stream fills it: 501 `not_implemented`.
pub(crate) fn not_ready(route: &str) -> ApiError {
    AppError::NotImplemented(format!("{route} is a Phase 0 stub")).into()
}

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
/// All or nothing, in one transaction:
/// 1. `public.delete_account()` runs as the user (row level security on), so it can only ever
///    remove the caller's own rows. It refuses the owner account (403).
/// 2. The login (`auth.users`) is deleted, which ends every session on every device.
/// 3. The Storage files the function reported are deleted through the Storage API.
/// 4. Commit. If any step fails, nothing is committed and the caller gets an error to retry.
///
/// Store subscriptions are not cancelled here: the app tells the person to cancel in the App
/// Store or Google Play.
pub async fn delete_account(
    State(state): State<AppState>,
    AuthUser(user): AuthUser,
    body: Option<Json<DeleteAccountBody>>,
) -> Result<Json<Value>, ApiError> {
    if !body.is_some_and(|Json(b)| b.confirm) {
        return Err(AppError::BadRequest("delete account needs {\"confirm\": true}".into()).into());
    }
    let mut tx = gymbro_db::begin_as_user(&state.db, &user.claims).await?;
    let report = gymbro_db::delete_account(&mut tx).await?;
    let logins = gymbro_db::delete_login(&mut tx, user.user_id).await?;
    let files = state.storage.delete_files(&report.storage_files).await?;
    tx.commit().await.map_err(gymbro_db::DbError::from)?;
    tracing::info!(user_id = %user.user_id, logins, files, rows = %report.raw.get("deleted").cloned().unwrap_or_default(), "account deleted");
    Ok(Json(json!({"deleted": true})))
}
