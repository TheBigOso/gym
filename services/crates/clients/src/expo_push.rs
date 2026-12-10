//! Expo push notification client, for the phone notifications in GYM-200 and the reply pushes in GYM-136
//! (GYM-244). `EXPO_ACCESS_TOKEN` is optional (only needed when the Expo project turns on enhanced push
//! security).

use serde::{Deserialize, Serialize};

use crate::error::check_status;
use crate::{env, http_client, ClientError};

const SERVICE: &str = "Expo push";
pub const DEFAULT_BASE_URL: &str = "https://exp.host";

#[derive(Clone)]
pub struct ExpoPushClient {
    http: reqwest::Client,
    base_url: String,
    access_token: Option<String>,
}

impl std::fmt::Debug for ExpoPushClient {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("ExpoPushClient")
            .field("base_url", &self.base_url)
            .finish_non_exhaustive()
    }
}

#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct PushMessage {
    pub to: String,
    pub title: String,
    pub body: String,
    pub data: serde_json::Value,
}

/// What Expo said about one message.
#[derive(Debug, Clone, Deserialize, PartialEq, Eq)]
pub struct Ticket {
    pub status: String,
    #[serde(default)]
    pub id: Option<String>,
    #[serde(default)]
    pub message: Option<String>,
    #[serde(default)]
    pub details: Option<TicketDetails>,
}

#[derive(Debug, Clone, Deserialize, PartialEq, Eq)]
pub struct TicketDetails {
    #[serde(default)]
    pub error: Option<String>,
}

impl Ticket {
    pub fn is_ok(&self) -> bool {
        self.status == "ok"
    }
    /// The token is dead and should be removed.
    pub fn device_not_registered(&self) -> bool {
        self.details.as_ref().and_then(|d| d.error.as_deref()) == Some("DeviceNotRegistered")
    }
}

#[derive(Deserialize)]
struct Answer {
    data: Vec<Ticket>,
}

impl ExpoPushClient {
    pub fn new(base_url: impl Into<String>, access_token: Option<String>) -> Self {
        Self {
            http: http_client(),
            base_url: base_url.into().trim_end_matches('/').to_string(),
            access_token,
        }
    }

    pub fn from_env() -> Self {
        let token = std::env::var("EXPO_ACCESS_TOKEN")
            .ok()
            .filter(|t| !t.trim().is_empty());
        Self::new(env::or_default("EXPO_PUSH_URL", DEFAULT_BASE_URL), token)
    }

    /// Sends up to 100 messages; returns one ticket per message, in order.
    pub async fn send(&self, messages: &[PushMessage]) -> Result<Vec<Ticket>, ClientError> {
        if messages.is_empty() {
            return Ok(vec![]);
        }
        let mut request = self
            .http
            .post(format!("{}/--/api/v2/push/send", self.base_url))
            .json(messages);
        if let Some(token) = &self.access_token {
            request = request.bearer_auth(token);
        }
        let response = request.send().await.map_err(ClientError::http(SERVICE))?;
        let answer: Answer = check_status(SERVICE, response)
            .await?
            .json()
            .await
            .map_err(ClientError::decode(SERVICE))?;
        Ok(answer.data)
    }
}
