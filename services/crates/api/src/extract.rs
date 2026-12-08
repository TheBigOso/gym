//! Request guards. Put one in a handler's arguments and the handler only runs when it passes:
//! - [`AuthUser`]: a valid Supabase access token.
//! - [`RequireAal2`]: that, plus two-step sign in (`aal2`).
//! - [`TwoFactorDeveloper`]: that, plus a developer account (`public.dev_whoami()`).

use axum::extract::FromRequestParts;
use axum::http::header::AUTHORIZATION;
use axum::http::request::Parts;
use gymbro_auth::{bearer_token, AuthError, VerifiedUser};
use gymbro_common::AppError;
use gymbro_db::DbError;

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

/// A signed-in user who finished two-step sign in (aal2, a TOTP code after the password or
/// link). Answers 403 `needs_two_factor` for an aal1 token. Use it for owner actions that are
/// not developer panel routes; developer routes use [`TwoFactorDeveloper`].
#[derive(Clone, Debug)]
pub struct RequireAal2(pub VerifiedUser);

/// True when the verified token says the second sign-in step was done. Supabase writes `aal`
/// into every access token: `aal1` (password, email link, OAuth) or `aal2` (two-factor).
/// A token without the claim counts as aal1.
pub fn is_aal2(user: &VerifiedUser) -> bool {
    user.aal.as_deref() == Some("aal2")
}

impl FromRequestParts<AppState> for RequireAal2 {
    type Rejection = ApiError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let AuthUser(user) = AuthUser::from_request_parts(parts, state).await?;
        if !is_aal2(&user) {
            return Err(AppError::needs_two_factor()
                .with_detail(format!("{} has aal {:?}", user.user_id, user.aal))
                .into());
        }
        Ok(RequireAal2(user))
    }
}

/// A signed-in developer who finished two-step sign in (aal2). Put it in a developer panel
/// handler's arguments instead of [`AuthUser`].
///
/// Order of checks (owner and developers must use two-factor, Ryan 2026-12-08):
/// 1. a valid token, else 401;
/// 2. `aal` is `aal2`, else 403 `needs_two_factor` (checked before the database, so an aal1
///    token never learns whether its account is a developer);
/// 3. the account is a developer, else 403 `not_developer`.
///
/// Step 3 asks the database as the user (`begin_as_user`, so row level security applies and the
/// answer is about `auth.uid()` only) through the contract function from stream s5's migration
/// 10300:
///
/// ```sql
/// public.dev_whoami() returns table (is_developer boolean, is_owner boolean)
/// -- security definer, reads private.is_developer(auth.uid()) and private.is_owner(auth.uid()),
/// -- execute granted to authenticated only.
/// ```
///
/// The owner counts as a developer only if `dev_whoami` says `is_developer` (10300 decides).
/// No row, or `is_developer` false or null, is "not a developer". Until 10300 is applied the
/// function is missing and every request answers 501 `not_implemented` (never let through). A
/// database that cannot be reached answers 503. The transaction only reads and is rolled back.
#[derive(Clone, Debug)]
pub struct TwoFactorDeveloper(pub VerifiedUser);

impl FromRequestParts<AppState> for TwoFactorDeveloper {
    type Rejection = ApiError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let RequireAal2(user) = RequireAal2::from_request_parts(parts, state).await?;
        let roles = developer_roles(state, &user).await?;
        if !roles.is_developer {
            return Err(AppError::not_developer()
                .with_detail(format!("{} is not a developer", user.user_id))
                .into());
        }
        tracing::debug!(user = %user.user_id, is_owner = roles.is_owner, "developer request");
        Ok(TwoFactorDeveloper(user))
    }
}

/// What `public.dev_whoami()` says about the signed-in user.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct DeveloperRoles {
    pub is_developer: bool,
    pub is_owner: bool,
}

/// One `public.dev_whoami()` row: (is_developer, is_owner), either may be null.
type WhoamiRow = (Option<bool>, Option<bool>);

/// Asks `public.dev_whoami()` as `user`. Missing function: [`DbError::MissingFunction`].
pub async fn developer_roles(
    state: &AppState,
    user: &VerifiedUser,
) -> Result<DeveloperRoles, ApiError> {
    let mut tx = gymbro_db::begin_as_user(&state.db, &user.claims).await?;
    let row: Result<Option<WhoamiRow>, sqlx::Error> =
        sqlx::query_as("select is_developer, is_owner from public.dev_whoami()")
            .fetch_optional(&mut *tx)
            .await;
    // Dropping the transaction rolls it back; it only read.
    drop(tx);
    let row = row.map_err(|e| match e {
        sqlx::Error::Database(d) if d.code().as_deref() == Some("42883") => {
            DbError::MissingFunction("public.dev_whoami")
        }
        sqlx::Error::Database(d) if d.code().as_deref() == Some("42501") => DbError::NotAllowed,
        other => DbError::Sqlx(other),
    })?;
    Ok(row
        .map(|(dev, owner)| DeveloperRoles {
            is_developer: dev.unwrap_or(false),
            is_owner: owner.unwrap_or(false),
        })
        .unwrap_or_default())
}
