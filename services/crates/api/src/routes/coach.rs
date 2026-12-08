//! Coach routes (stream s4 fills these). Phase 0: they answer 501 `not_implemented`.
//!
//! - `POST /v1/coach/messages`: signed in. Body `{client_id, message (1 to 2000 characters),
//!   about?: {exercise_id?, workout_name?}, critique?}`. Answers the CoachReply `{id, reply,
//!   suggested_plan, messages_left, model, cost_cents}`. Refusals: 402 `needs_pro`,
//!   429 `daily_limit`, 503 `coach_busy` (the message is given back), 503 `not_configured` when
//!   `state.coach()` has no settings.

use axum::extract::State;
use axum::Json;
use serde_json::Value;

use super::not_ready;
use crate::{ApiError, AppState, AuthUser};

pub async fn send_message(
    State(_state): State<AppState>,
    AuthUser(_user): AuthUser,
) -> Result<Json<Value>, ApiError> {
    Err(not_ready("POST /v1/coach/messages"))
}
