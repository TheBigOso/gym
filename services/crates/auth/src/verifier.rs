//! The token check itself, with a small cache of the project's public keys.

use std::collections::HashMap;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use jsonwebtoken::errors::ErrorKind;
use jsonwebtoken::{decode, decode_header, Algorithm, Validation};
use tokio::sync::{Mutex, RwLock};
use uuid::Uuid;

use crate::jwks::{parse_key_set, PublicKey};

/// Logged (and carried in [`AuthError::KeysUnavailable`]) when the project's JWKS has no
/// ES256 or RS256 public key, which is what a project still signing with the old shared HS256
/// secret publishes.
pub const NO_USABLE_KEYS: &str = "the JWKS has no ES256 or RS256 public key (only symmetric or \
     unsupported keys): turn on asymmetric JWT signing keys in the Supabase dashboard \
     (Project Settings, JWT Keys); until then every signed-in request answers 503";

/// What the verifier needs to know about the project.
#[derive(Clone, Debug)]
pub struct VerifierConfig {
    /// `https://<ref>.supabase.co/auth/v1/.well-known/jwks.json`
    pub jwks_url: String,
    /// `https://<ref>.supabase.co/auth/v1`
    pub issuer: String,
    /// `authenticated`
    pub audience: String,
    /// How long fetched keys are trusted (the caller caps this at 10 minutes).
    pub cache_ttl: Duration,
    /// Allowed clock difference for `exp`, `nbf` and `iat`.
    pub leeway: Duration,
    /// A token naming a key we do not have makes us fetch again, but no more often than this,
    /// so made up key ids cannot flood Supabase with requests.
    pub min_refetch_interval: Duration,
    /// Give up on a key fetch after this long.
    pub fetch_timeout: Duration,
}

impl VerifierConfig {
    /// Settings with the service defaults: 10 minute cache, 30 second leeway, refetch on an
    /// unknown key at most every 30 seconds, 5 second fetch timeout.
    pub fn new(
        jwks_url: impl Into<String>,
        issuer: impl Into<String>,
        audience: impl Into<String>,
    ) -> Self {
        Self {
            jwks_url: jwks_url.into(),
            issuer: issuer.into(),
            audience: audience.into(),
            cache_ttl: Duration::from_secs(600),
            leeway: Duration::from_secs(30),
            min_refetch_interval: Duration::from_secs(30),
            fetch_timeout: Duration::from_secs(5),
        }
    }
}

/// Why a token was refused. Shown only in logs; the caller gets a plain 401 (or 503 for
/// `KeysUnavailable`).
#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub enum AuthError {
    #[error("no bearer token")]
    MissingToken,
    #[error("token is not a well formed JWT")]
    Malformed,
    #[error("token algorithm is not ES256 or RS256")]
    UnsupportedAlgorithm,
    #[error("token names no key, or a key the project does not publish")]
    UnknownKey,
    #[error("token algorithm does not match its key")]
    AlgorithmMismatch,
    #[error("signature does not match")]
    BadSignature,
    #[error("token has expired")]
    Expired,
    #[error("token is not valid yet")]
    NotYetValid,
    #[error("token issuer is wrong")]
    WrongIssuer,
    #[error("token audience is wrong")]
    WrongAudience,
    #[error("token role is not authenticated")]
    WrongRole,
    #[error("token subject is not a user id")]
    BadSubject,
    #[error("public keys could not be fetched: {0}")]
    KeysUnavailable(String),
}

/// A signed-in user, taken from a token that passed every check.
#[derive(Clone, Debug)]
pub struct VerifiedUser {
    pub user_id: Uuid,
    pub email: Option<String>,
    pub role: String,
    pub session_id: Option<String>,
    /// Authenticator assurance level: `aal1` (password, link, OAuth) or `aal2` (two-factor).
    pub aal: Option<String>,
    pub is_anonymous: bool,
    /// Expiry, seconds since 1970.
    pub expires_at: i64,
    /// Every claim exactly as signed, for `request.jwt.claims` in the database.
    pub claims: serde_json::Value,
}

struct CachedKeys {
    keys: HashMap<String, PublicKey>,
    fetched_at: Instant,
}

/// Checks Supabase access tokens. Make one at start and share it (it is cheap to share behind
/// an `Arc`).
pub struct Verifier {
    cfg: VerifierConfig,
    http: reqwest::Client,
    cache: RwLock<Option<CachedKeys>>,
    /// Held while fetching, so many requests at once cause one fetch; holds the time of the
    /// last fetch attempt.
    fetch_gate: Mutex<Option<Instant>>,
}

impl Verifier {
    pub fn new(cfg: VerifierConfig) -> Result<Self, AuthError> {
        let http = reqwest::Client::builder()
            .timeout(cfg.fetch_timeout)
            .build()
            .map_err(|e| AuthError::KeysUnavailable(format!("http client: {e}")))?;
        Ok(Self {
            cfg,
            http,
            cache: RwLock::new(None),
            fetch_gate: Mutex::new(None),
        })
    }

    pub fn config(&self) -> &VerifierConfig {
        &self.cfg
    }

    /// Fetches the keys now. Called at start so the first request is fast, and so a wrong
    /// address shows up in the logs at once.
    pub async fn prefetch(&self) -> Result<usize, AuthError> {
        let mut gate = self.fetch_gate.lock().await;
        let n = self.fetch_into_cache(&mut gate).await?;
        Ok(n)
    }

    /// Checks a token and returns the user, or the reason it was refused.
    pub async fn verify(&self, token: &str) -> Result<VerifiedUser, AuthError> {
        let header = decode_header(token).map_err(|_| AuthError::Malformed)?;
        if !matches!(header.alg, Algorithm::ES256 | Algorithm::RS256) {
            return Err(AuthError::UnsupportedAlgorithm);
        }
        let kid = header
            .kid
            .as_deref()
            .filter(|k| !k.is_empty())
            .ok_or(AuthError::UnknownKey)?;
        let key = self.key_for(kid).await?;
        if key.alg != header.alg {
            return Err(AuthError::AlgorithmMismatch);
        }

        let mut validation = Validation::new(key.alg);
        validation.leeway = self.cfg.leeway.as_secs();
        validation.validate_exp = true;
        validation.validate_nbf = true;
        validation.validate_aud = true;
        validation.set_issuer(&[&self.cfg.issuer]);
        validation.set_audience(&[&self.cfg.audience]);
        validation.set_required_spec_claims(&["exp", "iss", "aud", "sub"]);

        let data =
            decode::<serde_json::Value>(token, &key.key, &validation).map_err(|e| {
                match e.kind() {
                    ErrorKind::InvalidSignature => AuthError::BadSignature,
                    ErrorKind::ExpiredSignature => AuthError::Expired,
                    ErrorKind::ImmatureSignature => AuthError::NotYetValid,
                    ErrorKind::InvalidIssuer => AuthError::WrongIssuer,
                    ErrorKind::InvalidAudience => AuthError::WrongAudience,
                    ErrorKind::MissingRequiredClaim(c) if c == "iss" => AuthError::WrongIssuer,
                    ErrorKind::MissingRequiredClaim(c) if c == "aud" => AuthError::WrongAudience,
                    ErrorKind::MissingRequiredClaim(c) if c == "sub" => AuthError::BadSubject,
                    ErrorKind::InvalidAlgorithm => AuthError::AlgorithmMismatch,
                    _ => AuthError::Malformed,
                }
            })?;
        let claims = data.claims;

        // Issued in the future (beyond the allowance) means a wrong clock or a made up token.
        let now = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_secs() as i64)
            .unwrap_or(0);
        if let Some(iat) = claims.get("iat").and_then(|v| v.as_i64()) {
            if iat > now + self.cfg.leeway.as_secs() as i64 {
                return Err(AuthError::NotYetValid);
            }
        }

        let role = claims
            .get("role")
            .and_then(|v| v.as_str())
            .unwrap_or_default()
            .to_owned();
        if role != "authenticated" {
            return Err(AuthError::WrongRole);
        }
        let user_id = claims
            .get("sub")
            .and_then(|v| v.as_str())
            .and_then(|s| Uuid::parse_str(s).ok())
            .ok_or(AuthError::BadSubject)?;
        let text = |name: &str| {
            claims
                .get(name)
                .and_then(|v| v.as_str())
                .filter(|s| !s.is_empty())
                .map(str::to_owned)
        };

        Ok(VerifiedUser {
            user_id,
            email: text("email"),
            role,
            session_id: text("session_id"),
            aal: text("aal"),
            is_anonymous: claims
                .get("is_anonymous")
                .and_then(|v| v.as_bool())
                .unwrap_or(false),
            expires_at: claims
                .get("exp")
                .and_then(|v| v.as_i64())
                .unwrap_or_default(),
            claims,
        })
    }

    /// Finds the key for `kid`, fetching the key set when the cache is empty, older than the
    /// cache time, or (at most every `min_refetch_interval`) missing this key after a rotation.
    async fn key_for(&self, kid: &str) -> Result<PublicKey, AuthError> {
        if let Some(found) = self.cached(kid).await {
            return found;
        }
        let mut gate = self.fetch_gate.lock().await;
        // Another request may have fetched while we waited.
        if let Some(found) = self.cached(kid).await {
            return found;
        }
        let cache_fresh = self
            .cache
            .read()
            .await
            .as_ref()
            .is_some_and(|c| c.fetched_at.elapsed() < self.cfg.cache_ttl);
        let fetched_recently = gate.is_some_and(|t| t.elapsed() < self.cfg.min_refetch_interval);
        if cache_fresh && fetched_recently {
            // A fresh but empty key set means the project publishes no usable key at all
            // (for example only the old shared secret): say so instead of blaming the token.
            let empty = self
                .cache
                .read()
                .await
                .as_ref()
                .is_some_and(|c| c.keys.is_empty());
            return Err(if empty {
                AuthError::KeysUnavailable(NO_USABLE_KEYS.into())
            } else {
                AuthError::UnknownKey
            });
        }
        self.fetch_into_cache(&mut gate).await?;
        self.cached(kid).await.unwrap_or(Err(AuthError::UnknownKey))
    }

    /// `Some(Ok)` when a fresh cache has the key, `None` when we should try fetching.
    async fn cached(&self, kid: &str) -> Option<Result<PublicKey, AuthError>> {
        let cache = self.cache.read().await;
        let c = cache.as_ref()?;
        if c.fetched_at.elapsed() >= self.cfg.cache_ttl {
            return None;
        }
        c.keys.get(kid).cloned().map(Ok)
    }

    async fn fetch_into_cache(&self, gate: &mut Option<Instant>) -> Result<usize, AuthError> {
        *gate = Some(Instant::now());
        let result = async {
            let resp = self
                .http
                .get(&self.cfg.jwks_url)
                .send()
                .await?
                .error_for_status()?;
            resp.json::<serde_json::Value>().await
        }
        .await;
        let doc = match result {
            Ok(doc) => doc,
            Err(e) => {
                tracing::warn!(error = %e, "could not fetch the JWKS");
                // A stale cache is dropped once past its time: keys are never trusted longer
                // than the cache time.
                let mut cache = self.cache.write().await;
                if cache
                    .as_ref()
                    .is_some_and(|c| c.fetched_at.elapsed() >= self.cfg.cache_ttl)
                {
                    *cache = None;
                }
                return Err(AuthError::KeysUnavailable(e.to_string()));
            }
        };
        let keys = parse_key_set(&doc);
        let n = keys.len();
        // An empty set is cached too, so a project without usable keys is asked again at most
        // every `min_refetch_interval` and not on every request.
        *self.cache.write().await = Some(CachedKeys {
            keys,
            fetched_at: Instant::now(),
        });
        if n == 0 {
            tracing::error!(jwks_url = %self.cfg.jwks_url, "{NO_USABLE_KEYS}");
            return Err(AuthError::KeysUnavailable(NO_USABLE_KEYS.into()));
        }
        tracing::debug!(keys = n, "JWKS fetched");
        Ok(n)
    }
}
