//! Resend email client (plan decision 6). Used for the Pro end notices (GYM-200) and, later, the
//! Create account warning email (GYM-103). Key: `RESEND_API_KEY`; sender: `EMAIL_FROM` (the app's
//! domain once the name is chosen).

use serde::{Deserialize, Serialize};

use crate::error::check_status;
use crate::{env, http_client, ClientError};

const SERVICE: &str = "Resend";
pub const DEFAULT_BASE_URL: &str = "https://api.resend.com";

#[derive(Clone)]
pub struct ResendClient {
    http: reqwest::Client,
    base_url: String,
    api_key: String,
    pub from: String,
}

impl std::fmt::Debug for ResendClient {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("ResendClient")
            .field("base_url", &self.base_url)
            .field("from", &self.from)
            .finish_non_exhaustive()
    }
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct Email {
    pub to: Vec<String>,
    pub subject: String,
    pub html: String,
    pub text: String,
}

#[derive(Serialize)]
struct Body<'a> {
    from: &'a str,
    to: &'a [String],
    subject: &'a str,
    html: &'a str,
    text: &'a str,
}

#[derive(Debug, Deserialize)]
struct Sent {
    id: String,
}

impl ResendClient {
    pub fn new(
        base_url: impl Into<String>,
        api_key: impl Into<String>,
        from: impl Into<String>,
    ) -> Self {
        Self {
            http: http_client(),
            base_url: base_url.into().trim_end_matches('/').to_string(),
            api_key: api_key.into(),
            from: from.into(),
        }
    }

    /// `RESEND_API_KEY` and `EMAIL_FROM` required, `RESEND_API_URL` optional.
    pub fn from_env() -> Result<Self, ClientError> {
        Ok(Self::new(
            env::or_default("RESEND_API_URL", DEFAULT_BASE_URL),
            env::required("RESEND_API_KEY")?,
            env::required("EMAIL_FROM")?,
        ))
    }

    /// Sends one email and returns Resend's id. `idempotency_key` makes a retry send nothing new.
    pub async fn send(
        &self,
        email: &Email,
        idempotency_key: Option<&str>,
    ) -> Result<String, ClientError> {
        let mut request = self
            .http
            .post(format!("{}/emails", self.base_url))
            .bearer_auth(&self.api_key)
            .json(&Body {
                from: &self.from,
                to: &email.to,
                subject: &email.subject,
                html: &email.html,
                text: &email.text,
            });
        if let Some(key) = idempotency_key {
            request = request.header("Idempotency-Key", key);
        }
        let response = request.send().await.map_err(ClientError::http(SERVICE))?;
        let sent: Sent = check_status(SERVICE, response)
            .await?
            .json()
            .await
            .map_err(ClientError::decode(SERVICE))?;
        Ok(sent.id)
    }
}

/// Escapes text for an HTML email body.
pub fn escape_html(text: &str) -> String {
    text.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}
