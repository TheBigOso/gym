//! `AuthUser`: put it in a handler's arguments and the handler only runs for a request with a
//! valid Supabase access token.

use axum::extract::FromRequestParts;
use axum::http::header::AUTHORIZATION;
use axum::http::request::Parts;
use gymbro_auth::{bearer_token, AuthError, VerifiedUser};
use gymbro_common::AppError;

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

/// A signed-in developer who finished two-step sign in (aal2). Put it in a developer panel
/// handler's arguments instead of [`AuthUser`].
///
/// Phase 0 stub (stream s2 fills it): refuses aal1 with 403 `needs_two_factor`, then refuses
/// everyone with 403 `not_developer`, because the developer check (`private.is_developer`
/// through a public definer function) is not wired yet. It never lets anyone through.
#[derive(Clone, Debug)]
pub struct TwoFactorDeveloper(pub VerifiedUser);

impl FromRequestParts<AppState> for TwoFactorDeveloper {
    type Rejection = ApiError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let AuthUser(user) = AuthUser::from_request_parts(parts, state).await?;
        if user.aal.as_deref() != Some("aal2") {
            return Err(AppError::needs_two_factor().into());
        }
        Err(AppError::not_developer()
            .with_detail(format!(
                "developer check not wired yet for {}",
                user.user_id
            ))
            .into())
    }
}
