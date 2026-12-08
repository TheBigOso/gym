//! Reading settings from environment variables. Keys are never logged.

use crate::ClientError;

/// A required variable. Empty counts as not set.
pub fn required(name: &'static str) -> Result<String, ClientError> {
    match std::env::var(name) {
        Ok(value) if !value.trim().is_empty() => Ok(value),
        _ => Err(ClientError::MissingEnv(name)),
    }
}

/// An optional variable with a default. Empty counts as not set.
pub fn or_default(name: &'static str, default: &str) -> String {
    match std::env::var(name) {
        Ok(value) if !value.trim().is_empty() => value,
        _ => default.to_string(),
    }
}

/// An optional number with a default.
pub fn number_or<T: std::str::FromStr>(name: &'static str, default: T) -> Result<T, ClientError> {
    match std::env::var(name) {
        Ok(value) if !value.trim().is_empty() => {
            value.trim().parse().map_err(|_| ClientError::BadEnv {
                name,
                reason: "not a number".into(),
            })
        }
        _ => Ok(default),
    }
}
