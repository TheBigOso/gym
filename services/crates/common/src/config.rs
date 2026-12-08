//! Settings, read once at start from environment variables. No secret has a default, and no
//! secret is ever printed: `Debug` hides the database address and the secret key.

use std::fmt;
use std::time::Duration;

/// Settings for the api service.
#[derive(Clone)]
pub struct Config {
    /// Port the HTTP server listens on (Fly sends traffic to 8080).
    pub port: u16,
    /// The Supabase project address, for example `https://<ref>.supabase.co`.
    pub supabase_url: String,
    /// Where the project's public signing keys are published.
    pub jwks_url: String,
    /// The `iss` every access token must carry.
    pub jwt_issuer: String,
    /// The `aud` every access token must carry (`authenticated` for signed-in users).
    pub jwt_audience: String,
    /// How long fetched public keys are trusted before fetching again (never above 10 minutes).
    pub jwks_cache_ttl: Duration,
    /// Allowed clock difference between Supabase and this service when checking times.
    pub jwt_leeway: Duration,
    /// Postgres connection address (the `gymbro_service` role). Secret.
    pub database_url: String,
    /// The project's secret (service) key, used only to delete a deleted account's files from
    /// Storage. Optional: without it, Delete account refuses (503) for anyone who has files, so
    /// files are never left behind. Secret, never in the app.
    pub supabase_secret_key: Option<String>,
    /// Most database connections the pool may hold.
    pub db_max_connections: u32,
    /// Web addresses allowed to call the api from a browser (the web build of the app),
    /// comma separated. Empty means no browser origin is allowed.
    pub cors_allowed_origins: Vec<String>,
    /// This api's own public address (for example `https://gymbro-api.fly.dev`), without a
    /// trailing slash. Optional; used in logs and for links the api hands out. Not a secret.
    pub api_public_url: Option<String>,
}

/// The longest the public keys may be cached (server plan, part 3).
pub const MAX_JWKS_CACHE_TTL: Duration = Duration::from_secs(600);
/// The largest clock difference accepted, however the setting is written.
pub const MAX_JWT_LEEWAY: Duration = Duration::from_secs(60);

#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub enum ConfigError {
    #[error("environment variable {0} is required")]
    Missing(&'static str),
    #[error("environment variable {name} is not valid: {reason}")]
    Invalid { name: &'static str, reason: String },
}

impl Config {
    /// Reads the settings from the process environment.
    pub fn from_env() -> Result<Self, ConfigError> {
        Self::from_lookup(|name| std::env::var(name).ok())
    }

    /// Reads the settings through `get`, so tests can supply their own values.
    pub fn from_lookup<F>(get: F) -> Result<Self, ConfigError>
    where
        F: Fn(&str) -> Option<String>,
    {
        let value = |name: &'static str| {
            get(name)
                .map(|v| v.trim().to_owned())
                .filter(|v| !v.is_empty())
        };
        let required = |name: &'static str| value(name).ok_or(ConfigError::Missing(name));
        let number = |name: &'static str, default: u64| -> Result<u64, ConfigError> {
            match value(name) {
                None => Ok(default),
                Some(v) => v.parse::<u64>().map_err(|e| ConfigError::Invalid {
                    name,
                    reason: e.to_string(),
                }),
            }
        };

        let supabase_url = required("SUPABASE_URL")?.trim_end_matches('/').to_owned();
        if !supabase_url.starts_with("https://")
            && !supabase_url.starts_with("http://localhost")
            && !supabase_url.starts_with("http://127.0.0.1")
        {
            return Err(ConfigError::Invalid {
                name: "SUPABASE_URL",
                reason: "must start with https:// (http only for localhost)".into(),
            });
        }
        let jwks_url = value("SUPABASE_JWKS_URL")
            .unwrap_or_else(|| format!("{supabase_url}/auth/v1/.well-known/jwks.json"));
        let jwt_issuer =
            value("SUPABASE_JWT_ISSUER").unwrap_or_else(|| format!("{supabase_url}/auth/v1"));
        let jwt_audience =
            value("SUPABASE_JWT_AUDIENCE").unwrap_or_else(|| "authenticated".to_owned());

        let port = u16::try_from(number("PORT", 8080)?).map_err(|e| ConfigError::Invalid {
            name: "PORT",
            reason: e.to_string(),
        })?;
        let jwks_cache_ttl =
            Duration::from_secs(number("JWKS_CACHE_SECONDS", 600)?).min(MAX_JWKS_CACHE_TTL);
        let jwt_leeway = Duration::from_secs(number("JWT_LEEWAY_SECONDS", 30)?).min(MAX_JWT_LEEWAY);
        let db_max_connections =
            u32::try_from(number("DB_MAX_CONNECTIONS", 5)?).map_err(|e| ConfigError::Invalid {
                name: "DB_MAX_CONNECTIONS",
                reason: e.to_string(),
            })?;
        if db_max_connections == 0 {
            return Err(ConfigError::Invalid {
                name: "DB_MAX_CONNECTIONS",
                reason: "must be at least 1".into(),
            });
        }

        let api_public_url = match value("API_PUBLIC_URL") {
            None => None,
            Some(v) => {
                let v = v.trim_end_matches('/').to_owned();
                if !v.starts_with("https://")
                    && !v.starts_with("http://localhost")
                    && !v.starts_with("http://127.0.0.1")
                {
                    return Err(ConfigError::Invalid {
                        name: "API_PUBLIC_URL",
                        reason: "must start with https:// (http only for localhost)".into(),
                    });
                }
                Some(v)
            }
        };

        Ok(Self {
            api_public_url,
            port,
            supabase_url,
            jwks_url,
            jwt_issuer,
            jwt_audience,
            jwks_cache_ttl,
            jwt_leeway,
            database_url: required("DATABASE_URL")?,
            supabase_secret_key: value("SUPABASE_SECRET_KEY"),
            db_max_connections,
            cors_allowed_origins: value("CORS_ALLOWED_ORIGINS")
                .map(|v| {
                    v.split(',')
                        .map(|o| o.trim().trim_end_matches('/').to_owned())
                        .filter(|o| !o.is_empty())
                        .collect()
                })
                .unwrap_or_default(),
        })
    }
}

impl fmt::Debug for Config {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("Config")
            .field("port", &self.port)
            .field("supabase_url", &self.supabase_url)
            .field("jwks_url", &self.jwks_url)
            .field("jwt_issuer", &self.jwt_issuer)
            .field("jwt_audience", &self.jwt_audience)
            .field("jwks_cache_ttl", &self.jwks_cache_ttl)
            .field("jwt_leeway", &self.jwt_leeway)
            .field("database_url", &"<hidden>")
            .field(
                "supabase_secret_key",
                &self.supabase_secret_key.as_ref().map(|_| "<hidden>"),
            )
            .field("db_max_connections", &self.db_max_connections)
            .field("cors_allowed_origins", &self.cors_allowed_origins)
            .field("api_public_url", &self.api_public_url)
            .finish()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;

    fn lookup(pairs: &[(&str, &str)]) -> impl Fn(&str) -> Option<String> {
        let map: HashMap<String, String> = pairs
            .iter()
            .map(|(k, v)| (k.to_string(), v.to_string()))
            .collect();
        move |k| map.get(k).cloned()
    }

    #[test]
    fn defaults_follow_the_project_address() {
        let c = Config::from_lookup(lookup(&[
            ("SUPABASE_URL", "https://abc.supabase.co/"),
            ("DATABASE_URL", "postgres://u:p@h/db"),
        ]))
        .unwrap();
        assert_eq!(
            c.jwks_url,
            "https://abc.supabase.co/auth/v1/.well-known/jwks.json"
        );
        assert_eq!(c.jwt_issuer, "https://abc.supabase.co/auth/v1");
        assert_eq!(c.jwt_audience, "authenticated");
        assert_eq!(c.port, 8080);
        assert_eq!(c.jwks_cache_ttl, Duration::from_secs(600));
        assert_eq!(c.jwt_leeway, Duration::from_secs(30));
        assert!(c.cors_allowed_origins.is_empty());
    }

    #[test]
    fn reads_the_allowed_web_origins() {
        let c = Config::from_lookup(lookup(&[
            ("SUPABASE_URL", "https://abc.supabase.co"),
            ("DATABASE_URL", "postgres://x"),
            (
                "CORS_ALLOWED_ORIGINS",
                "https://app.example.com/, http://localhost:8081,,",
            ),
        ]))
        .unwrap();
        assert_eq!(
            c.cors_allowed_origins,
            vec!["https://app.example.com", "http://localhost:8081"]
        );
    }

    #[test]
    fn reads_the_optional_public_address() {
        let base = [
            ("SUPABASE_URL", "https://abc.supabase.co"),
            ("DATABASE_URL", "postgres://x"),
        ];
        assert_eq!(
            Config::from_lookup(lookup(&base)).unwrap().api_public_url,
            None
        );
        let mut with = base.to_vec();
        with.push(("API_PUBLIC_URL", " https://gymbro-api.fly.dev/ "));
        assert_eq!(
            Config::from_lookup(lookup(&with))
                .unwrap()
                .api_public_url
                .as_deref(),
            Some("https://gymbro-api.fly.dev")
        );
        let mut bad = base.to_vec();
        bad.push(("API_PUBLIC_URL", "http://gymbro-api.fly.dev"));
        assert!(matches!(
            Config::from_lookup(lookup(&bad)).unwrap_err(),
            ConfigError::Invalid {
                name: "API_PUBLIC_URL",
                ..
            }
        ));
    }

    #[test]
    fn caps_cache_time_and_leeway() {
        let c = Config::from_lookup(lookup(&[
            ("SUPABASE_URL", "https://abc.supabase.co"),
            ("DATABASE_URL", "postgres://x"),
            ("JWKS_CACHE_SECONDS", "86400"),
            ("JWT_LEEWAY_SECONDS", "3600"),
        ]))
        .unwrap();
        assert_eq!(c.jwks_cache_ttl, MAX_JWKS_CACHE_TTL);
        assert_eq!(c.jwt_leeway, MAX_JWT_LEEWAY);
    }

    #[test]
    fn missing_and_bad_values_are_refused() {
        assert_eq!(
            Config::from_lookup(lookup(&[])).unwrap_err(),
            ConfigError::Missing("SUPABASE_URL")
        );
        assert_eq!(
            Config::from_lookup(lookup(&[("SUPABASE_URL", "https://a.supabase.co")])).unwrap_err(),
            ConfigError::Missing("DATABASE_URL")
        );
        assert!(Config::from_lookup(lookup(&[
            ("SUPABASE_URL", "http://a.supabase.co"),
            ("DATABASE_URL", "x")
        ]))
        .is_err());
        assert!(Config::from_lookup(lookup(&[
            ("SUPABASE_URL", "https://a.supabase.co"),
            ("DATABASE_URL", "x"),
            ("PORT", "99999")
        ]))
        .is_err());
    }

    #[test]
    fn debug_hides_the_database_address() {
        let c = Config::from_lookup(lookup(&[
            ("SUPABASE_URL", "https://a.supabase.co"),
            ("DATABASE_URL", "postgres://u:secretpw@h/db"),
            ("SUPABASE_SECRET_KEY", "sb_secret_abcdef123456"),
        ]))
        .unwrap();
        assert!(!format!("{c:?}").contains("secretpw"));
        assert!(!format!("{c:?}").contains("sb_secret_abcdef123456"));
        assert_eq!(
            c.supabase_secret_key.as_deref(),
            Some("sb_secret_abcdef123456")
        );
    }
}
