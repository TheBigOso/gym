//! Coach routes (stream s4, GYM-19.1).
//!
//! - `POST /v1/coach/messages`: signed in. Body `{client_id, message (1 to 2000 characters),
//!   about?: {exercise_id?, workout_name?}, critique?}`. Answers the CoachReply `{id, reply,
//!   suggested_plan, messages_left, model, cost_cents}`. Refusals: 400 `bad_request`,
//!   402 `needs_pro`, 429 `daily_limit` (no Claude call), 503 `coach_busy` (the message was not
//!   counted and not kept, or the same client_id is still being answered: send it again in a
//!   moment), 503 `not_configured` when the server has no coach settings.
//! - The same `client_id` sent again gets the saved reply, with no second Claude call and no
//!   second count (migration 10200).
//! - The coach runs in its own task, so a request the app gives up on (or the 20 second request
//!   timeout) still finishes: the reply is saved and the app's resend gets it.

use axum::extract::rejection::JsonRejection;
use axum::extract::State;
use axum::Json;
use gymbro_clients::coach::{message_length_ok, About, CoachError, CoachRequest};
use gymbro_common::AppError;
use serde::Deserialize;
use serde_json::{json, Value};
use sqlx::types::Uuid;

use crate::{ApiError, AppState, AuthUser};

#[derive(Debug, Deserialize)]
pub struct SendMessageBody {
    client_id: Uuid,
    message: String,
    #[serde(default)]
    about: Option<About>,
    #[serde(default)]
    critique: Option<bool>,
}

pub async fn send_message(
    State(state): State<AppState>,
    AuthUser(user): AuthUser,
    body: Result<Json<SendMessageBody>, JsonRejection>,
) -> Result<Json<Value>, ApiError> {
    let coach = state.coach()?;
    let Json(body) = body.map_err(|e| AppError::BadRequest(format!("coach message body: {e}")))?;
    if !message_length_ok(&body.message) {
        return Err(
            AppError::BadRequest("coach message must be 1 to 2000 characters".into()).into(),
        );
    }
    let request = CoachRequest {
        client_id: body.client_id,
        message: body.message,
        about: body.about,
        critique: body.critique.unwrap_or(false),
    };
    let user_id = user.user_id;
    let db = state.db.clone();
    let task = tokio::spawn(async move { coach.ask(&db, user_id, &request).await });
    let answer = task
        .await
        .map_err(|e| AppError::Internal(format!("coach task: {e}")))?
        .map_err(|e| coach_error(e, user_id))?;
    tracing::info!(
        %user_id,
        repeated = answer.repeated,
        tokens_in = answer.input_tokens,
        tokens_out = answer.output_tokens,
        cost_microusd = answer.cost_microusd,
        "coach answered"
    );
    Ok(Json(json!({
        "id": answer.message_id,
        "reply": answer.text,
        "suggested_plan": answer.suggested_plan,
        "messages_left": answer.messages_left,
        "model": answer.model,
        "cost_cents": answer.cost_cents(),
    })))
}

fn coach_error(e: CoachError, user_id: Uuid) -> ApiError {
    match e {
        CoachError::NotPro => AppError::needs_pro().into(),
        CoachError::LimitReached => AppError::daily_limit().into(),
        CoachError::BadMessage => {
            AppError::BadRequest("coach message must be 1 to 2000 characters".into()).into()
        }
        CoachError::InFlight => AppError::coach_busy()
            .with_detail(format!(
                "user {user_id}: same client_id still being answered"
            ))
            .into(),
        CoachError::Client(e) => AppError::coach_busy()
            .with_detail(format!("user {user_id}: {e}"))
            .into(),
        CoachError::Db(e) => gymbro_db::DbError::from(e).into(),
    }
}
