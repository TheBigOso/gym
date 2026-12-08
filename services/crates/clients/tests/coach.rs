//! AI coach against local Postgres (database gym_v6_coach, fixture schema) and a wiremock Claude.

#[path = "../../worker/tests/common/mod.rs"]
mod common;

use std::time::Duration;

use common::{fresh, go_free, go_pro, now, session, set, user};
use gymbro_clients::claude::{ClaudeClient, ModelConfig};
use gymbro_clients::coach::{Coach, CoachError};
use sqlx::PgPool;
use wiremock::matchers::{body_string_contains, method};
use wiremock::{Mock, MockServer, ResponseTemplate};

const DB: &str = "gym_v6_coach";

fn reply() -> serde_json::Value {
    let text = std::fs::read_to_string(format!(
        "{}/tests/fixtures/claude_coach_reply.json",
        env!("CARGO_MANIFEST_DIR")
    ))
    .unwrap();
    serde_json::from_str(&text).unwrap()
}

async fn claude_ok(times: u64) -> MockServer {
    let server = MockServer::start().await;
    Mock::given(method("POST"))
        .respond_with(ResponseTemplate::new(200).set_body_json(reply()))
        .expect(times)
        .mount(&server)
        .await;
    server
}

fn coach(server: &MockServer) -> Coach {
    Coach::new(
        ClaudeClient::new(server.uri(), "test-key", ModelConfig::default())
            .with_retry_waits(vec![]),
    )
}

async fn library(pool: &PgPool) {
    sqlx::query(
        "insert into public.exercises (id) values ('barbell-bench-press'), ('barbell-row')",
    )
    .execute(pool)
    .await
    .unwrap();
}

#[tokio::test]
async fn pro_user_gets_an_answer_with_cost_stored_and_only_library_exercises() {
    let (pool, _guard) = fresh(DB).await;
    library(&pool).await;
    let u = user(&pool, Some("a@example.com")).await;
    go_pro(&pool, u, now() - common::days(1)).await;
    let s = session(&pool, u, now() - common::days(2)).await;
    set(
        &pool,
        u,
        s,
        "barbell-bench-press",
        135.0,
        "lb",
        8.0,
        now() - common::days(2),
    )
    .await;
    sqlx::query("insert into public.favorites (user_id, exercise_id) values ($1, 'barbell-row')")
        .bind(u)
        .execute(&pool)
        .await
        .unwrap();

    let server = MockServer::start().await;
    // The user's own data goes into the prompt: starred exercise, recent set, library ids.
    Mock::given(method("POST"))
        .and(body_string_contains("Starred exercises: barbell-row"))
        .and(body_string_contains("barbell-bench-press: last"))
        .and(body_string_contains(
            "Library ids: barbell-bench-press, barbell-row",
        ))
        .respond_with(ResponseTemplate::new(200).set_body_json(reply()))
        .expect(1)
        .mount(&server)
        .await;
    let answer = coach(&server)
        .ask(&pool, u, "What should I do today?")
        .await
        .unwrap();
    assert!(answer.text.starts_with("You hit 8 x 135"));
    assert!(!answer.text.contains("<plan>"));
    let ids: Vec<&str> = answer
        .suggested_plan
        .as_ref()
        .unwrap()
        .exercises
        .iter()
        .map(|e| e.exercise_id.as_str())
        .collect();
    assert_eq!(ids, ["barbell-bench-press", "barbell-row"]); // made-up-exercise dropped
    assert_eq!(answer.messages_left, 29);
    assert_eq!(answer.cost_microusd, 9000);

    type MessageRow = (
        String,
        Option<String>,
        Option<i32>,
        Option<i32>,
        Option<f64>,
    );
    let rows: Vec<MessageRow> = sqlx::query_as(
        "select role, model, tokens_in, tokens_out, cost_cents::float8 from public.coach_messages where user_id = $1 order by created_at",
    )
    .bind(u)
    .fetch_all(&pool)
    .await
    .unwrap();
    assert_eq!(rows.len(), 2);
    assert_eq!(rows[0].0, "user");
    assert_eq!(
        rows[1],
        (
            "coach".into(),
            Some("claude-sonnet-5-5".into()),
            Some(3000),
            Some(300),
            Some(0.9)
        )
    );
    let usage: (i32, i64, i64, f64) =
        sqlx::query_as("select messages, tokens_in, tokens_out, cost_cents::float8 from public.coach_usage where user_id = $1")
            .bind(u)
            .fetch_one(&pool)
            .await
            .unwrap();
    assert_eq!(usage, (1, 3000, 300, 0.9));
}

#[tokio::test]
async fn free_user_is_refused_before_any_claude_call() {
    let (pool, _guard) = fresh(DB).await;
    let u = user(&pool, None).await;
    let server = claude_ok(0).await;
    assert!(matches!(
        coach(&server).ask(&pool, u, "hi").await,
        Err(CoachError::NotPro)
    ));
    // Lapsed Pro is Free too.
    go_pro(&pool, u, now() - common::days(40)).await;
    go_free(&pool, u, now() - common::days(1)).await;
    assert!(matches!(
        coach(&server).ask(&pool, u, "hi").await,
        Err(CoachError::NotPro)
    ));
    assert!(matches!(
        coach(&server).ask(&pool, u, "   ").await,
        Err(CoachError::BadMessage)
    ));
}

#[tokio::test]
async fn thirty_messages_a_day_then_refused() {
    let (pool, _guard) = fresh(DB).await;
    library(&pool).await;
    let u = user(&pool, None).await;
    go_pro(&pool, u, now() - common::days(1)).await;
    let server = claude_ok(30).await;
    let c = coach(&server);
    for n in 1..=30 {
        let answer = c.ask(&pool, u, &format!("message {n}")).await.unwrap();
        assert_eq!(answer.messages_left, 30 - n);
    }
    assert!(matches!(
        c.ask(&pool, u, "one more").await,
        Err(CoachError::LimitReached)
    ));
    let stored: i64 =
        sqlx::query_scalar("select count(*) from public.coach_messages where user_id = $1")
            .bind(u)
            .fetch_one(&pool)
            .await
            .unwrap();
    assert_eq!(stored, 60);
}

#[tokio::test]
async fn the_cap_holds_when_messages_arrive_at_once() {
    let (pool, _guard) = fresh(DB).await;
    library(&pool).await;
    let u = user(&pool, None).await;
    go_pro(&pool, u, now() - common::days(1)).await;
    let server = claude_ok(30).await;
    let c = coach(&server);
    let mut tasks = Vec::new();
    for n in 0..36 {
        let (c, pool) = (c.clone(), pool.clone());
        tasks.push(tokio::spawn(async move {
            c.ask(&pool, u, &format!("m{n}")).await
        }));
    }
    let mut ok = 0;
    let mut limited = 0;
    for t in tasks {
        match t.await.unwrap() {
            Ok(_) => ok += 1,
            Err(CoachError::LimitReached) => limited += 1,
            Err(e) => panic!("{e}"),
        }
    }
    assert_eq!((ok, limited), (30, 6));
}

#[tokio::test]
async fn a_failed_claude_call_gives_the_message_back() {
    let (pool, _guard) = fresh(DB).await;
    let u = user(&pool, None).await;
    go_pro(&pool, u, now() - common::days(1)).await;
    let server = MockServer::start().await;
    Mock::given(method("POST"))
        .respond_with(ResponseTemplate::new(500).set_delay(Duration::from_millis(5)))
        .mount(&server)
        .await;
    assert!(matches!(
        coach(&server).ask(&pool, u, "hi").await,
        Err(CoachError::Client(_))
    ));
    let used: i32 =
        sqlx::query_scalar("select messages from public.coach_usage where user_id = $1")
            .bind(u)
            .fetch_one(&pool)
            .await
            .unwrap();
    assert_eq!(used, 0);
    let stored: i64 = sqlx::query_scalar("select count(*) from public.coach_messages")
        .fetch_one(&pool)
        .await
        .unwrap();
    assert_eq!(stored, 0);
}
