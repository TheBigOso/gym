//! Turns [`AppError`] into an HTTP answer: `{"error": {"code": "...", "message": "..."}}`.
//! The internal detail is logged and never sent.

use axum::http::{header, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::Json;
use gymbro_auth::AuthError;
use gymbro_common::AppError;
use gymbro_db::DbError;
use serde_json::json;

#[derive(Debug)]
pub struct ApiError(pub AppError);

impl From<AppError> for ApiError {
    fn from(e: AppError) -> Self {
        Self(e)
    }
}

impl From<AuthError> for ApiError {
    fn from(e: AuthError) -> Self {
        Self(match e {
            AuthError::KeysUnavailable(d) => AppError::Unavailable(format!("auth keys: {d}")),
            other => AppError::Unauthorized(other.to_string()),
        })
    }
}

impl From<DbError> for ApiError {
    fn from(e: DbError) -> Self {
        Self(match e {
            DbError::MissingFunction(f) => {
                AppError::NotImplemented(format!("database function {f} is missing"))
            }
            DbError::NotAllowed => AppError::Forbidden("refused by the database".into()),
            DbError::OwnerProtected => {
                AppError::owner_protected().with_detail("delete_account refused the owner")
            }
            DbError::NoSubject => AppError::Unauthorized("claims without a user".into()),
            e if e.is_unavailable() => AppError::Unavailable(e.to_string()),
            e => AppError::Internal(e.to_string()),
        })
    }
}

impl From<crate::StorageError> for ApiError {
    fn from(e: crate::StorageError) -> Self {
        Self(AppError::Unavailable(e.to_string()))
    }
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let e = self.0;
        let status = StatusCode::from_u16(e.status()).unwrap_or(StatusCode::INTERNAL_SERVER_ERROR);
        if status.is_server_error() {
            tracing::error!(error = %e, "request failed");
        } else {
            tracing::info!(error = %e, "request refused");
        }
        let body = Json(json!({"error": {"code": e.code(), "message": e.public_message()}}));
        let mut resp = (status, body).into_response();
        if status == StatusCode::UNAUTHORIZED {
            resp.headers_mut().insert(
                header::WWW_AUTHENTICATE,
                HeaderValue::from_static(r#"Bearer error="invalid_token""#),
            );
        }
        resp
    }
}
