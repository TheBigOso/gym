//! Developer panel routes (stream s5 fills these). Every route takes [`TwoFactorDeveloper`]:
//! 403 `needs_two_factor` without the second sign-in step, 403 `not_developer` otherwise.
//! Phase 0: past that check they answer 501 `not_implemented`.
//!
//! - `GET /v1/dev/tickets?limit=20` -> `{tickets: [{number, title, kind, status, github_issue,
//!   attached_screen, created_at}], next_number}`.
//! - `POST /v1/dev/tickets/draft` `{text, kind?, attached_screen?}` -> `{title, description, kind}`
//!   (`state.claude()`).
//! - `POST /v1/dev/tickets` `{client_id, title, description, kind, attached_screen?}` ->
//!   `{number, github_issue, url}` (`state.github()`).
//! - `GET /v1/dev/costs?days=30` -> `{days: [{day, messages, tokens_in, tokens_out,
//!   cost_cents}], total_cents}`.

use axum::extract::State;
use axum::Json;
use serde_json::Value;

use super::not_ready;
use crate::{ApiError, AppState, TwoFactorDeveloper};

pub async fn list_tickets(
    State(_state): State<AppState>,
    TwoFactorDeveloper(_user): TwoFactorDeveloper,
) -> Result<Json<Value>, ApiError> {
    Err(not_ready("GET /v1/dev/tickets"))
}

pub async fn draft_ticket(
    State(_state): State<AppState>,
    TwoFactorDeveloper(_user): TwoFactorDeveloper,
) -> Result<Json<Value>, ApiError> {
    Err(not_ready("POST /v1/dev/tickets/draft"))
}

pub async fn create_ticket(
    State(_state): State<AppState>,
    TwoFactorDeveloper(_user): TwoFactorDeveloper,
) -> Result<Json<Value>, ApiError> {
    Err(not_ready("POST /v1/dev/tickets"))
}

pub async fn costs(
    State(_state): State<AppState>,
    TwoFactorDeveloper(_user): TwoFactorDeveloper,
) -> Result<Json<Value>, ApiError> {
    Err(not_ready("GET /v1/dev/costs"))
}
