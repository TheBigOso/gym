//! RevenueCat webhook parsing and its check (GYM-42.3, GYM-117).
//!
//! RevenueCat signs nothing with a hash: it sends the Authorization header value set in its
//! dashboard. The check compares that header with `REVENUECAT_WEBHOOK_AUTH` in constant time and
//! refuses an empty secret. The app never trusts its own receipt; only these events change a plan.
//!
//! Applying an event to the database is in the worker crate (`gymbro_worker::billing`), so the api
//! service and tests share one code path.

use std::collections::HashMap;

use serde::Deserialize;
use subtle::ConstantTimeEq;
use time::OffsetDateTime;
use uuid::Uuid;

use crate::error::check_status;
use crate::{env, ClientError};

/// The webhook check: the expected Authorization header value, from the environment.
#[derive(Clone)]
pub struct WebhookAuth {
    expected: String,
}

impl std::fmt::Debug for WebhookAuth {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("WebhookAuth(..)")
    }
}

impl WebhookAuth {
    /// At least 32 characters, so a guessable value is refused at start.
    pub fn new(expected: impl Into<String>) -> Result<Self, ClientError> {
        let expected = expected.into();
        if expected.trim().len() < 32 {
            return Err(ClientError::BadEnv {
                name: "REVENUECAT_WEBHOOK_AUTH",
                reason: "must be at least 32 characters".into(),
            });
        }
        Ok(Self { expected })
    }

    pub fn from_env() -> Result<Self, ClientError> {
        Self::new(env::required("REVENUECAT_WEBHOOK_AUTH")?)
    }

    /// True when the header matches. Accepts the value with or without a "Bearer " prefix.
    pub fn verify(&self, header: Option<&str>) -> bool {
        let Some(header) = header else { return false };
        let header = header.trim();
        let given = header.strip_prefix("Bearer ").unwrap_or(header);
        let expected = self
            .expected
            .strip_prefix("Bearer ")
            .unwrap_or(&self.expected);
        // ct_eq on slices of different lengths is false without leaking where they differ.
        given.as_bytes().ct_eq(expected.as_bytes()).into()
    }
}

/// The RevenueCat REST api, used by `POST /v1/billing/refresh` to read one subscriber
/// (`GET /v1/subscribers/{app_user_id}`, where app_user_id is the Supabase user id).
///
/// The secret key stays on the server (`REVENUECAT_SECRET_KEY`), never in the app, and is never
/// printed (Debug leaves it out).
#[derive(Clone)]
pub struct RevenueCatApi {
    http: reqwest::Client,
    pub base_url: String,
    secret_key: String,
}

/// RevenueCat's REST address.
pub const DEFAULT_API_URL: &str = "https://api.revenuecat.com";

const SERVICE: &str = "RevenueCat";

impl std::fmt::Debug for RevenueCatApi {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("RevenueCatApi")
            .field("base_url", &self.base_url)
            .finish_non_exhaustive()
    }
}

impl RevenueCatApi {
    pub fn new(base_url: impl Into<String>, secret_key: impl Into<String>) -> Self {
        Self {
            http: crate::http_client(),
            base_url: base_url.into().trim_end_matches('/').to_string(),
            secret_key: secret_key.into(),
        }
    }

    /// `REVENUECAT_SECRET_KEY` (required), `REVENUECAT_API_URL` (optional).
    pub fn from_env() -> Result<Self, ClientError> {
        Ok(Self::new(
            env::or_default("REVENUECAT_API_URL", DEFAULT_API_URL),
            env::required("REVENUECAT_SECRET_KEY")?,
        ))
    }

    /// The secret key, for the request's Authorization header only.
    pub fn secret_key(&self) -> &str {
        &self.secret_key
    }

    /// Reads one subscriber. RevenueCat makes an empty subscriber for an id it has not seen (and
    /// a 404 is read the same way), so an unknown user comes back with no entitlements: Free.
    pub async fn subscriber(&self, app_user_id: &str) -> Result<Subscriber, ClientError> {
        let mut url = reqwest::Url::parse(&self.base_url).map_err(|e| ClientError::BadEnv {
            name: "REVENUECAT_API_URL",
            reason: e.to_string(),
        })?;
        url.path_segments_mut()
            .map_err(|_| ClientError::BadEnv {
                name: "REVENUECAT_API_URL",
                reason: "cannot be a base address".into(),
            })?
            .pop_if_empty()
            .extend(["v1", "subscribers", app_user_id]);
        let response = self
            .http
            .get(url)
            .bearer_auth(&self.secret_key)
            .header("Accept", "application/json")
            .send()
            .await
            .map_err(ClientError::http(SERVICE))?;
        if response.status() == reqwest::StatusCode::NOT_FOUND {
            return Ok(Subscriber::default());
        }
        let response = check_status(SERVICE, response).await?;
        let body: SubscriberResponse = response
            .json()
            .await
            .map_err(ClientError::decode(SERVICE))?;
        Ok(body.subscriber)
    }
}

#[derive(Deserialize)]
struct SubscriberResponse {
    subscriber: Subscriber,
}

/// One RevenueCat subscriber, as much of it as the plan needs. Dates are read from RevenueCat's
/// RFC 3339 text; a date that cannot be read is treated as missing.
#[derive(Debug, Clone, Default, Deserialize, PartialEq)]
pub struct Subscriber {
    #[serde(default)]
    pub original_app_user_id: Option<String>,
    /// By entitlement id ("pro").
    #[serde(default)]
    pub entitlements: HashMap<String, EntitlementInfo>,
    /// By store product id.
    #[serde(default)]
    pub subscriptions: HashMap<String, SubscriptionInfo>,
}

#[derive(Debug, Clone, Default, Deserialize, PartialEq)]
pub struct EntitlementInfo {
    /// None means it never ends (a lifetime purchase).
    #[serde(default, deserialize_with = "rfc3339")]
    pub expires_date: Option<OffsetDateTime>,
    #[serde(default, deserialize_with = "rfc3339")]
    pub grace_period_expires_date: Option<OffsetDateTime>,
    #[serde(default, deserialize_with = "rfc3339")]
    pub purchase_date: Option<OffsetDateTime>,
    #[serde(default)]
    pub product_identifier: Option<String>,
}

#[derive(Debug, Clone, Default, Deserialize, PartialEq)]
pub struct SubscriptionInfo {
    #[serde(default, deserialize_with = "rfc3339")]
    pub expires_date: Option<OffsetDateTime>,
    #[serde(default, deserialize_with = "rfc3339")]
    pub purchase_date: Option<OffsetDateTime>,
    /// app_store, mac_app_store, play_store, stripe, rc_billing, paddle, amazon, promotional.
    #[serde(default)]
    pub store: Option<String>,
    #[serde(default)]
    pub is_sandbox: bool,
    #[serde(default)]
    pub period_type: Option<String>,
    /// Set when the person turned off auto renew.
    #[serde(default, deserialize_with = "rfc3339")]
    pub unsubscribe_detected_at: Option<OffsetDateTime>,
    /// Set when a renewal payment failed; cleared when a renewal goes through.
    #[serde(default, deserialize_with = "rfc3339")]
    pub billing_issues_detected_at: Option<OffsetDateTime>,
    #[serde(default, deserialize_with = "rfc3339")]
    pub grace_period_expires_date: Option<OffsetDateTime>,
    #[serde(default, deserialize_with = "rfc3339")]
    pub refunded_at: Option<OffsetDateTime>,
}

fn rfc3339<'de, D>(d: D) -> Result<Option<OffsetDateTime>, D::Error>
where
    D: serde::Deserializer<'de>,
{
    let text: Option<String> = Option::deserialize(d)?;
    Ok(text.and_then(|t| {
        OffsetDateTime::parse(&t, &time::format_description::well_known::Rfc3339).ok()
    }))
}

/// RevenueCat event types. Unknown kinds are kept as text and recorded, never applied.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum EventType {
    Test,
    InitialPurchase,
    Renewal,
    Cancellation,
    Uncancellation,
    NonRenewingPurchase,
    SubscriptionPaused,
    Expiration,
    BillingIssue,
    ProductChange,
    Transfer,
    SubscriptionExtended,
    TemporaryEntitlementGrant,
    RefundReversed,
    Other(String),
}

impl EventType {
    pub fn parse(s: &str) -> Self {
        match s {
            "TEST" => Self::Test,
            "INITIAL_PURCHASE" => Self::InitialPurchase,
            "RENEWAL" => Self::Renewal,
            "CANCELLATION" => Self::Cancellation,
            "UNCANCELLATION" => Self::Uncancellation,
            "NON_RENEWING_PURCHASE" => Self::NonRenewingPurchase,
            "SUBSCRIPTION_PAUSED" => Self::SubscriptionPaused,
            "EXPIRATION" => Self::Expiration,
            "BILLING_ISSUE" => Self::BillingIssue,
            "PRODUCT_CHANGE" => Self::ProductChange,
            "TRANSFER" => Self::Transfer,
            "SUBSCRIPTION_EXTENDED" => Self::SubscriptionExtended,
            "TEMPORARY_ENTITLEMENT_GRANT" => Self::TemporaryEntitlementGrant,
            "REFUND_REVERSED" => Self::RefundReversed,
            other => Self::Other(other.to_string()),
        }
    }

    pub fn as_str(&self) -> &str {
        match self {
            Self::Test => "TEST",
            Self::InitialPurchase => "INITIAL_PURCHASE",
            Self::Renewal => "RENEWAL",
            Self::Cancellation => "CANCELLATION",
            Self::Uncancellation => "UNCANCELLATION",
            Self::NonRenewingPurchase => "NON_RENEWING_PURCHASE",
            Self::SubscriptionPaused => "SUBSCRIPTION_PAUSED",
            Self::Expiration => "EXPIRATION",
            Self::BillingIssue => "BILLING_ISSUE",
            Self::ProductChange => "PRODUCT_CHANGE",
            Self::Transfer => "TRANSFER",
            Self::SubscriptionExtended => "SUBSCRIPTION_EXTENDED",
            Self::TemporaryEntitlementGrant => "TEMPORARY_ENTITLEMENT_GRANT",
            Self::RefundReversed => "REFUND_REVERSED",
            Self::Other(s) => s,
        }
    }
}

#[derive(Deserialize)]
struct Envelope {
    #[serde(default)]
    api_version: Option<String>,
    event: RawEvent,
}

#[derive(Deserialize)]
struct RawEvent {
    id: String,
    #[serde(rename = "type")]
    kind: String,
    #[serde(default)]
    app_user_id: Option<String>,
    #[serde(default)]
    original_app_user_id: Option<String>,
    #[serde(default)]
    aliases: Vec<String>,
    #[serde(default)]
    transferred_to: Vec<String>,
    #[serde(default)]
    product_id: Option<String>,
    #[serde(default)]
    period_type: Option<String>,
    #[serde(default)]
    purchased_at_ms: Option<i64>,
    #[serde(default)]
    expiration_at_ms: Option<i64>,
    #[serde(default)]
    event_timestamp_ms: Option<i64>,
    #[serde(default)]
    store: Option<String>,
    #[serde(default)]
    environment: Option<String>,
    #[serde(default)]
    entitlement_ids: Option<Vec<String>>,
    #[serde(default)]
    cancel_reason: Option<String>,
    #[serde(default)]
    expiration_reason: Option<String>,
    #[serde(default)]
    transaction_id: Option<String>,
    #[serde(default)]
    original_transaction_id: Option<String>,
    #[serde(default)]
    grace_period_expiration_at_ms: Option<i64>,
}

/// One webhook event, checked and typed.
#[derive(Debug, Clone, PartialEq)]
pub struct Event {
    pub id: String,
    pub kind: EventType,
    pub api_version: Option<String>,
    /// The Supabase user id. The app sets RevenueCat's app user id to it at sign in. None when no
    /// id in the event is a UUID (for example an anonymous RevenueCat id before sign in).
    pub user_id: Option<Uuid>,
    /// For TRANSFER: the user the purchase moved to.
    pub transferred_to: Option<Uuid>,
    pub product_id: Option<String>,
    pub billing_period: Option<BillingPeriod>,
    pub period_type: Option<String>,
    pub purchased_at: Option<OffsetDateTime>,
    pub expires_at: Option<OffsetDateTime>,
    pub event_at: Option<OffsetDateTime>,
    pub store: Option<String>,
    pub sandbox: bool,
    pub entitlement_ids: Vec<String>,
    pub cancel_reason: Option<String>,
    pub expiration_reason: Option<String>,
    pub transaction_id: Option<String>,
    pub original_transaction_id: Option<String>,
    pub grace_period_ends_at: Option<OffsetDateTime>,
    /// The raw JSON, kept in billing_events for audit.
    pub raw: serde_json::Value,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BillingPeriod {
    Monthly,
    Yearly,
}

impl BillingPeriod {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Monthly => "monthly",
            Self::Yearly => "yearly",
        }
    }

    /// From the store product id, for example gymbro_pro_monthly or gymbro.pro.yearly.
    pub fn from_product(product: &str) -> Option<Self> {
        let p = product.to_ascii_lowercase();
        if p.contains("year") || p.contains("annual") || p.ends_with(":p1y") {
            Some(Self::Yearly)
        } else if p.contains("month") || p.ends_with(":p1m") {
            Some(Self::Monthly)
        } else {
            None
        }
    }
}

fn from_ms(ms: Option<i64>) -> Option<OffsetDateTime> {
    ms.and_then(|ms| OffsetDateTime::from_unix_timestamp_nanos(i128::from(ms) * 1_000_000).ok())
}

fn first_uuid<'a>(ids: impl IntoIterator<Item = &'a String>) -> Option<Uuid> {
    ids.into_iter().find_map(|id| Uuid::parse_str(id).ok())
}

impl Event {
    /// Parses a webhook body.
    pub fn parse(body: &[u8]) -> Result<Self, ClientError> {
        let raw: serde_json::Value =
            serde_json::from_slice(body).map_err(|e| ClientError::Decode {
                service: "RevenueCat",
                reason: e.to_string(),
            })?;
        let envelope: Envelope =
            serde_json::from_value(raw.clone()).map_err(|e| ClientError::Decode {
                service: "RevenueCat",
                reason: e.to_string(),
            })?;
        let e = envelope.event;
        let user_id = first_uuid(
            e.app_user_id
                .iter()
                .chain(e.original_app_user_id.iter())
                .chain(e.aliases.iter()),
        );
        Ok(Self {
            id: e.id,
            kind: EventType::parse(&e.kind),
            api_version: envelope.api_version,
            user_id,
            transferred_to: first_uuid(e.transferred_to.iter()),
            billing_period: e
                .product_id
                .as_deref()
                .and_then(BillingPeriod::from_product),
            product_id: e.product_id,
            period_type: e.period_type,
            purchased_at: from_ms(e.purchased_at_ms),
            expires_at: from_ms(e.expiration_at_ms),
            event_at: from_ms(e.event_timestamp_ms),
            store: e.store,
            sandbox: e.environment.as_deref() == Some("SANDBOX"),
            entitlement_ids: e.entitlement_ids.unwrap_or_default(),
            cancel_reason: e.cancel_reason,
            expiration_reason: e.expiration_reason,
            transaction_id: e.transaction_id,
            original_transaction_id: e.original_transaction_id,
            grace_period_ends_at: from_ms(e.grace_period_expiration_at_ms),
            raw,
        })
    }

    /// True when the event is about the Pro entitlement. Events with no entitlement list (older
    /// event kinds) are treated as Pro, since Pro is the only thing gymbro sells.
    pub fn is_pro(&self, entitlement: &str) -> bool {
        self.entitlement_ids.is_empty() || self.entitlement_ids.iter().any(|e| e == entitlement)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn auth_is_constant_time_and_strict() {
        let auth = WebhookAuth::new("a-long-shared-secret-from-the-dashboard-123").unwrap();
        assert!(auth.verify(Some("a-long-shared-secret-from-the-dashboard-123")));
        assert!(auth.verify(Some("Bearer a-long-shared-secret-from-the-dashboard-123")));
        assert!(!auth.verify(Some("a-long-shared-secret-from-the-dashboard-12")));
        assert!(!auth.verify(Some("")));
        assert!(!auth.verify(None));
        assert!(WebhookAuth::new("short").is_err());
        assert!(WebhookAuth::new("").is_err());
    }

    #[test]
    fn product_names_give_the_period() {
        assert_eq!(
            BillingPeriod::from_product("gymbro_pro_monthly"),
            Some(BillingPeriod::Monthly)
        );
        assert_eq!(
            BillingPeriod::from_product("gymbro.pro.annual"),
            Some(BillingPeriod::Yearly)
        );
        assert_eq!(
            BillingPeriod::from_product("pro:p1y"),
            Some(BillingPeriod::Yearly)
        );
        assert_eq!(BillingPeriod::from_product("lifetime"), None);
    }
}
