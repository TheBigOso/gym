//! Phone pushes for notices inside the app (GYM-244, GYM-136): a reply to a comment goes to the phone of
//! the person who wrote that comment, once.
//!
//! - The database makes the notice (exercise_comments_notify_reply in 4050_exercise_comments.sql, which
//!   already skips replies to your own comment and blocked people). This job only pushes it.
//! - Each notice is claimed in notification_pushes (10800_notification_pushes.sql) before sending, so a
//!   restart or a second worker never sends twice. A failed send gives the claim back for a retry.
//! - Follows notification_prefs: push_enabled (the master switch) and comment_replies. No row means every
//!   switch is on (Ryan, 2026-12-07).
//! - Only fresh notices: one older than an hour, already read in the app, or whose reply was deleted is
//!   never pushed. So the first run after a deploy or downtime does not push old notices.
//! - Dead push tokens are removed.

use gymbro_clients::expo_push::{ExpoPushClient, PushMessage};
use serde_json::json;
use sqlx::PgPool;
use time::{Duration, OffsetDateTime};
use uuid::Uuid;

use super::JobError;

/// How old a notice may be and still be pushed.
pub const FRESH_FOR: Duration = Duration::hours(1);
/// Most notices pushed in one run (the job runs every minute).
pub const BATCH: i64 = 500;
/// Expo takes up to 100 messages in one request.
const EXPO_CHUNK: usize = 100;
/// Longest piece of the reply shown on the phone, in characters.
const SNIPPET: usize = 120;

#[derive(Debug, Default, Clone, PartialEq, Eq)]
pub struct PushReport {
    pub pushed: u64,
    pub failed: u64,
}

#[derive(sqlx::FromRow)]
struct Due {
    id: Uuid,
    user_id: Uuid,
    exercise_id: Option<String>,
    comment_id: Uuid,
    sender: Option<String>,
    body: String,
}

pub async fn run(pool: &PgPool, push: Option<&ExpoPushClient>) -> Result<PushReport, JobError> {
    run_at(pool, push, OffsetDateTime::now_utc()).await
}

pub async fn run_at(
    pool: &PgPool,
    push: Option<&ExpoPushClient>,
    now: OffsetDateTime,
) -> Result<PushReport, JobError> {
    let mut report = PushReport::default();
    let Some(client) = push else {
        return Ok(report);
    };
    let due: Vec<Due> = sqlx::query_as(
        "select n.id, n.user_id, n.exercise_id, c.id as comment_id,
                case when s.id is null then null else s.profile_name || '#' || s.tag_number end as sender,
                c.body
           from public.notifications n
           join public.exercise_comments c on c.id = n.source_id
           left join public.profiles s on s.id = n.from_user_id
           left join public.notification_prefs np on np.user_id = n.user_id
          where n.kind = 'comment_reply'
            and n.read_at is null
            and n.created_at > $2 and n.created_at <= $1
            and coalesce(np.push_enabled and np.comment_replies, true)
            and exists (select 1 from public.push_tokens t where t.user_id = n.user_id)
            and not exists (select 1 from public.notification_pushes p where p.notification_id = n.id)
          order by n.created_at
          limit $3",
    )
    .bind(now)
    .bind(now - FRESH_FOR)
    .bind(BATCH)
    .fetch_all(pool)
    .await?;

    for d in due {
        let tokens = tokens_for(pool, d.user_id).await?;
        if tokens.is_empty() || !claim(pool, d.id).await? {
            continue;
        }
        let messages: Vec<PushMessage> = tokens
            .iter()
            .map(|t| {
                reply_push(
                    t,
                    &d.id,
                    d.exercise_id.as_deref(),
                    &d.comment_id,
                    d.sender.as_deref(),
                    &d.body,
                )
            })
            .collect();
        match deliver(pool, client, &tokens, &messages).await {
            Ok(true) => report.pushed += 1,
            Ok(false) => {
                unclaim(pool, d.id).await?;
                report.failed += 1;
            }
            Err(e) => {
                tracing::warn!(user = %d.user_id, error = %e, "reply push failed");
                unclaim(pool, d.id).await?;
                report.failed += 1;
            }
        }
    }
    Ok(report)
}

/// The person's push tokens, oldest name first.
pub(crate) async fn tokens_for(pool: &PgPool, user: Uuid) -> Result<Vec<String>, sqlx::Error> {
    sqlx::query_scalar("select token from public.push_tokens where user_id = $1 order by token")
        .bind(user)
        .fetch_all(pool)
        .await
}

/// Sends one message per token (in chunks Expo accepts), removes tokens Expo calls dead, and says whether
/// at least one phone took it. A failed request is an error; earlier chunks may already have gone out.
pub(crate) async fn deliver(
    pool: &PgPool,
    client: &ExpoPushClient,
    tokens: &[String],
    messages: &[PushMessage],
) -> Result<bool, JobError> {
    let mut any_ok = false;
    for (token_chunk, message_chunk) in tokens.chunks(EXPO_CHUNK).zip(messages.chunks(EXPO_CHUNK)) {
        let tickets = client.send(message_chunk).await?;
        for (token, ticket) in token_chunk.iter().zip(&tickets) {
            if ticket.device_not_registered() {
                sqlx::query("delete from public.push_tokens where token = $1")
                    .bind(token)
                    .execute(pool)
                    .await?;
            }
        }
        any_ok |= tickets.iter().any(|t| t.is_ok());
    }
    Ok(any_ok)
}

async fn claim(pool: &PgPool, notice: Uuid) -> Result<bool, sqlx::Error> {
    let claimed: Option<Uuid> = sqlx::query_scalar(
        "insert into public.notification_pushes (notification_id) values ($1)
         on conflict do nothing returning notification_id",
    )
    .bind(notice)
    .fetch_optional(pool)
    .await?;
    Ok(claimed.is_some())
}

async fn unclaim(pool: &PgPool, notice: Uuid) -> Result<(), sqlx::Error> {
    sqlx::query("delete from public.notification_pushes where notification_id = $1")
        .bind(notice)
        .execute(pool)
        .await?;
    Ok(())
}

/// The start of the reply, on one line, at most SNIPPET characters (cut on a character, never a byte).
pub fn snippet(body: &str) -> String {
    let flat = body.split_whitespace().collect::<Vec<_>>().join(" ");
    if flat.chars().count() <= SNIPPET {
        return flat;
    }
    let cut: String = flat.chars().take(SNIPPET - 3).collect();
    format!("{}...", cut.trim_end())
}

/// The phone notification for one reply. `data` is what the app reads when the person taps it
/// (gymbro/src/push/core.ts targetFor): open that exercise at its comments.
pub fn reply_push(
    token: &str,
    notice: &Uuid,
    exercise_id: Option<&str>,
    comment_id: &Uuid,
    sender: Option<&str>,
    body: &str,
) -> PushMessage {
    let who = sender.unwrap_or("Someone");
    PushMessage {
        to: token.to_string(),
        title: format!("{who} replied to your comment"),
        body: snippet(body),
        data: json!({
            "kind": "comment_reply",
            "notification_id": notice,
            "exercise_id": exercise_id,
            "comment_id": comment_id,
        }),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn snippets_stay_short_and_on_one_line() {
        assert_eq!(snippet("  nice\n\nform  "), "nice form");
        let long = "é".repeat(300);
        let s = snippet(&long);
        assert_eq!(s.chars().count(), SNIPPET);
        assert!(s.ends_with("..."));
    }

    #[test]
    fn the_reply_push_names_the_sender_and_opens_the_exercise() {
        let n = Uuid::nil();
        let m = reply_push("tok", &n, Some("squat"), &n, Some("Ana#12"), "Great depth");
        assert_eq!(m.title, "Ana#12 replied to your comment");
        assert_eq!(m.body, "Great depth");
        assert_eq!(m.data["kind"], "comment_reply");
        assert_eq!(m.data["exercise_id"], "squat");
        let m = reply_push("tok", &n, None, &n, None, "x");
        assert_eq!(m.title, "Someone replied to your comment");
    }
}
