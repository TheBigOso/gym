//! The one error type handlers return. Each kind has a fixed HTTP status and a short public
//! message; the detail stays in the logs and never reaches the caller.

#[derive(Debug, thiserror::Error)]
pub enum AppError {
    /// The request is missing something or is shaped wrong.
    #[error("bad request: {0}")]
    BadRequest(String),
    /// No token, or a token that failed any check. The reason is logged, not returned.
    #[error("unauthorized: {0}")]
    Unauthorized(String),
    /// Signed in, but not allowed to do this.
    #[error("forbidden: {0}")]
    Forbidden(String),
    #[error("not found")]
    NotFound,
    /// The feature exists in the api but a piece it needs has not landed yet.
    #[error("not implemented: {0}")]
    NotImplemented(String),
    /// A service this one depends on (database, Supabase) did not answer.
    #[error("unavailable: {0}")]
    Unavailable(String),
    #[error("internal error: {0}")]
    Internal(String),
    /// An outside service this route needs (Claude, GitHub, RevenueCat) has no settings on this
    /// server, so the route cannot work here. Answers 503 `not_configured`. The name is logged.
    #[error("not configured: {0}")]
    NotConfigured(&'static str),
    /// A refusal the app shows in its own words: the status, one of the contract codes
    /// (`needs_pro`, `daily_limit`, `coach_busy`, `needs_two_factor`, `not_developer`,
    /// `not_owner`, `owner_protected`) and a plain public message. Build these with the helper
    /// functions below so every route uses the same code and words.
    #[error("{code}: {detail}")]
    Refused {
        status: u16,
        code: &'static str,
        message: &'static str,
        detail: String,
    },
}

impl AppError {
    fn refused(status: u16, code: &'static str, message: &'static str) -> Self {
        AppError::Refused {
            status,
            code,
            message,
            detail: String::new(),
        }
    }

    /// 402: the feature is for Pro members.
    pub fn needs_pro() -> Self {
        Self::refused(402, "needs_pro", "This is part of Pro.")
    }

    /// 429: the daily allowance (coach messages) is used up.
    pub fn daily_limit() -> Self {
        Self::refused(
            429,
            "daily_limit",
            "You have used today's messages. More tomorrow.",
        )
    }

    /// 503: the coach could not answer this time; the message was not counted.
    pub fn coach_busy() -> Self {
        Self::refused(
            503,
            "coach_busy",
            "The coach is busy. Try again in a moment.",
        )
    }

    /// 403: signed in without the second sign-in step (aal2).
    pub fn needs_two_factor() -> Self {
        Self::refused(
            403,
            "needs_two_factor",
            "Finish two-step sign in to continue.",
        )
    }

    /// 403: only developers may do this.
    pub fn not_developer() -> Self {
        Self::refused(403, "not_developer", "Only developers can do that.")
    }

    /// 403: only the owner may do this.
    pub fn not_owner() -> Self {
        Self::refused(403, "not_owner", "Only the owner can do that.")
    }

    /// 403: the owner account cannot be deleted.
    pub fn owner_protected() -> Self {
        Self::refused(
            403,
            "owner_protected",
            "The owner account cannot be deleted.",
        )
    }

    /// Adds the detail that is logged (never sent) to a refusal; other kinds are unchanged.
    pub fn with_detail(self, d: impl Into<String>) -> Self {
        match self {
            AppError::Refused {
                status,
                code,
                message,
                ..
            } => AppError::Refused {
                status,
                code,
                message,
                detail: d.into(),
            },
            other => other,
        }
    }

    /// The HTTP status code for this error.
    pub fn status(&self) -> u16 {
        match self {
            AppError::BadRequest(_) => 400,
            AppError::Unauthorized(_) => 401,
            AppError::Forbidden(_) => 403,
            AppError::NotFound => 404,
            AppError::NotImplemented(_) => 501,
            AppError::Unavailable(_) => 503,
            AppError::Internal(_) => 500,
            AppError::NotConfigured(_) => 503,
            AppError::Refused { status, .. } => *status,
        }
    }

    /// A short machine readable code for the app.
    pub fn code(&self) -> &'static str {
        match self {
            AppError::BadRequest(_) => "bad_request",
            AppError::Unauthorized(_) => "unauthorized",
            AppError::Forbidden(_) => "forbidden",
            AppError::NotFound => "not_found",
            AppError::NotImplemented(_) => "not_implemented",
            AppError::Unavailable(_) => "unavailable",
            AppError::Internal(_) => "internal",
            AppError::NotConfigured(_) => "not_configured",
            AppError::Refused { code, .. } => code,
        }
    }

    /// The message the caller sees. It never includes the internal detail.
    pub fn public_message(&self) -> &'static str {
        match self {
            AppError::BadRequest(_) => "The request is not complete.",
            AppError::Unauthorized(_) => "Sign in again to continue.",
            AppError::Forbidden(_) => "You are not allowed to do that.",
            AppError::NotFound => "Not found.",
            AppError::NotImplemented(_) => "This is not ready yet.",
            AppError::Unavailable(_) => "The service is busy. Try again in a moment.",
            AppError::Internal(_) => "Something went wrong on our side.",
            AppError::NotConfigured(_) => "This is not set up on the server yet.",
            AppError::Refused { message, .. } => message,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn public_message_never_carries_detail() {
        let e = AppError::Unauthorized("kid abc not in key set".into());
        assert_eq!(e.status(), 401);
        assert!(!e.public_message().contains("kid"));
        assert_eq!(
            AppError::Internal("db password wrong".into()).public_message(),
            "Something went wrong on our side."
        );
    }

    #[test]
    fn contract_codes_and_statuses() {
        let cases = [
            (AppError::needs_pro(), 402, "needs_pro"),
            (AppError::daily_limit(), 429, "daily_limit"),
            (AppError::coach_busy(), 503, "coach_busy"),
            (AppError::needs_two_factor(), 403, "needs_two_factor"),
            (AppError::not_developer(), 403, "not_developer"),
            (AppError::not_owner(), 403, "not_owner"),
            (AppError::owner_protected(), 403, "owner_protected"),
            (AppError::NotConfigured("claude"), 503, "not_configured"),
            (AppError::BadRequest("x".into()), 400, "bad_request"),
            (AppError::Unauthorized("x".into()), 401, "unauthorized"),
        ];
        for (e, status, code) in cases {
            assert_eq!((e.status(), e.code()), (status, code));
        }
        let e = AppError::not_developer().with_detail("user 123 has no role");
        assert!(!e.public_message().contains("123"));
    }
}
