//! Developer panel routes (stream s5, GYM-43, GYM-77, GYM-184). Every route takes
//! [`TwoFactorDeveloper`]: 403 `needs_two_factor` without the second sign-in step, 403
//! `not_developer` for anyone `public.dev_whoami()` (migration 10300) does not name a developer.
//!
//! - `GET /v1/dev/tickets?limit=20` -> `{tickets: [{number, title, kind, status, github_issue,
//!   attached_screen, created_at}], next_number}`. Read as the user (row rules: developers only).
//!   `next_number` is the larger of the newest ticket row plus one and, when GitHub is set up, the
//!   tickets file's next number; it is a hint, the real number is taken on create.
//! - `POST /v1/dev/tickets/draft` `{text, kind?, attached_screen?}` -> `{title, description, kind}`
//!   through Claude (`state.claude()`). Nothing is saved. A kind given in the form wins over
//!   Claude's guess. The description holds the "How to build it" and "How it is tested" parts.
//! - `POST /v1/dev/tickets` `{client_id, title, description, kind, attached_screen?}` ->
//!   `{number, github_issue, url}` in three steps, no transaction open while GitHub works:
//!   (1) reserve the `client_id` in `dev_ticket_creates` (migration 10600, short transaction);
//!   (2) GitHub (tickets file entry, then the issue, with the file's sha so two creates never
//!   share a number; both carry a hidden client_id marker); (3) fill in the reservation and write
//!   the `dev_tickets` row as `service_role` (short transaction). A resend answers the first
//!   ticket: a reservation with an issue is answered (and its row written if missing); one still
//!   pending is waited on briefly, then 503; one pending past [`PENDING_TAKEOVER_SECS`] is taken
//!   over and looks for the issue by its marker before creating again.
//! - `GET /v1/dev/costs?days=30` -> `{days: [{day, messages, tokens_in, tokens_out,
//!   cost_cents}], total_cents}` from `coach_usage`, every day in the range (empty days are 0),
//!   oldest first, days in UTC. Read as the user (row rules: developers read everyone's usage).
//!
//! Kinds: the app's words `Bug`, `Change`, `New idea` (the database keeps `bug`, `change`,
//! `new_idea`; both are accepted). Giving and removing developer status stay database functions
//! (`grant_developer`, `remove_developer`) the app calls itself.

use axum::body::Bytes;
use axum::extract::{Query, State};
use axum::Json;
use gymbro_clients::claude::Message;
use gymbro_clients::github::{draft_description, NewTicket};
use gymbro_clients::ClientError;
use gymbro_common::AppError;
use serde::de::DeserializeOwned;
use serde::Deserialize;
use serde_json::{json, Value};
use sqlx::types::Uuid;

use crate::{ApiError, AppState, TwoFactorDeveloper};

const TITLE_MAX: usize = 200;
const DESCRIPTION_MAX: usize = 10_000;
const SCREEN_MAX: usize = 200;
const DRAFT_TEXT_MAX: usize = 4_000;
/// Second key for the create lock, so it never meets another feature's advisory lock.
const CREATE_LOCK_SALT: i64 = 10_300;

fn bad_request(why: impl Into<String>) -> ApiError {
    AppError::BadRequest(why.into()).into()
}

fn db(e: sqlx::Error) -> ApiError {
    gymbro_db::DbError::from(e).into()
}

fn outside(service: &'static str) -> impl FnOnce(ClientError) -> ApiError {
    move |e| AppError::Unavailable(format!("{service}: {e}")).into()
}

/// Reads a JSON body into `T`; a missing or wrong body is 400 `bad_request` in the usual shape.
fn parse_body<T: DeserializeOwned>(bytes: &Bytes) -> Result<T, ApiError> {
    serde_json::from_slice(bytes).map_err(|e| bad_request(format!("body: {e}")))
}

/// An optional whole number query value, kept between `min` and `max`.
fn query_number(
    value: Option<&str>,
    default: i64,
    min: i64,
    max: i64,
    name: &str,
) -> Result<i64, ApiError> {
    match value {
        None | Some("") => Ok(default),
        Some(v) => v
            .parse::<i64>()
            .map(|n| n.clamp(min, max))
            .map_err(|_| bad_request(format!("{name} must be a whole number"))),
    }
}

/// (database word, app word) for a kind in either form.
fn parse_kind(kind: &str) -> Result<(&'static str, &'static str), ApiError> {
    match kind.trim().to_ascii_lowercase().as_str() {
        "bug" => Ok(("bug", "Bug")),
        "change" => Ok(("change", "Change")),
        "new idea" | "new_idea" => Ok(("new_idea", "New idea")),
        _ => Err(bad_request(format!("unknown kind {kind:?}"))),
    }
}

fn app_kind(db_kind: Option<&str>) -> Option<&'static str> {
    db_kind.and_then(|k| parse_kind(k).ok()).map(|(_, app)| app)
}

/// "GYM-12" -> 12.
fn ticket_number(number: &str) -> Option<i64> {
    number.strip_prefix("GYM-")?.parse().ok()
}

fn screen(value: Option<String>) -> Result<Option<String>, ApiError> {
    let value = value
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());
    if value
        .as_ref()
        .is_some_and(|s| s.chars().count() > SCREEN_MAX)
    {
        return Err(bad_request("attached_screen is too long"));
    }
    Ok(value)
}

#[derive(Deserialize)]
pub struct ListQuery {
    limit: Option<String>,
}

type TicketRow = (
    String,
    String,
    Option<String>,
    String,
    Option<i32>,
    Option<String>,
    String,
);

pub async fn list_tickets(
    State(state): State<AppState>,
    TwoFactorDeveloper(user): TwoFactorDeveloper,
    Query(query): Query<ListQuery>,
) -> Result<Json<Value>, ApiError> {
    let limit = query_number(query.limit.as_deref(), 20, 1, 100, "limit")?;
    let mut tx = gymbro_db::begin_as_user(&state.db, &user.claims).await?;
    let rows: Vec<TicketRow> = sqlx::query_as(
        "select number, title, kind, status, github_issue, attached_screen, \
                to_char(created_at at time zone 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.MS\"Z\"') \
         from public.dev_tickets order by created_at desc, number desc limit $1",
    )
    .bind(limit)
    .fetch_all(&mut *tx)
    .await
    .map_err(db)?;
    let newest: i64 = sqlx::query_scalar(
        "select coalesce(max(substring(number from 5)::bigint), 0) from public.dev_tickets",
    )
    .fetch_one(&mut *tx)
    .await
    .map_err(db)?;
    drop(tx);

    let mut next_number = newest + 1;
    if let Some(github) = state.github.as_ref() {
        match github.next_number().await {
            Ok(n) => next_number = next_number.max(i64::from(n)),
            Err(e) => {
                tracing::warn!(error = %e, "tickets file not read; next_number from the database only")
            }
        }
    }
    let tickets: Vec<Value> = rows
        .into_iter()
        .map(
            |(number, title, kind, status, github_issue, attached_screen, created_at)| {
                json!({
                    "number": ticket_number(&number),
                    "title": title,
                    "kind": app_kind(kind.as_deref()),
                    "status": status,
                    "github_issue": github_issue,
                    "attached_screen": attached_screen,
                    "created_at": created_at,
                })
            },
        )
        .collect();
    Ok(Json(
        json!({"tickets": tickets, "next_number": next_number}),
    ))
}

#[derive(Deserialize)]
struct DraftBody {
    text: String,
    kind: Option<String>,
    attached_screen: Option<String>,
}

pub async fn draft_ticket(
    State(state): State<AppState>,
    TwoFactorDeveloper(user): TwoFactorDeveloper,
    bytes: Bytes,
) -> Result<Json<Value>, ApiError> {
    let body: DraftBody = parse_body(&bytes)?;
    let text = body.text.trim();
    if text.is_empty() || text.chars().count() > DRAFT_TEXT_MAX {
        return Err(bad_request(format!(
            "text must be 1 to {DRAFT_TEXT_MAX} characters"
        )));
    }
    let chosen = body
        .kind
        .as_deref()
        .filter(|k| !k.trim().is_empty())
        .map(parse_kind)
        .transpose()?;
    let screen = screen(body.attached_screen)?;
    let claude = state.claude()?;

    let mut prompt = text.to_string();
    if let Some((_, app)) = chosen {
        prompt.push_str(&format!("\n\nKind chosen in the form: {app}"));
    }
    if let Some(s) = &screen {
        prompt.push_str(&format!("\n\nScreen the developer was on: {s}"));
    }
    let (draft, reply) = claude
        .draft_ticket(&[Message::user(prompt)])
        .await
        .map_err(outside("claude ticket draft"))?;
    tracing::info!(
        user_id = %user.user_id,
        model = %reply.model,
        tokens_in = reply.input_tokens,
        tokens_out = reply.output_tokens,
        cost_microusd = reply.cost_microusd,
        "ticket draft"
    );
    let (_, kind) = match chosen {
        Some(k) => k,
        None => parse_kind(&draft.kind)?,
    };
    Ok(Json(json!({
        "title": draft.title.trim(),
        "description": draft_description(&draft.what_ryan_said, &draft.how_to_build, &draft.how_it_is_tested),
        "kind": kind,
    })))
}

#[derive(Deserialize)]
struct CreateBody {
    client_id: String,
    title: String,
    description: String,
    kind: String,
    attached_screen: Option<String>,
}

/// How long a reservation with no GitHub issue counts as "another request is at GitHub now". After
/// this a resend takes it over and looks for the issue by its marker before creating one. Longer
/// than the 20 second route timeout plus GitHub's own 30 second client timeout.
pub const PENDING_TAKEOVER_SECS: i64 = 180;
/// How long a resend that meets a fresh pending reservation waits for it to finish before it
/// answers 503 (try again). Well under the route timeout.
const PENDING_WAIT: std::time::Duration = std::time::Duration::from_secs(5);
const PENDING_POLL: std::time::Duration = std::time::Duration::from_millis(200);

/// A dev_ticket_creates row: number, github_issue, github_url, seconds since reserved.
type ReservationRow = (Option<String>, Option<i32>, Option<String>, i64);

/// What the first short transaction decided.
enum Step {
    /// The ticket is already whole: answer it.
    Done(Value),
    /// A new reservation, or a stale one taken over (`look_first`): go to GitHub.
    GoToGitHub { look_first: bool, sent_by: String },
    /// Another request reserved this client_id moments ago and has not finished.
    Pending,
}

/// A transaction with the service's own rights (the app never writes tickets).
async fn begin_as_service(
    state: &AppState,
) -> Result<sqlx::Transaction<'static, sqlx::Postgres>, ApiError> {
    let mut tx = state.db.begin().await.map_err(db)?;
    sqlx::query("select set_config('request.jwt.claims', '', true)")
        .execute(&mut *tx)
        .await
        .map_err(db)?;
    sqlx::query("set local role service_role")
        .execute(&mut *tx)
        .await
        .map_err(db)?;
    Ok(tx)
}

fn answer(number: Option<i64>, github_issue: Option<i64>, url: Option<String>) -> Value {
    json!({"number": number, "github_issue": github_issue, "url": url})
}

/// The facts a dev_tickets row needs besides what GitHub gave back.
struct TicketFacts<'a> {
    client_id: Uuid,
    title: &'a str,
    description: &'a str,
    db_kind: &'static str,
    screen: &'a Option<String>,
    user_id: Uuid,
}

/// Second short transaction: the reservation gets the issue and the dev_tickets row is written
/// (once: a row already there for this client_id is kept).
async fn finish(
    state: &AppState,
    facts: &TicketFacts<'_>,
    key: &str,
    issue: i32,
    url: &str,
) -> Result<(), sqlx::Error> {
    let mut tx = state.db.begin().await?;
    sqlx::query("select set_config('request.jwt.claims', '', true)")
        .execute(&mut *tx)
        .await?;
    sqlx::query("set local role service_role")
        .execute(&mut *tx)
        .await?;
    sqlx::query(
        "update public.dev_ticket_creates \
            set number = $2, github_issue = $3, github_url = $4, finished_at = now() \
          where client_id = $1",
    )
    .bind(facts.client_id)
    .bind(key)
    .bind(issue)
    .bind(url)
    .execute(&mut *tx)
    .await?;
    sqlx::query(
        "insert into public.dev_tickets \
           (number, title, description, kind, attached_screen, created_by, github_issue, github_url, client_id) \
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9) \
         on conflict do nothing",
    )
    .bind(key)
    .bind(facts.title)
    .bind(facts.description)
    .bind(facts.db_kind)
    .bind(facts.screen)
    .bind(facts.user_id)
    .bind(issue)
    .bind(url)
    .bind(facts.client_id)
    .execute(&mut *tx)
    .await?;
    tx.commit().await
}

/// First short transaction: answer a whole ticket, reserve a new client_id, take over a stale
/// reservation, or report one still in flight. The advisory lock only lasts this transaction.
async fn reserve(
    state: &AppState,
    facts: &TicketFacts<'_>,
    user: &gymbro_auth::VerifiedUser,
) -> Result<Step, ApiError> {
    let mut tx = begin_as_service(state).await?;
    sqlx::query("select pg_advisory_xact_lock(hashtextextended($1::text, $2))")
        .bind(facts.client_id)
        .bind(CREATE_LOCK_SALT)
        .execute(&mut *tx)
        .await
        .map_err(db)?;
    let existing: Option<(String, Option<i32>, Option<String>)> = sqlx::query_as(
        "select number, github_issue, github_url from public.dev_tickets where client_id = $1",
    )
    .bind(facts.client_id)
    .fetch_optional(&mut *tx)
    .await
    .map_err(db)?;
    if let Some((number, github_issue, url)) = existing {
        return Ok(Step::Done(answer(
            ticket_number(&number),
            github_issue.map(i64::from),
            url,
        )));
    }
    let reserved: Option<ReservationRow> = sqlx::query_as(
        "select number, github_issue, github_url, extract(epoch from now() - reserved_at)::bigint \
           from public.dev_ticket_creates where client_id = $1",
    )
    .bind(facts.client_id)
    .fetch_optional(&mut *tx)
    .await
    .map_err(db)?;
    let look_first = match reserved {
        None => {
            sqlx::query(
                "insert into public.dev_ticket_creates (client_id, created_by) values ($1, $2)",
            )
            .bind(facts.client_id)
            .bind(facts.user_id)
            .execute(&mut *tx)
            .await
            .map_err(db)?;
            false
        }
        Some((Some(number), Some(issue), url, _)) => {
            // GitHub made it but the dev_tickets row was lost: write it now.
            tx.commit().await.map_err(db)?;
            finish(state, facts, &number, issue, url.as_deref().unwrap_or(""))
                .await
                .map_err(db)?;
            return Ok(Step::Done(answer(
                ticket_number(&number),
                Some(i64::from(issue)),
                url,
            )));
        }
        Some((_, _, _, age)) if age < PENDING_TAKEOVER_SECS => return Ok(Step::Pending),
        Some(_) => {
            sqlx::query(
                "update public.dev_ticket_creates set reserved_at = now(), attempts = attempts + 1 \
                  where client_id = $1",
            )
            .bind(facts.client_id)
            .execute(&mut *tx)
            .await
            .map_err(db)?;
            true
        }
    };
    let sent_by: Option<String> = sqlx::query_scalar(
        "select c.profile_name || '#' || c.tag_number from public.profile_cards c where c.id = $1",
    )
    .bind(facts.user_id)
    .fetch_optional(&mut *tx)
    .await
    .map_err(db)?;
    tx.commit().await.map_err(db)?;
    let sent_by = sent_by
        .or_else(|| user.email.clone())
        .unwrap_or_else(|| user.user_id.to_string());
    Ok(Step::GoToGitHub {
        look_first,
        sent_by,
    })
}

/// After GitHub answered with an error the issue may or may not exist, so the reservation is made
/// stale at once: the next resend looks for the marker before creating.
async fn release_for_lookup(state: &AppState, client_id: Uuid) {
    let done = async {
        let mut tx = begin_as_service(state).await?;
        sqlx::query(
            "update public.dev_ticket_creates \
                set reserved_at = now() - make_interval(secs => $2) \
              where client_id = $1 and github_issue is null",
        )
        .bind(client_id)
        .bind((PENDING_TAKEOVER_SECS + 1) as f64)
        .execute(&mut *tx)
        .await
        .map_err(db)?;
        tx.commit().await.map_err(db)
    };
    if let Err(e) = done.await {
        tracing::warn!(error = ?e, %client_id, "reservation not released; a resend waits for the takeover time");
    }
}

pub async fn create_ticket(
    State(state): State<AppState>,
    TwoFactorDeveloper(user): TwoFactorDeveloper,
    bytes: Bytes,
) -> Result<Json<Value>, ApiError> {
    let body: CreateBody = parse_body(&bytes)?;
    let client_id = Uuid::parse_str(body.client_id.trim())
        .map_err(|_| bad_request("client_id must be a UUID"))?;
    let title = body.title.trim();
    if title.is_empty() || title.chars().count() > TITLE_MAX {
        return Err(bad_request(format!(
            "title must be 1 to {TITLE_MAX} characters"
        )));
    }
    let description = body.description.trim();
    if description.chars().count() > DESCRIPTION_MAX {
        return Err(bad_request("description is too long"));
    }
    let (db_kind, app_kind) = parse_kind(&body.kind)?;
    let screen = screen(body.attached_screen)?;
    let github = state.github()?;
    let facts = TicketFacts {
        client_id,
        title,
        description,
        db_kind,
        screen: &screen,
        user_id: user.user_id,
    };

    // 1. Reserve (short transaction). A resend that meets a fresh reservation waits a little for
    //    the first request to finish.
    let waited_until = tokio::time::Instant::now() + PENDING_WAIT;
    let (look_first, sent_by) = loop {
        match reserve(&state, &facts, &user).await? {
            Step::Done(found) => {
                tracing::info!(%client_id, "ticket create resent; answering the first one");
                return Ok(Json(found));
            }
            Step::GoToGitHub {
                look_first,
                sent_by,
            } => break (look_first, sent_by),
            Step::Pending if tokio::time::Instant::now() < waited_until => {
                tokio::time::sleep(PENDING_POLL).await;
            }
            Step::Pending => {
                return Err(AppError::Unavailable(format!(
                    "ticket {client_id} is still being made by an earlier request"
                ))
                .into());
            }
        }
    };

    // 2. GitHub, with no transaction open. If the route times out here, the reservation stays and
    //    a later resend finds the issue by its marker.
    let ticket =
        NewTicket::from_description(title, app_kind, description, screen.clone(), &sent_by);
    let created = match github
        .create_ticket_once(&ticket, &client_id.to_string(), look_first)
        .await
    {
        Ok(c) => c,
        Err(e) => {
            release_for_lookup(&state, client_id).await;
            return Err(outside("github create ticket")(e));
        }
    };

    // 3. Fill in (short transaction).
    let issue = i32::try_from(created.issue.number)
        .map_err(|_| ApiError::from(AppError::Internal("issue number too large".into())))?;
    if let Err(e) = finish(&state, &facts, &created.key, issue, &created.issue.html_url).await {
        // GitHub has the ticket and the issue body has the marker: a resend after the takeover
        // time finds it. Logged so it can also be added by hand.
        tracing::error!(
            error = %e,
            key = %created.key,
            issue = created.issue.number,
            url = %created.issue.html_url,
            %client_id,
            "GitHub ticket made but the dev_tickets row was not saved"
        );
        return Err(db(e));
    }
    tracing::info!(user_id = %user.user_id, key = %created.key, issue = created.issue.number, look_first, "ticket created");
    Ok(Json(json!({
        "number": created.number,
        "github_issue": created.issue.number,
        "url": created.issue.html_url,
    })))
}

#[derive(Deserialize)]
pub struct CostsQuery {
    days: Option<String>,
}

pub async fn costs(
    State(state): State<AppState>,
    TwoFactorDeveloper(user): TwoFactorDeveloper,
    Query(query): Query<CostsQuery>,
) -> Result<Json<Value>, ApiError> {
    let days = query_number(query.days.as_deref(), 30, 1, 366, "days")?;
    let mut tx = gymbro_db::begin_as_user(&state.db, &user.claims).await?;
    let rows: Vec<(String, i64, i64, i64, f64)> = sqlx::query_as(
        "select to_char(d.day, 'YYYY-MM-DD'), \
                coalesce(sum(u.messages), 0)::bigint, \
                coalesce(sum(u.tokens_in), 0)::bigint, \
                coalesce(sum(u.tokens_out), 0)::bigint, \
                coalesce(sum(u.cost_cents), 0)::float8 \
         from generate_series(current_date - ($1::int - 1), current_date, interval '1 day') as d(day) \
         left join public.coach_usage u on u.day = d.day::date \
         group by d.day order by d.day",
    )
    .bind(days as i32)
    .fetch_all(&mut *tx)
    .await
    .map_err(db)?;
    drop(tx);
    let total: f64 = rows.iter().map(|r| r.4).sum();
    let days: Vec<Value> = rows
        .into_iter()
        .map(|(day, messages, tokens_in, tokens_out, cost_cents)| {
            json!({
                "day": day,
                "messages": messages,
                "tokens_in": tokens_in,
                "tokens_out": tokens_out,
                "cost_cents": cost_cents,
            })
        })
        .collect();
    Ok(Json(json!({
        "days": days,
        "total_cents": (total * 10_000.0).round() / 10_000.0,
    })))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn kinds_read_both_words() {
        assert_eq!(parse_kind("Bug").unwrap(), ("bug", "Bug"));
        assert_eq!(parse_kind("new_idea").unwrap(), ("new_idea", "New idea"));
        assert_eq!(parse_kind(" New idea ").unwrap(), ("new_idea", "New idea"));
        assert!(parse_kind("feature").is_err());
        assert_eq!(app_kind(Some("change")), Some("Change"));
        assert_eq!(app_kind(None), None);
    }

    #[test]
    fn numbers_and_limits() {
        assert_eq!(ticket_number("GYM-208"), Some(208));
        assert_eq!(ticket_number("208"), None);
        assert_eq!(query_number(None, 20, 1, 100, "limit").unwrap(), 20);
        assert_eq!(query_number(Some("500"), 20, 1, 100, "limit").unwrap(), 100);
        assert_eq!(query_number(Some("0"), 20, 1, 100, "limit").unwrap(), 1);
        assert!(query_number(Some("ten"), 20, 1, 100, "limit").is_err());
    }
}
