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
}

impl AppError {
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
}
