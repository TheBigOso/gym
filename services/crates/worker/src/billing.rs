//! Applies a checked RevenueCat event to the plan (GYM-42.3, GYM-117).
//!
//! - Every event is kept in billing_events (its RevenueCat id is the key, so a repeat is a no-op).
//! - Plans change only through public.service_set_entitlement (stream 1), which opens and closes
//!   pro_periods, the periods the stamping job reads.
//! - A cancel keeps Pro to the end of the paid period (will_renew false, ends_at set). A failed
//!   renewal payment turns Pro off at once with payment_problem; a later renewal turns it back on.
//! - The whole apply runs in one transaction: if it fails, nothing is stored and the webhook answers
//!   an error, so RevenueCat sends the event again.

use gymbro_clients::revenuecat::{Event, EventType};
use sqlx::PgPool;
use time::OffsetDateTime;
use uuid::Uuid;

/// What happened to one event.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Outcome {
    /// The plan was changed.
    Applied,
    /// Kept for audit, no plan change (TEST, pauses, product change notices, other entitlements,
    /// sandbox events when sandbox is off, events that are already out of date).
    Recorded,
    /// The same event id was applied before.
    Duplicate,
    /// No profile for the user id yet (or no UUID in the event); kept with processed_at empty.
    NoProfile,
}

#[derive(Debug, Clone)]
pub struct BillingSettings {
    /// The RevenueCat entitlement id for Pro (`REVENUECAT_ENTITLEMENT`, default "pro").
    pub entitlement: String,
    /// Apply sandbox purchases (`REVENUECAT_ALLOW_SANDBOX`, on in the dev project, off in production).
    pub allow_sandbox: bool,
}

impl Default for BillingSettings {
    fn default() -> Self {
        Self {
            entitlement: "pro".into(),
            allow_sandbox: true,
        }
    }
}

impl BillingSettings {
    pub fn from_env() -> Self {
        Self {
            entitlement: std::env::var("REVENUECAT_ENTITLEMENT")
                .ok()
                .filter(|s| !s.trim().is_empty())
                .unwrap_or_else(|| "pro".into()),
            allow_sandbox: std::env::var("REVENUECAT_ALLOW_SANDBOX")
                .map(|v| v == "true" || v == "1")
                .unwrap_or(false),
        }
    }
}

/// RevenueCat store names to the entitlements.store values.
pub fn store_name(store: Option<&str>) -> Option<&'static str> {
    match store? {
        "APP_STORE" | "MAC_APP_STORE" => Some("app_store"),
        "PLAY_STORE" => Some("play_store"),
        "STRIPE" | "RC_BILLING" | "PADDLE" => Some("web"),
        _ => None,
    }
}

struct Plan {
    plan: String,
    store: Option<String>,
    renews_at: Option<OffsetDateTime>,
}

enum Change {
    Pro {
        will_renew: bool,
        renews_at: Option<OffsetDateTime>,
        ends_at: Option<OffsetDateTime>,
        at: OffsetDateTime,
    },
    Free {
        payment_problem: bool,
        ends_at: Option<OffsetDateTime>,
        at: OffsetDateTime,
    },
    Nothing,
}

pub async fn apply_revenuecat_event(
    pool: &PgPool,
    event: &Event,
    settings: &BillingSettings,
) -> Result<Outcome, sqlx::Error> {
    let mut tx = pool.begin().await?;
    let profile: Option<Uuid> = match event.user_id {
        Some(id) => {
            sqlx::query_scalar("select id from public.profiles where id = $1")
                .bind(id)
                .fetch_optional(&mut *tx)
                .await?
        }
        None => None,
    };
    let inserted: Option<String> = sqlx::query_scalar(
        "insert into public.billing_events (id, user_id, kind, payload) values ($1, $2, $3, $4)
         on conflict (id) do nothing returning id",
    )
    .bind(&event.id)
    .bind(profile)
    .bind(event.kind.as_str())
    .bind(&event.raw)
    .fetch_optional(&mut *tx)
    .await?;
    if inserted.is_none() {
        let processed: Option<Option<OffsetDateTime>> =
            sqlx::query_scalar("select processed_at from public.billing_events where id = $1")
                .bind(&event.id)
                .fetch_optional(&mut *tx)
                .await?;
        if matches!(processed, Some(Some(_))) || profile.is_none() {
            tx.commit().await?;
            return Ok(if profile.is_none() {
                Outcome::NoProfile
            } else {
                Outcome::Duplicate
            });
        }
        // Stored before the profile existed: apply it now and fill in the user.
        sqlx::query("update public.billing_events set user_id = $2 where id = $1")
            .bind(&event.id)
            .bind(profile)
            .execute(&mut *tx)
            .await?;
    }
    let Some(user_id) = profile else {
        tx.commit().await?;
        return Ok(Outcome::NoProfile);
    };

    let current: Option<(String, Option<String>, Option<OffsetDateTime>)> =
        sqlx::query_as("select plan, store, renews_at from public.entitlements where user_id = $1")
            .bind(user_id)
            .fetch_optional(&mut *tx)
            .await?;
    let current = current
        .map(|(plan, store, renews_at)| Plan {
            plan,
            store,
            renews_at,
        })
        .unwrap_or(Plan {
            plan: "free".into(),
            store: None,
            renews_at: None,
        });

    let change = decide(event, settings, &current, OffsetDateTime::now_utc());
    let store = store_name(event.store.as_deref())
        .map(str::to_string)
        .or(current.store.clone());
    let outcome = match change {
        Change::Nothing => Outcome::Recorded,
        Change::Pro {
            will_renew,
            renews_at,
            ends_at,
            at,
        } => {
            sqlx::query(
                "select public.service_set_entitlement($1, 'pro', $2, $3, $4, $5, $6, false, $7)",
            )
            .bind(user_id)
            .bind(event.billing_period.map(|p| p.as_str()))
            .bind(store)
            .bind(will_renew)
            .bind(renews_at)
            .bind(ends_at)
            .bind(at)
            .execute(&mut *tx)
            .await?;
            Outcome::Applied
        }
        Change::Free {
            payment_problem,
            ends_at,
            at,
        } => {
            sqlx::query("select public.service_set_entitlement($1, 'free', null, $2, false, null, $3, $4, $5)")
                .bind(user_id)
                .bind(store)
                .bind(ends_at)
                .bind(payment_problem)
                .bind(at)
                .execute(&mut *tx)
                .await?;
            Outcome::Applied
        }
    };
    sqlx::query("update public.billing_events set processed_at = now() where id = $1")
        .bind(&event.id)
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(outcome)
}

fn decide(
    event: &Event,
    settings: &BillingSettings,
    current: &Plan,
    now: OffsetDateTime,
) -> Change {
    if !event.is_pro(&settings.entitlement) || (event.sandbox && !settings.allow_sandbox) {
        return Change::Nothing;
    }
    let event_at = event.event_at.unwrap_or(now).min(now);
    match &event.kind {
        EventType::InitialPurchase
        | EventType::Renewal
        | EventType::Uncancellation
        | EventType::SubscriptionExtended
        | EventType::TemporaryEntitlementGrant
        | EventType::RefundReversed
        | EventType::NonRenewingPurchase => {
            let Some(expires) = event.expires_at else {
                return Change::Nothing;
            };
            // An event that arrives after its own period ended (out of order) gives no Pro.
            if expires <= now {
                return Change::Nothing;
            }
            let renews = !matches!(
                event.kind,
                EventType::NonRenewingPurchase | EventType::TemporaryEntitlementGrant
            );
            let at = match event.kind {
                EventType::InitialPurchase | EventType::NonRenewingPurchase => {
                    event.purchased_at.unwrap_or(event_at).min(now)
                }
                _ => event_at,
            };
            Change::Pro {
                will_renew: renews,
                renews_at: renews.then_some(expires),
                ends_at: (!renews).then_some(expires),
                at,
            }
        }
        EventType::Cancellation => {
            // A refund through customer support ends Pro now. Any other cancel runs to the period end.
            if event.cancel_reason.as_deref() == Some("CUSTOMER_SUPPORT") {
                return Change::Free {
                    payment_problem: false,
                    ends_at: Some(event_at),
                    at: event_at,
                };
            }
            if current.plan != "pro" {
                return Change::Nothing; // already off, for example after a failed payment
            }
            match event.expires_at {
                Some(expires) if expires > now => Change::Pro {
                    will_renew: false,
                    renews_at: None,
                    ends_at: Some(expires),
                    at: event_at,
                },
                Some(expires) => Change::Free {
                    payment_problem: false,
                    ends_at: Some(expires),
                    at: expires,
                },
                None => Change::Nothing,
            }
        }
        EventType::BillingIssue => {
            // Ryan, 2026-12-05: Pro turns off at once and comes back when the payment goes through.
            if current.plan != "pro" {
                return Change::Nothing;
            }
            Change::Free {
                payment_problem: true,
                ends_at: Some(event_at),
                at: event_at,
            }
        }
        EventType::Expiration => {
            if current.plan != "pro" {
                return Change::Nothing;
            }
            let at = event.expires_at.unwrap_or(event_at).min(now);
            // A renewal that arrived first already moved the paid period past this expiry: stale, ignore.
            if let (Some(renews), Some(expires)) = (current.renews_at, event.expires_at) {
                if renews > expires && renews > now {
                    return Change::Nothing;
                }
            }
            Change::Free {
                payment_problem: event.expiration_reason.as_deref() == Some("BILLING_ERROR"),
                ends_at: Some(at),
                at,
            }
        }
        _ => Change::Nothing,
    }
}
