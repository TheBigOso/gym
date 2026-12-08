//! The AI coach on the server (GYM-19.1, GYM-19, GYM-196, GYM-179).
//!
//! - Pro only, 30 messages a day per user (Ryan, 2026-12-08). The cap lives in the database:
//!   `public.coach_take_message(uid, day)` counts the message before each Claude call (safe when two
//!   arrive at once) and raises `pro_only` or `daily_limit`. A failed Claude call gives its message back.
//! - The day is the person's own day, `private.today_for(uid)` (profiles.time_zone).
//! - After each reply, `public.coach_record_usage(uid, day, in, out, cents)` adds the real token counts
//!   and cost to the day, and the reply row in `coach_messages` keeps that message's own model, tokens
//!   and cost (columns `model`, `tokens_in`, `tokens_out`, `cost_cents`).
//! - It reads the user's goal, style, recent sets, starred exercises and body weight on the server, and
//!   only suggests exercises in the library: any other id in the suggested plan is dropped.
//!
//! The exact tables, columns and functions are listed in docs/changes/GYM-151-rust-jobs.md.

use serde::{Deserialize, Serialize};
use sqlx::PgPool;
use thiserror::Error;
use time::Date;
use uuid::Uuid;

use crate::claude::{ClaudeClient, Message};
use crate::ClientError;

const HISTORY_MESSAGES: i64 = 20;
const MAX_REPLY_TOKENS: u32 = 1200;

#[derive(Debug, Error)]
pub enum CoachError {
    #[error("the AI coach is a Pro feature")]
    NotPro,
    #[error("today's messages are used")]
    LimitReached,
    #[error("the message is empty or too long")]
    BadMessage,
    #[error(transparent)]
    Client(#[from] ClientError),
    #[error("database error: {0}")]
    Db(#[from] sqlx::Error),
}

/// One exercise in the coach's suggested plan (GYM-196: sets, reps and starting weight come along).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct PlanExercise {
    pub exercise_id: String,
    pub sets: f64,
    pub reps: i32,
    #[serde(default)]
    pub weight: Option<f64>,
    #[serde(default)]
    pub unit: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct SuggestedPlan {
    pub exercises: Vec<PlanExercise>,
}

#[derive(Debug, Clone, PartialEq)]
pub struct CoachAnswer {
    pub message_id: Uuid,
    pub text: String,
    pub suggested_plan: Option<SuggestedPlan>,
    pub model: String,
    pub input_tokens: i64,
    pub output_tokens: i64,
    pub cost_microusd: i64,
    pub day: Date,
    pub messages_left: i32,
}

#[derive(Debug, Clone)]
pub struct Coach {
    pub claude: ClaudeClient,
}

const SYSTEM: &str = "You are the AI coach in the gymbro gym app. Answer in short plain text with numbers. \
Use only the user's data below and only exercises from the library ids listed. \
If the user mentions pain, an injury or a medical condition, tell them to stop that exercise and see a professional. \
You are not giving medical advice. \
When you suggest exercises, end the answer with one line <plan>{\"exercises\":[{\"exercise_id\":\"id\",\"sets\":4,\"reps\":10,\"weight\":135,\"unit\":\"lb\"}]}</plan>.";

impl Coach {
    pub fn new(claude: ClaudeClient) -> Self {
        Self { claude }
    }

    pub fn from_env() -> Result<Self, ClientError> {
        Ok(Self::new(ClaudeClient::from_env()?))
    }

    /// Answers one message from a Pro user, within the daily cap.
    pub async fn ask(
        &self,
        pool: &PgPool,
        user_id: Uuid,
        text: &str,
    ) -> Result<CoachAnswer, CoachError> {
        let text = text.trim();
        if text.is_empty() || text.chars().count() > 4000 {
            return Err(CoachError::BadMessage);
        }
        let day: Date = sqlx::query_scalar("select private.today_for($1)")
            .bind(user_id)
            .fetch_one(pool)
            .await?;
        let left = take_message(pool, user_id, day).await?;

        let result = self.call(pool, user_id, text).await;
        let (reply, plan) = match result {
            Ok(ok) => ok,
            Err(e) => {
                give_back(pool, user_id, day).await?;
                return Err(e);
            }
        };

        let cost = reply.cost_microusd;
        let mut tx = pool.begin().await?;
        sqlx::query(
            "insert into public.coach_messages (id, user_id, role, body, created_at)
             values ($1, $2, 'user', $3, now())",
        )
        .bind(Uuid::new_v4())
        .bind(user_id)
        .bind(text)
        .execute(&mut *tx)
        .await?;
        let message_id = Uuid::new_v4();
        sqlx::query(
            "insert into public.coach_messages
               (id, user_id, role, body, suggested_plan, model, tokens_in, tokens_out, cost_cents, created_at)
             values ($1, $2, 'coach', $3, $4, $5, $6, $7, $8::numeric / 10000, now() + interval '1 microsecond')",
        )
        .bind(message_id)
        .bind(user_id)
        .bind(&reply.text)
        .bind(plan.as_ref().map(|p| serde_json::to_value(p).expect("plan serializes")))
        .bind(&reply.model)
        .bind(reply.input_tokens)
        .bind(reply.output_tokens)
        .bind(cost)
        .execute(&mut *tx)
        .await?;
        sqlx::query("select public.coach_record_usage($1, $2, $3, $4, $5::numeric / 10000)")
            .bind(user_id)
            .bind(day)
            .bind(reply.input_tokens)
            .bind(reply.output_tokens)
            .bind(cost)
            .execute(&mut *tx)
            .await?;
        tx.commit().await?;

        Ok(CoachAnswer {
            message_id,
            text: reply.text,
            suggested_plan: plan,
            model: reply.model,
            input_tokens: reply.input_tokens,
            output_tokens: reply.output_tokens,
            cost_microusd: cost,
            day,
            messages_left: left,
        })
    }

    async fn call(
        &self,
        pool: &PgPool,
        user_id: Uuid,
        text: &str,
    ) -> Result<(crate::claude::Reply, Option<SuggestedPlan>), CoachError> {
        let context = user_context(pool, user_id).await?;
        let system = format!("{SYSTEM}\n\n{context}");
        let mut messages = history(pool, user_id).await?;
        messages.push(Message::user(text));
        let mut reply = self
            .claude
            .send(&system, &messages, MAX_REPLY_TOKENS)
            .await?;
        let (clean, plan) = split_plan(&reply.text);
        if clean.is_empty() {
            return Err(CoachError::Client(ClientError::Decode {
                service: "Claude",
                reason: "the reply had no text".into(),
            }));
        }
        reply.text = clean.chars().take(8000).collect();
        let plan = match plan {
            Some(p) => keep_library_exercises(pool, p).await?,
            None => None,
        };
        Ok((reply, plan))
    }
}

/// Counts one of today's messages through `public.coach_template` rules; returns how many are left.
async fn take_message(pool: &PgPool, user_id: Uuid, day: Date) -> Result<i32, CoachError> {
    let result: Result<i32, sqlx::Error> =
        sqlx::query_scalar("select public.coach_take_message($1, $2)")
            .bind(user_id)
            .bind(day)
            .fetch_one(pool)
            .await;
    match result {
        Ok(left) => Ok(left),
        Err(sqlx::Error::Database(e)) if e.message() == "pro_only" => Err(CoachError::NotPro),
        Err(sqlx::Error::Database(e)) if e.message() == "daily_limit" => {
            Err(CoachError::LimitReached)
        }
        Err(e) => Err(e.into()),
    }
}

/// Gives back a message that never got a reply.
async fn give_back(pool: &PgPool, user_id: Uuid, day: Date) -> Result<(), sqlx::Error> {
    sqlx::query(
        "update public.coach_usage set messages = greatest(messages - 1, 0) where user_id = $1 and day = $2",
    )
    .bind(user_id)
    .bind(day)
    .execute(pool)
    .await?;
    Ok(())
}

/// The last messages of the conversation, oldest first, so the coach remembers earlier chats.
async fn history(pool: &PgPool, user_id: Uuid) -> Result<Vec<Message>, sqlx::Error> {
    let rows: Vec<(String, String)> = sqlx::query_as(
        "select role, body from (
           select role, body, created_at from public.coach_messages
            where user_id = $1 and role in ('user', 'coach')
            order by created_at desc limit $2) recent
         order by created_at",
    )
    .bind(user_id)
    .bind(HISTORY_MESSAGES)
    .fetch_all(pool)
    .await?;
    let mut messages: Vec<Message> = rows
        .into_iter()
        .map(|(role, content)| {
            if role == "coach" {
                Message::assistant(content)
            } else {
                Message::user(content)
            }
        })
        .collect();
    // The Messages API wants the first message from the user.
    while messages.first().is_some_and(|m| m.role != "user") {
        messages.remove(0);
    }
    Ok(messages)
}

/// The user's own data, read on the server, as short plain lines for the system prompt.
pub async fn user_context(pool: &PgPool, user_id: Uuid) -> Result<String, sqlx::Error> {
    let mut lines = vec!["User data:".to_string()];
    let settings: Option<(Option<String>, Option<String>)> =
        sqlx::query_as("select goal, style from public.workout_settings where user_id = $1")
            .bind(user_id)
            .fetch_optional(pool)
            .await?;
    if let Some((goal, style)) = settings {
        lines.push(format!(
            "Goal: {}. Style: {}.",
            goal.unwrap_or_else(|| "muscle size".into()),
            style.unwrap_or_else(|| "straight sets".into())
        ));
    }
    // Body weight logs come from a later stream; read them only when the table exists.
    let has_weights: bool =
        sqlx::query_scalar("select to_regclass('public.body_weight_logs') is not null")
            .fetch_one(pool)
            .await?;
    let weight: Option<(String, String)> = if has_weights {
        sqlx::query_as(
            "select weight::text, unit from public.body_weight_logs
              where user_id = $1 order by logged_at desc limit 1",
        )
        .bind(user_id)
        .fetch_optional(pool)
        .await?
    } else {
        None
    };
    if let Some((w, unit)) = weight {
        lines.push(format!("Body weight: {w} {unit}."));
    }
    let favorites: Vec<String> = sqlx::query_scalar(
        "select exercise_id from public.favorites where user_id = $1 and deleted_at is null order by exercise_id limit 30",
    )
    .bind(user_id)
    .fetch_all(pool)
    .await?;
    if !favorites.is_empty() {
        lines.push(format!("Starred exercises: {}.", favorites.join(", ")));
    }
    let recent: Vec<(String, String, String, i64, String)> = sqlx::query_as(
        "select d.exercise_id, to_char(max(d.logged_at), 'YYYY-MM-DD'),
                round(max(public.training_convert(d.weight, d.unit, 'kg')), 1)::text, count(*), 'kg'::text
           from public.set_logs d
           join public.workout_sessions w on w.id = d.session_id
           join public.session_exercises e on e.session_id = d.session_id and e.exercise_id = d.exercise_id
          where d.user_id = $1 and d.done and d.deleted_at is null and w.deleted_at is null and e.deleted_at is null
            and w.status in ('in_progress', 'finished', 'stopped') and d.logged_at > now() - interval '30 days'
          group by d.exercise_id order by max(d.logged_at) desc limit 25",
    )
    .bind(user_id)
    .fetch_all(pool)
    .await?;
    for (exercise, day, top, sets, unit) in recent {
        lines.push(format!(
            "{exercise}: last {day}, top set {top} {unit}, {sets} sets in 30 days."
        ));
    }
    let library: Vec<String> =
        sqlx::query_scalar("select id from public.exercises order by id limit 400")
            .fetch_all(pool)
            .await?;
    lines.push(format!("Library ids: {}.", library.join(", ")));
    Ok(lines.join("\n"))
}

/// Splits the `<plan>...</plan>` line from the reply text.
pub fn split_plan(text: &str) -> (String, Option<SuggestedPlan>) {
    let (Some(start), Some(end)) = (text.find("<plan>"), text.find("</plan>")) else {
        return (text.trim().to_string(), None);
    };
    if end < start {
        return (text.trim().to_string(), None);
    }
    let plan = serde_json::from_str::<SuggestedPlan>(&text[start + 6..end]).ok();
    let clean = format!("{}{}", &text[..start], &text[end + 7..]);
    (clean.trim().to_string(), plan)
}

/// Drops any exercise not in the library and any numbers outside the app's limits
/// (sets 0.5 to 10, reps 1 to 999, weight up to 9,999).
async fn keep_library_exercises(
    pool: &PgPool,
    plan: SuggestedPlan,
) -> Result<Option<SuggestedPlan>, sqlx::Error> {
    let ids: Vec<String> = plan
        .exercises
        .iter()
        .map(|e| e.exercise_id.clone())
        .collect();
    let known: Vec<String> =
        sqlx::query_scalar("select id from public.exercises where id = any($1)")
            .bind(&ids)
            .fetch_all(pool)
            .await?;
    let exercises: Vec<PlanExercise> = plan
        .exercises
        .into_iter()
        .filter(|e| known.contains(&e.exercise_id))
        .filter(|e| (0.5..=10.0).contains(&e.sets) && (1..=999).contains(&e.reps))
        .filter(|e| e.weight.is_none_or(|w| (0.0..=9999.0).contains(&w)))
        .collect();
    Ok((!exercises.is_empty()).then_some(SuggestedPlan { exercises }))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plan_is_split_from_the_text() {
        let (text, plan) = split_plan(
            "Do bench today.\n<plan>{\"exercises\":[{\"exercise_id\":\"bench-press\",\"sets\":4,\"reps\":8,\"weight\":135,\"unit\":\"lb\"}]}</plan>",
        );
        assert_eq!(text, "Do bench today.");
        assert_eq!(plan.unwrap().exercises[0].exercise_id, "bench-press");
        let (text, plan) = split_plan("Rest today.");
        assert_eq!(text, "Rest today.");
        assert!(plan.is_none());
        let (_, plan) = split_plan("x <plan>not json</plan>");
        assert!(plan.is_none());
    }
}
