//! `AuthUser`: put it in a handler's arguments and the handler only runs for a request with a
//! valid Supabase access token.

use axum::extract::FromRequestParts;
use axum::http::header::AUTHORIZATION;
use axum::http::request::Parts;
use gymbro_auth::{bearer_token, AuthError, VerifiedUser};

use crate::{ApiError, AppState};

/// The signed-in user making the request.
#[derive(Clone, Debug)]
pub struct AuthUser(pub VerifiedUser);

impl FromRequestParts<AppState> for AuthUser {
    type Rejection = ApiError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let token = parts
            .headers
            .get(AUTHORIZATION)
            .and_then(|v| v.to_str().ok())
            .and_then(bearer_token)
            .ok_or(AuthError::MissingToken)?;
        let user = state.verifier.verify(token).await?;
        Ok(AuthUser(user))
    }
}
