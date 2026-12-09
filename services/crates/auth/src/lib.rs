//! Checks the Supabase access token the app sends as `Authorization: Bearer <token>`.
//!
//! How (server plan, part 3): the project signs tokens with an asymmetric key (ES256, or RS256
//! for older projects). Its public keys are published at `/auth/v1/.well-known/jwks.json`. This
//! crate fetches them, keeps them at most 10 minutes, and for every token checks the signature,
//! the algorithm against the key, the issuer, the audience, the expiry (with a small allowance
//! for clock difference), that the token was not issued in the future, that the role is
//! `authenticated`, and that `sub` is a user id. No shared JWT secret is used, and HS256 tokens
//! (the old shared secret style, including the anon key) are always refused.

mod jwks;
mod verifier;

#[cfg(feature = "test-util")]
pub mod testing;

pub use verifier::{AuthError, VerifiedUser, Verifier, VerifierConfig, NO_USABLE_KEYS};

/// Takes the token out of an `Authorization` header value (`Bearer <token>`, any case of
/// "bearer"). Returns `None` when the header is not a bearer token.
pub fn bearer_token(header_value: &str) -> Option<&str> {
    let (scheme, token) = header_value.trim().split_once(' ')?;
    if !scheme.eq_ignore_ascii_case("bearer") {
        return None;
    }
    let token = token.trim();
    if token.is_empty() || token.contains(' ') {
        return None;
    }
    Some(token)
}

#[cfg(test)]
mod tests {
    use super::bearer_token;

    #[test]
    fn reads_bearer_tokens_only() {
        assert_eq!(bearer_token("Bearer abc.def.ghi"), Some("abc.def.ghi"));
        assert_eq!(bearer_token("bearer  abc"), Some("abc"));
        assert_eq!(bearer_token("Basic dXNlcjpwdw=="), None);
        assert_eq!(bearer_token("Bearer"), None);
        assert_eq!(bearer_token("Bearer "), None);
        assert_eq!(bearer_token("Bearer a b"), None);
    }
}
