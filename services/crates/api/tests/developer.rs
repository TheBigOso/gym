//! Developer panel routes (stream s5) end to end: stand-in JWKS, Claude and GitHub (wiremock),
//! and the local PostgreSQL 16 with every migration (auth stand-in first).
//!
//! The real `TwoFactorDeveloper` (crates/api/src/extract.rs) is filled by stream s2; until it
//! lands it refuses everyone. So the route handlers are compiled a second time here, from the
//! same source file, against a test `TwoFactorDeveloper` that follows the same contract: aal2
//! or 403 `needs_two_factor`, then `public.dev_whoami()` as the user or 403 `not_developer`.
//! Tests of the real router check the refusals that hold before and after s2.
//!
//! Databases: one template `gym_w2s5_api_tpl` per run, then one copy per test. Set
//! GYMBRO_SKIP_DB_TESTS=1 to skip the database tests.

use std::sync::Arc;
use std::time::Duration;

use axum::body::Body;
use axum::extract::FromRequestParts;
use axum::http::request::Parts;
use axum::http::{header, Request, StatusCode};
use axum::routing::{get, post};
use axum::Router;
use gymbro_api::{router, ApiError, AppState, AuthUser, StorageCleaner};
use gymbro_auth::testing::{jwks_json, supabase_claims, TestKey};
use gymbro_auth::{VerifiedUser, Verifier, VerifierConfig};
use gymbro_clients::claude::{ClaudeClient, ModelConfig};
use gymbro_clients::github::GitHubClient;
use gymbro_common::AppError;
use serde_json::{json, Value};
use tower::ServiceExt;
use wiremock::matchers::{body_partial_json, method, path};
use wiremock::{Mock, MockServer, ResponseTemplate};

#[path = "../src/routes/developer.rs"]
mod developer;

const OWNER: &str = "c5000000-0000-4000-8000-00000000000f";
const DEV: &str = "c5000000-0000-4000-8000-000000000001";
const PERSON: &str = "c5000000-0000-4000-8000-000000000002";
const JWKS_PATH: &str = "/auth/v1/.well-known/jwks.json";
const NO_DB: &str = "postgres://nobody:nothing@127.0.0.1:1/none";
const FILE_PATH: &str = "/repos/o/r/contents/frontend-tickets.md";
const ISSUES_PATH: &str = "/repos/o/r/issues";
const CLIENT_ID: &str = "c5000000-0000-4000-8000-0000000000c1";

/// Test stand-in for stream s2's extractor, with the same contract.
#[derive(Clone, Debug)]
struct TwoFactorDeveloper(VerifiedUser);

impl FromRequestParts<AppState> for TwoFactorDeveloper {
    type Rejection = ApiError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let AuthUser(user) = AuthUser::from_request_parts(parts, state).await?;
        if user.aal.as_deref() != Some("aal2") {
            return Err(AppError::needs_two_factor().into());
        }
        let mut tx = gymbro_db::begin_as_user(&state.db, &user.claims).await?;
        let is_developer: bool = sqlx::query_scalar("select is_developer from public.dev_whoami()")
            .fetch_one(&mut *tx)
            .await
            .map_err(|e| ApiError::from(gymbro_db::DbError::from(e)))?;
        if !is_developer {
            return Err(AppError::not_developer().into());
        }
        Ok(TwoFactorDeveloper(user))
    }
}

// ---------- harness ----------

struct Api {
    /// The real router (real TwoFactorDeveloper).
    real: Router,
    /// The developer routes behind the test TwoFactorDeveloper.
    dev: Router,
    key: TestKey,
    issuer: String,
    _jwks: MockServer,
}

#[derive(Default)]
struct Outside {
    claude: Option<String>,
    github: Option<String>,
}

async fn api(db_url: &str, outside: Outside) -> Api {
    let key = TestKey::es256("test-es256");
    let jwks = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path(JWKS_PATH))
        .respond_with(ResponseTemplate::new(200).set_body_json(jwks_json(&[&key])))
        .mount(&jwks)
        .await;
    let issuer = format!("{}/auth/v1", jwks.uri());
    let verifier = Verifier::new(VerifierConfig::new(
        format!("{}{JWKS_PATH}", jwks.uri()),
        &issuer,
        "authenticated",
    ))
    .unwrap();
    let db = gymbro_db::connect_lazy(db_url, 4).unwrap();
    let state = AppState {
        claude: outside.claude.map(|uri| {
            Arc::new(
                ClaudeClient::new(uri, "test-key", ModelConfig::default()).with_retry_waits(vec![]),
            )
        }),
        github: outside
            .github
            .map(|uri| Arc::new(GitHubClient::new(uri, "test-token", "o/r"))),
        ..AppState::new(
            Arc::new(verifier),
            db,
            StorageCleaner::new(&jwks.uri(), None),
        )
    };
    let dev = Router::new()
        .route(
            "/v1/dev/tickets",
            get(developer::list_tickets).post(developer::create_ticket),
        )
        .route("/v1/dev/tickets/draft", post(developer::draft_ticket))
        .route("/v1/dev/costs", get(developer::costs))
        .with_state(state.clone());
    Api {
        real: router(state, &[]),
        dev,
        key,
        issuer,
        _jwks: jwks,
    }
}

impl Api {
    fn token(&self, user: &str, aal: &str) -> String {
        let mut claims = supabase_claims(&self.issuer, user);
        claims["aal"] = json!(aal);
        self.key.sign(&claims)
    }
}

fn req(method: &str, uri: &str, token: &str, body: Option<Value>) -> Request<Body> {
    let b = Request::builder()
        .method(method)
        .uri(uri)
        .header(header::AUTHORIZATION, format!("Bearer {token}"));
    match body {
        Some(v) => b
            .header(header::CONTENT_TYPE, "application/json")
            .body(Body::from(v.to_string()))
            .unwrap(),
        None => b.body(Body::empty()).unwrap(),
    }
}

async fn send(app: &Router, req: Request<Body>) -> (StatusCode, Value) {
    let resp = app.clone().oneshot(req).await.unwrap();
    let status = resp.status();
    let bytes = axum::body::to_bytes(resp.into_body(), 1 << 20)
        .await
        .unwrap();
    (
        status,
        serde_json::from_slice(&bytes).unwrap_or(Value::Null),
    )
}

fn every_route() -> Vec<(&'static str, &'static str, Option<Value>)> {
    vec![
        ("GET", "/v1/dev/tickets?limit=20", None),
        ("POST", "/v1/dev/tickets/draft", Some(json!({"text": "x"}))),
        (
            "POST",
            "/v1/dev/tickets",
            Some(json!({"client_id": CLIENT_ID, "title": "t", "description": "d", "kind": "Bug"})),
        ),
        ("GET", "/v1/dev/costs?days=30", None),
    ]
}

// ---------- databases ----------

fn admin_url() -> String {
    std::env::var("GYMBRO_TEST_ADMIN_URL")
        .unwrap_or_else(|_| "postgres://claude:claude@localhost:5432/postgres".into())
}

fn db_url(db: &str) -> String {
    let base = admin_url();
    format!("{}/{db}", &base[..base.rfind('/').unwrap()])
}

fn skip_db() -> bool {
    std::env::var("GYMBRO_SKIP_DB_TESTS").is_ok_and(|v| v == "1")
}

const TEMPLATE: &str = "gym_w2s5_api_tpl";
static TEMPLATE_READY: tokio::sync::OnceCell<()> = tokio::sync::OnceCell::const_new();
/// CREATE DATABASE from one template is done one at a time.
static CREATING: tokio::sync::Mutex<()> = tokio::sync::Mutex::const_new(());

async fn exec(pool: &sqlx::PgPool, sql: String) {
    sqlx::raw_sql(sqlx::AssertSqlSafe(sql))
        .execute(pool)
        .await
        .unwrap();
}

/// Auth stand-in, every migration in number order (as db-test.sh), then an owner, a developer
/// and a person with no role, each with a profile.
async fn build_template() {
    let admin = gymbro_db::connect(&admin_url(), 1)
        .await
        .expect("local Postgres must run (or set GYMBRO_SKIP_DB_TESTS=1)");
    exec(
        &admin,
        format!("drop database if exists {TEMPLATE} with (force)"),
    )
    .await;
    exec(&admin, format!("create database {TEMPLATE}")).await;
    admin.close().await;

    let pool = gymbro_db::connect(&db_url(TEMPLATE), 1).await.unwrap();
    let supabase = concat!(env!("CARGO_MANIFEST_DIR"), "/../../../supabase");
    exec(
        &pool,
        std::fs::read_to_string(format!("{supabase}/tests/auth-stub.sql")).unwrap(),
    )
    .await;
    let mut files: Vec<(u64, std::path::PathBuf)> =
        std::fs::read_dir(format!("{supabase}/migrations"))
            .unwrap()
            .filter_map(|e| {
                let p = e.ok()?.path();
                let name = p.file_name()?.to_str()?.to_string();
                let n = name.split('_').next()?.parse().ok()?;
                name.ends_with(".sql").then_some((n, p))
            })
            .collect();
    files.sort();
    for (_, f) in files {
        let sql = std::fs::read_to_string(&f).unwrap();
        if let Err(e) = sqlx::raw_sql(sqlx::AssertSqlSafe(sql)).execute(&pool).await {
            panic!("migration {} failed: {e}", f.display());
        }
    }
    let mut setup = format!(
        "insert into auth.users (id, email) values ('{OWNER}', 'o@s5.local'), ('{DEV}', 'd@s5.local'), ('{PERSON}', 'p@s5.local');"
    );
    for (id, name) in [
        (OWNER, "Sfive Owner"),
        (DEV, "Sfive Dev"),
        (PERSON, "Sfive Person"),
    ] {
        setup.push_str(&format!(
            "begin;
             select set_config('request.jwt.claims', json_build_object('sub', '{id}', 'role', 'authenticated')::text, true);
             set local role authenticated;
             select public.create_profile('{name}');
             commit;"
        ));
    }
    setup.push_str(&format!(
        "begin;
         select set_config('app.owner_change', 'allow', true);
         insert into public.account_roles (user_id, role) values ('{OWNER}', 'owner');
         commit;
         insert into public.account_roles (user_id, role, granted_by) values ('{DEV}', 'developer', '{OWNER}');"
    ));
    exec(&pool, setup).await;
    pool.close().await;
}

/// A fresh copy of the template: `gym_w2s5_api_<name>`.
async fn fresh_db(name: &str) -> String {
    TEMPLATE_READY.get_or_init(build_template).await;
    let db = format!("gym_w2s5_api_{name}");
    let _one_at_a_time = CREATING.lock().await;
    let admin = gymbro_db::connect(&admin_url(), 1).await.unwrap();
    exec(&admin, format!("drop database if exists {db} with (force)")).await;
    exec(&admin, format!("create database {db} template {TEMPLATE}")).await;
    admin.close().await;
    db_url(&db)
}

// ---------- outside services ----------

async fn claude_answering(text: &str) -> MockServer {
    let server = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/v1/messages"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "model": "claude-sonnet-5-5",
            "content": [{"type": "text", "text": text}],
            "stop_reason": "end_turn",
            "usage": {"input_tokens": 300, "output_tokens": 120}
        })))
        .mount(&server)
        .await;
    server
}

fn file_body(text: &str, sha: &str) -> Value {
    json!({"sha": sha, "content": gymbro_clients::b64::encode(text.as_bytes())})
}

fn issue_body(number: u64, title: &str) -> Value {
    json!({
        "number": number,
        "html_url": format!("https://github.com/o/r/issues/{number}"),
        "title": title,
        "state": "open",
        "labels": []
    })
}

// ---------- guards ----------

#[tokio::test]
async fn real_router_refuses_aal1_on_every_route() {
    let a = api(NO_DB, Outside::default()).await;
    let token = a.token(DEV, "aal1");
    for (m, uri, body) in every_route() {
        let (status, b) = send(&a.real, req(m, uri, &token, body)).await;
        assert_eq!(status, StatusCode::FORBIDDEN, "{m} {uri}");
        assert_eq!(b["error"]["code"], "needs_two_factor", "{m} {uri}");
    }
}

#[tokio::test]
async fn real_router_refuses_a_person_with_no_role_at_aal2() {
    if skip_db() {
        return;
    }
    let url = fresh_db("real_guard").await;
    let a = api(&url, Outside::default()).await;
    let token = a.token(PERSON, "aal2");
    for (m, uri, body) in every_route() {
        let (status, b) = send(&a.real, req(m, uri, &token, body)).await;
        assert_eq!(status, StatusCode::FORBIDDEN, "{m} {uri}");
        assert_eq!(b["error"]["code"], "not_developer", "{m} {uri}");
    }
}

#[tokio::test]
async fn developer_routes_refuse_aal1_and_people_with_no_role() {
    if skip_db() {
        return;
    }
    let url = fresh_db("guard").await;
    let a = api(&url, Outside::default()).await;
    let no_token = Request::builder()
        .uri("/v1/dev/costs")
        .body(Body::empty())
        .unwrap();
    assert_eq!(send(&a.dev, no_token).await.0, StatusCode::UNAUTHORIZED);
    for (user, aal, code) in [
        (DEV, "aal1", "needs_two_factor"),
        (OWNER, "aal1", "needs_two_factor"),
        (PERSON, "aal2", "not_developer"),
    ] {
        let token = a.token(user, aal);
        for (m, uri, body) in every_route() {
            let (status, b) = send(&a.dev, req(m, uri, &token, body)).await;
            assert_eq!(status, StatusCode::FORBIDDEN, "{user} {aal} {m} {uri}");
            assert_eq!(b["error"]["code"], code, "{user} {aal} {m} {uri}");
        }
    }
    // The owner counts as a developer.
    let (status, _) = send(
        &a.dev,
        req("GET", "/v1/dev/costs", &a.token(OWNER, "aal2"), None),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
}

// ---------- tickets list ----------

#[tokio::test]
async fn list_shows_newest_first_with_the_next_number() {
    if skip_db() {
        return;
    }
    let url = fresh_db("list").await;
    let admin = gymbro_db::connect(&url, 1).await.unwrap();
    exec(
        &admin,
        format!(
            "insert into public.dev_tickets (number, title, kind, status, attached_screen, created_by, github_issue, created_at) values
               ('GYM-300', 'Older', 'bug', 'done', null, '{DEV}', 11, now() - interval '2 days'),
               ('GYM-301', 'Newer', 'new_idea', 'open', 'Home', '{DEV}', 12, now() - interval '1 day'),
               ('GYM-302', 'Newest', null, 'in_progress', null, null, null, now());"
        ),
    )
    .await;
    admin.close().await;

    // Without GitHub: next number from the database.
    let a = api(&url, Outside::default()).await;
    let token = a.token(DEV, "aal2");
    let (status, b) = send(&a.dev, req("GET", "/v1/dev/tickets?limit=2", &token, None)).await;
    assert_eq!(status, StatusCode::OK, "{b}");
    assert_eq!(b["next_number"], 303);
    let t = b["tickets"].as_array().unwrap();
    assert_eq!(t.len(), 2);
    assert_eq!(t[0]["number"], 302);
    assert_eq!(t[0]["kind"], Value::Null);
    assert_eq!(t[0]["status"], "in_progress");
    assert_eq!(t[1]["number"], 301);
    assert_eq!(t[1]["title"], "Newer");
    assert_eq!(t[1]["kind"], "New idea");
    assert_eq!(t[1]["github_issue"], 12);
    assert_eq!(t[1]["attached_screen"], "Home");
    assert!(t[1]["created_at"].as_str().unwrap().ends_with('Z'));
    let (_, b) = send(&a.dev, req("GET", "/v1/dev/tickets", &token, None)).await;
    assert_eq!(b["tickets"].as_array().unwrap().len(), 3);
    let (status, b) = send(&a.dev, req("GET", "/v1/dev/tickets?limit=x", &token, None)).await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(b["error"]["code"], "bad_request");

    // With GitHub: the tickets file has higher numbers, so they win.
    let gh = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path(FILE_PATH))
        .respond_with(
            ResponseTemplate::new(200).set_body_json(file_body("GYM-207\nGYM-410.2\n", "s1")),
        )
        .mount(&gh)
        .await;
    let a = api(
        &url,
        Outside {
            github: Some(gh.uri()),
            ..Default::default()
        },
    )
    .await;
    let (_, b) = send(
        &a.dev,
        req("GET", "/v1/dev/tickets", &a.token(DEV, "aal2"), None),
    )
    .await;
    assert_eq!(b["next_number"], 411);
}

// ---------- draft ----------

#[tokio::test]
async fn draft_comes_from_claude_and_saves_nothing() {
    if skip_db() {
        return;
    }
    let url = fresh_db("draft").await;
    let claude = claude_answering(
        "```json\n{\"title\": \"Blue start button\", \"kind\": \"Change\", \"what_ryan_said\": \"Make start blue.\", \
         \"how_to_build\": \"Change the colour.\", \"how_it_is_tested\": \"Look at Home.\"}\n```",
    )
    .await;
    let a = api(
        &url,
        Outside {
            claude: Some(claude.uri()),
            ..Default::default()
        },
    )
    .await;
    let token = a.token(DEV, "aal2");
    let (status, b) = send(
        &a.dev,
        req(
            "POST",
            "/v1/dev/tickets/draft",
            &token,
            Some(json!({"text": "make the start button blue", "attached_screen": "Home"})),
        ),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{b}");
    assert_eq!(b["title"], "Blue start button");
    assert_eq!(b["kind"], "Change");
    assert_eq!(
        b["description"],
        "Make start blue.\n\nHow to build it\nChange the colour.\n\nHow it is tested\nLook at Home."
    );
    let sent: Value =
        serde_json::from_slice(&claude.received_requests().await.unwrap()[0].body).unwrap();
    let prompt = sent["messages"][0]["content"].as_str().unwrap();
    assert!(prompt.contains("make the start button blue") && prompt.contains("Home"));

    // A kind chosen in the form wins over Claude's guess.
    let (_, b) = send(
        &a.dev,
        req(
            "POST",
            "/v1/dev/tickets/draft",
            &token,
            Some(json!({"text": "it crashes", "kind": "Bug"})),
        ),
    )
    .await;
    assert_eq!(b["kind"], "Bug");

    for bad in [
        json!({"text": "   "}),
        json!({"text": "x".repeat(4001)}),
        json!({"text": "x", "kind": "feature"}),
        json!({"nope": 1}),
    ] {
        let (status, b) = send(
            &a.dev,
            req("POST", "/v1/dev/tickets/draft", &token, Some(bad)),
        )
        .await;
        assert_eq!(status, StatusCode::BAD_REQUEST);
        assert_eq!(b["error"]["code"], "bad_request");
    }

    let admin = gymbro_db::connect(&url, 1).await.unwrap();
    let rows: i64 = sqlx::query_scalar("select count(*) from public.dev_tickets")
        .fetch_one(&admin)
        .await
        .unwrap();
    assert_eq!(rows, 0, "a draft saves nothing");
    admin.close().await;
}

#[tokio::test]
async fn draft_without_claude_or_with_a_bad_answer_is_503() {
    if skip_db() {
        return;
    }
    let url = fresh_db("draft_503").await;
    let a = api(&url, Outside::default()).await;
    let body = json!({"text": "make it blue"});
    let token = a.token(DEV, "aal2");
    let (status, b) = send(
        &a.dev,
        req("POST", "/v1/dev/tickets/draft", &token, Some(body.clone())),
    )
    .await;
    assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE);
    assert_eq!(b["error"]["code"], "not_configured");

    let claude = claude_answering("Sorry, I cannot help with that.").await;
    let a = api(
        &url,
        Outside {
            claude: Some(claude.uri()),
            ..Default::default()
        },
    )
    .await;
    let (status, b) = send(
        &a.dev,
        req(
            "POST",
            "/v1/dev/tickets/draft",
            &a.token(DEV, "aal2"),
            Some(body),
        ),
    )
    .await;
    assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE);
    assert_eq!(b["error"]["code"], "unavailable");
}

// ---------- create ----------

fn create_body(client_id: &str) -> Value {
    json!({
        "client_id": client_id,
        "title": "Blue start button",
        "description": "Make start blue.\n\nHow to build it\nChange the colour.\n\nHow it is tested\nLook at Home.",
        "kind": "Change",
        "attached_screen": "Home"
    })
}

#[tokio::test]
async fn create_retries_a_sha_conflict_then_saves_the_row() {
    if skip_db() {
        return;
    }
    let url = fresh_db("create").await;
    let gh = MockServer::start().await;
    // The first read sees GYM-500; someone else writes GYM-501 before our write lands.
    Mock::given(method("GET"))
        .and(path(FILE_PATH))
        .respond_with(
            ResponseTemplate::new(200).set_body_json(file_body("### GYM-500: a\n", "sha-a")),
        )
        .up_to_n_times(1)
        .with_priority(1)
        .mount(&gh)
        .await;
    Mock::given(method("GET"))
        .and(path(FILE_PATH))
        .respond_with(
            ResponseTemplate::new(200)
                .set_body_json(file_body("### GYM-500: a\n### GYM-501: b\n", "sha-b")),
        )
        .mount(&gh)
        .await;
    Mock::given(method("PUT"))
        .and(path(FILE_PATH))
        .and(body_partial_json(json!({"sha": "sha-a"})))
        .respond_with(ResponseTemplate::new(409))
        .expect(1)
        .mount(&gh)
        .await;
    Mock::given(method("PUT"))
        .and(path(FILE_PATH))
        .and(body_partial_json(json!({"sha": "sha-b"})))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({})))
        .expect(1)
        .mount(&gh)
        .await;
    Mock::given(method("POST"))
        .and(path(ISSUES_PATH))
        .and(body_partial_json(
            json!({"title": "GYM-502: Blue start button"}),
        ))
        .respond_with(
            ResponseTemplate::new(201).set_body_json(issue_body(77, "GYM-502: Blue start button")),
        )
        .expect(1)
        .mount(&gh)
        .await;
    let a = api(
        &url,
        Outside {
            github: Some(gh.uri()),
            ..Default::default()
        },
    )
    .await;
    let (status, b) = send(
        &a.dev,
        req(
            "POST",
            "/v1/dev/tickets",
            &a.token(DEV, "aal2"),
            Some(create_body(CLIENT_ID)),
        ),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{b}");
    assert_eq!(
        b,
        json!({"number": 502, "github_issue": 77, "url": "https://github.com/o/r/issues/77"})
    );

    // The file entry carries the split description and who sent it.
    let puts: Vec<Value> = gh
        .received_requests()
        .await
        .unwrap()
        .iter()
        .filter(|r| r.method.as_str() == "PUT")
        .map(|r| serde_json::from_slice(&r.body).unwrap())
        .collect();
    let written = String::from_utf8(
        gymbro_clients::b64::decode(puts.last().unwrap()["content"].as_str().unwrap()).unwrap(),
    )
    .unwrap();
    assert!(written.contains("### GYM-502: Blue start button"));
    assert!(written.contains("**Sent by:** Sfive Dev#"));
    assert!(written.contains("**Screen:** Home"));
    assert!(written.contains("**How to build it**\nChange the colour."));

    let admin = gymbro_db::connect(&url, 1).await.unwrap();
    let row: (String, String, String, Option<String>, Option<i32>, Option<String>, String) = sqlx::query_as(
        "select number, title, kind, attached_screen, github_issue, github_url, created_by::text from public.dev_tickets where client_id = $1::uuid",
    )
    .bind(CLIENT_ID)
    .fetch_one(&admin)
    .await
    .unwrap();
    assert_eq!(
        row,
        (
            "GYM-502".into(),
            "Blue start button".into(),
            "change".into(),
            Some("Home".into()),
            Some(77),
            Some("https://github.com/o/r/issues/77".into()),
            DEV.into()
        )
    );
    admin.close().await;
}

#[tokio::test]
async fn the_same_client_id_makes_one_issue_even_at_once() {
    if skip_db() {
        return;
    }
    let url = fresh_db("create_once").await;
    let gh = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path(FILE_PATH))
        .respond_with(ResponseTemplate::new(200).set_body_json(file_body("GYM-600\n", "sha-1")))
        .mount(&gh)
        .await;
    Mock::given(method("PUT"))
        .and(path(FILE_PATH))
        .respond_with(
            ResponseTemplate::new(200)
                .set_body_json(json!({}))
                .set_delay(Duration::from_millis(300)),
        )
        .expect(1)
        .mount(&gh)
        .await;
    Mock::given(method("POST"))
        .and(path(ISSUES_PATH))
        .respond_with(
            ResponseTemplate::new(201).set_body_json(issue_body(90, "GYM-601: Blue start button")),
        )
        .expect(1)
        .mount(&gh)
        .await;
    let a = api(
        &url,
        Outside {
            github: Some(gh.uri()),
            ..Default::default()
        },
    )
    .await;
    let token = a.token(DEV, "aal2");
    let one = send(
        &a.dev,
        req(
            "POST",
            "/v1/dev/tickets",
            &token,
            Some(create_body(CLIENT_ID)),
        ),
    );
    let two = send(
        &a.dev,
        req(
            "POST",
            "/v1/dev/tickets",
            &token,
            Some(create_body(CLIENT_ID)),
        ),
    );
    let ((s1, b1), (s2, b2)) = tokio::join!(one, two);
    assert_eq!((s1, s2), (StatusCode::OK, StatusCode::OK), "{b1} {b2}");
    let want =
        json!({"number": 601, "github_issue": 90, "url": "https://github.com/o/r/issues/90"});
    assert_eq!(b1, want);
    assert_eq!(b2, want);
    // A later resend too.
    let (s3, b3) = send(
        &a.dev,
        req(
            "POST",
            "/v1/dev/tickets",
            &token,
            Some(create_body(CLIENT_ID)),
        ),
    )
    .await;
    assert_eq!((s3, b3), (StatusCode::OK, want));
}

#[tokio::test]
async fn create_checks_its_input_and_keeps_nothing_when_github_fails() {
    if skip_db() {
        return;
    }
    let url = fresh_db("create_bad").await;
    let gh = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path(FILE_PATH))
        .respond_with(ResponseTemplate::new(500))
        .mount(&gh)
        .await;
    let a = api(
        &url,
        Outside {
            github: Some(gh.uri()),
            ..Default::default()
        },
    )
    .await;
    let token = a.token(DEV, "aal2");
    let mut long_title = create_body(CLIENT_ID);
    long_title["title"] = json!("x".repeat(201));
    let mut bad_kind = create_body(CLIENT_ID);
    bad_kind["kind"] = json!("feature");
    for bad in [
        create_body("not-a-uuid"),
        long_title,
        bad_kind,
        json!({"title": "missing the rest"}),
    ] {
        let (status, b) = send(&a.dev, req("POST", "/v1/dev/tickets", &token, Some(bad))).await;
        assert_eq!(status, StatusCode::BAD_REQUEST, "{b}");
    }
    let (status, b) = send(
        &a.dev,
        req(
            "POST",
            "/v1/dev/tickets",
            &token,
            Some(create_body(CLIENT_ID)),
        ),
    )
    .await;
    assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE, "{b}");
    assert_eq!(b["error"]["code"], "unavailable");
    let admin = gymbro_db::connect(&url, 1).await.unwrap();
    let rows: i64 = sqlx::query_scalar("select count(*) from public.dev_tickets")
        .fetch_one(&admin)
        .await
        .unwrap();
    assert_eq!(rows, 0);
    admin.close().await;

    let a = api(&url, Outside::default()).await;
    let (status, b) = send(
        &a.dev,
        req(
            "POST",
            "/v1/dev/tickets",
            &a.token(DEV, "aal2"),
            Some(create_body(CLIENT_ID)),
        ),
    )
    .await;
    assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE);
    assert_eq!(b["error"]["code"], "not_configured");
}

// ---------- costs ----------

#[tokio::test]
async fn costs_sum_every_persons_coach_usage_by_day() {
    if skip_db() {
        return;
    }
    let url = fresh_db("costs").await;
    let admin = gymbro_db::connect(&url, 1).await.unwrap();
    exec(
        &admin,
        format!(
            "insert into public.coach_usage (user_id, day, messages, tokens_in, tokens_out, cost_cents) values
               ('{PERSON}', current_date, 3, 9000, 900, 2.7000),
               ('{DEV}', current_date, 1, 1000, 100, 0.3125),
               ('{PERSON}', current_date - 2, 2, 4000, 400, 1.2000),
               ('{PERSON}', current_date - 40, 9, 1, 1, 50.0000);"
        ),
    )
    .await;
    admin.close().await;
    let a = api(&url, Outside::default()).await;
    let token = a.token(DEV, "aal2");
    let (status, b) = send(&a.dev, req("GET", "/v1/dev/costs?days=30", &token, None)).await;
    assert_eq!(status, StatusCode::OK, "{b}");
    let days = b["days"].as_array().unwrap();
    assert_eq!(days.len(), 30, "every day in the range, empty ones too");
    let today = &days[29];
    assert_eq!(today["messages"], 4);
    assert_eq!(today["tokens_in"], 10000);
    assert_eq!(today["tokens_out"], 1000);
    assert_eq!(today["cost_cents"], 3.0125);
    assert_eq!(days[27]["messages"], 2);
    assert_eq!(days[28]["messages"], 0);
    assert_eq!(days[28]["cost_cents"], 0.0);
    assert!(days[0]["day"].as_str().unwrap() < today["day"].as_str().unwrap());
    assert_eq!(
        b["total_cents"], 4.2125,
        "the day 40 days ago is outside the range"
    );

    let (_, b) = send(&a.dev, req("GET", "/v1/dev/costs", &token, None)).await;
    assert_eq!(
        b["days"].as_array().unwrap().len(),
        30,
        "30 days by default"
    );
    let (_, b) = send(&a.dev, req("GET", "/v1/dev/costs?days=60", &token, None)).await;
    assert_eq!(b["total_cents"], 54.2125);
    let (status, _) = send(&a.dev, req("GET", "/v1/dev/costs?days=lots", &token, None)).await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
}

// ---------- create survives a timeout at GitHub (wave 3 fixes) ----------

fn marked_issue(number: u64, title: &str, client_id: &str) -> Value {
    let mut i = issue_body(number, title);
    i["body"] = json!(format!(
        "{title}\n\n{}\n",
        gymbro_clients::github::client_marker(client_id)
    ));
    i
}

async fn count(url: &str, sql: &str) -> i64 {
    let admin = gymbro_db::connect(url, 1).await.unwrap();
    let n: i64 = sqlx::query_scalar(sqlx::AssertSqlSafe(sql.to_string()))
        .fetch_one(&admin)
        .await
        .unwrap();
    admin.close().await;
    n
}

async fn backdate_reservation(url: &str, client_id: &str) {
    let admin = gymbro_db::connect(url, 1).await.unwrap();
    exec(
        &admin,
        format!(
            "update public.dev_ticket_creates set reserved_at = now() - interval '10 minutes' where client_id = '{client_id}'"
        ),
    )
    .await;
    admin.close().await;
}

#[tokio::test]
async fn a_timeout_after_github_made_the_issue_never_opens_a_second_one() {
    if skip_db() {
        return;
    }
    let url = fresh_db("create_timeout").await;
    let gh = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path(FILE_PATH))
        .respond_with(ResponseTemplate::new(200).set_body_json(file_body("GYM-700\n", "sha-1")))
        .mount(&gh)
        .await;
    Mock::given(method("PUT"))
        .and(path(FILE_PATH))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({})))
        .expect(1)
        .mount(&gh)
        .await;
    // GitHub makes the issue but answers after the route has given up.
    Mock::given(method("POST"))
        .and(path(ISSUES_PATH))
        .respond_with(
            ResponseTemplate::new(201)
                .set_body_json(marked_issue(95, "GYM-701: Blue start button", CLIENT_ID))
                .set_delay(Duration::from_millis(2500)),
        )
        .expect(1)
        .mount(&gh)
        .await;
    // The lookup a stale resend makes: the newest panel issues, with their bodies.
    Mock::given(method("GET"))
        .and(path(ISSUES_PATH))
        .and(wiremock::matchers::query_param("labels", "developer-panel"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!([
            marked_issue(
                96,
                "GYM-702: Someone else",
                "c5000000-0000-4000-8000-0000000000ff"
            ),
            marked_issue(95, "GYM-701: Blue start button", CLIENT_ID),
        ])))
        .expect(1)
        .mount(&gh)
        .await;
    let a = api(
        &url,
        Outside {
            github: Some(gh.uri()),
            ..Default::default()
        },
    )
    .await;
    let token = a.token(DEV, "aal2");
    let timed = a
        .dev
        .clone()
        .layer(tower_http::timeout::TimeoutLayer::with_status_code(
            StatusCode::SERVICE_UNAVAILABLE,
            Duration::from_secs(1),
        ));

    // 1. The first send times out while GitHub is still answering.
    let (status, _) = send(
        &timed,
        req(
            "POST",
            "/v1/dev/tickets",
            &token,
            Some(create_body(CLIENT_ID)),
        ),
    )
    .await;
    assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE);
    let pending = "select count(*) from public.dev_ticket_creates where github_issue is null";
    assert_eq!(count(&url, pending).await, 1, "the reservation was kept");
    assert_eq!(
        count(&url, "select count(*) from public.dev_tickets").await,
        0
    );
    // Let GitHub finish making the issue.
    tokio::time::sleep(Duration::from_millis(2000)).await;

    // 2. A resend at once: the reservation is fresh, so it waits, then says try again (no
    //    second issue).
    let (status, b) = send(
        &a.dev,
        req(
            "POST",
            "/v1/dev/tickets",
            &token,
            Some(create_body(CLIENT_ID)),
        ),
    )
    .await;
    assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE, "{b}");
    assert_eq!(b["error"]["code"], "unavailable");

    // 3. A resend after the takeover time finds the issue by its marker and saves the row.
    backdate_reservation(&url, CLIENT_ID).await;
    let want =
        json!({"number": 701, "github_issue": 95, "url": "https://github.com/o/r/issues/95"});
    let (status, b) = send(
        &a.dev,
        req(
            "POST",
            "/v1/dev/tickets",
            &token,
            Some(create_body(CLIENT_ID)),
        ),
    )
    .await;
    assert_eq!((status, b), (StatusCode::OK, want.clone()));
    assert_eq!(
        count(
            &url,
            &format!("select count(*) from public.dev_tickets where number = 'GYM-701' and github_issue = 95 and client_id = '{CLIENT_ID}'")
        )
        .await,
        1
    );
    // 4. Any later resend is answered from the row, without GitHub.
    let (status, b) = send(
        &a.dev,
        req(
            "POST",
            "/v1/dev/tickets",
            &token,
            Some(create_body(CLIENT_ID)),
        ),
    )
    .await;
    assert_eq!((status, b), (StatusCode::OK, want));
    // The issue was posted once, and the marker was in its body and in the file entry.
    let reqs = gh.received_requests().await.unwrap();
    let marker = gymbro_clients::github::client_marker(CLIENT_ID);
    let posts: Vec<Value> = reqs
        .iter()
        .filter(|r| r.method.as_str() == "POST")
        .map(|r| serde_json::from_slice(&r.body).unwrap())
        .collect();
    assert_eq!(posts.len(), 1);
    assert!(posts[0]["body"].as_str().unwrap().contains(&marker));
    let put: Value = reqs
        .iter()
        .find(|r| r.method.as_str() == "PUT")
        .map(|r| serde_json::from_slice(&r.body).unwrap())
        .unwrap();
    let written =
        String::from_utf8(gymbro_clients::b64::decode(put["content"].as_str().unwrap()).unwrap())
            .unwrap();
    assert!(written.contains(&format!("### GYM-701: Blue start button\n{marker}")));
}

#[tokio::test]
async fn a_stale_reservation_with_no_issue_reuses_its_file_entry() {
    if skip_db() {
        return;
    }
    let url = fresh_db("create_stale").await;
    let marker = gymbro_clients::github::client_marker(CLIENT_ID);
    let gh = MockServer::start().await;
    // An earlier try wrote the file entry (GYM-800) and then never reached the issue.
    Mock::given(method("GET"))
        .and(path(FILE_PATH))
        .respond_with(ResponseTemplate::new(200).set_body_json(file_body(
            &format!("### GYM-799: a\n### GYM-800: Blue start button\n{marker}\n"),
            "sha-1",
        )))
        .mount(&gh)
        .await;
    Mock::given(method("PUT"))
        .and(path(FILE_PATH))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({})))
        .expect(0)
        .mount(&gh)
        .await;
    Mock::given(method("GET"))
        .and(path(ISSUES_PATH))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!([])))
        .expect(1)
        .mount(&gh)
        .await;
    Mock::given(method("POST"))
        .and(path(ISSUES_PATH))
        .and(body_partial_json(
            json!({"title": "GYM-800: Blue start button"}),
        ))
        .respond_with(ResponseTemplate::new(201).set_body_json(marked_issue(
            97,
            "GYM-800: Blue start button",
            CLIENT_ID,
        )))
        .expect(1)
        .mount(&gh)
        .await;
    let admin = gymbro_db::connect(&url, 1).await.unwrap();
    exec(
        &admin,
        format!(
            "insert into public.dev_ticket_creates (client_id, created_by, reserved_at) values ('{CLIENT_ID}', '{DEV}', now() - interval '10 minutes')"
        ),
    )
    .await;
    admin.close().await;
    let a = api(
        &url,
        Outside {
            github: Some(gh.uri()),
            ..Default::default()
        },
    )
    .await;
    let (status, b) = send(
        &a.dev,
        req(
            "POST",
            "/v1/dev/tickets",
            &a.token(DEV, "aal2"),
            Some(create_body(CLIENT_ID)),
        ),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{b}");
    assert_eq!(
        b,
        json!({"number": 800, "github_issue": 97, "url": "https://github.com/o/r/issues/97"})
    );
    assert_eq!(
        count(
            &url,
            &format!("select count(*) from public.dev_ticket_creates where client_id = '{CLIENT_ID}' and attempts = 2 and github_issue = 97 and finished_at is not null")
        )
        .await,
        1
    );
}

#[tokio::test]
async fn a_github_error_lets_the_next_resend_look_up_at_once() {
    if skip_db() {
        return;
    }
    let url = fresh_db("create_err").await;
    let gh = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path(FILE_PATH))
        .respond_with(ResponseTemplate::new(200).set_body_json(file_body("GYM-900\n", "sha-1")))
        .mount(&gh)
        .await;
    Mock::given(method("PUT"))
        .and(path(FILE_PATH))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({})))
        .mount(&gh)
        .await;
    Mock::given(method("POST"))
        .and(path(ISSUES_PATH))
        .respond_with(ResponseTemplate::new(502))
        .up_to_n_times(1)
        .with_priority(1)
        .mount(&gh)
        .await;
    Mock::given(method("POST"))
        .and(path(ISSUES_PATH))
        .respond_with(ResponseTemplate::new(201).set_body_json(marked_issue(
            98,
            "GYM-901: Blue start button",
            CLIENT_ID,
        )))
        .mount(&gh)
        .await;
    Mock::given(method("GET"))
        .and(path(ISSUES_PATH))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!([])))
        .expect(1)
        .mount(&gh)
        .await;
    let a = api(
        &url,
        Outside {
            github: Some(gh.uri()),
            ..Default::default()
        },
    )
    .await;
    let token = a.token(DEV, "aal2");
    let (status, _) = send(
        &a.dev,
        req(
            "POST",
            "/v1/dev/tickets",
            &token,
            Some(create_body(CLIENT_ID)),
        ),
    )
    .await;
    assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE);
    let started = std::time::Instant::now();
    let (status, b) = send(
        &a.dev,
        req(
            "POST",
            "/v1/dev/tickets",
            &token,
            Some(create_body(CLIENT_ID)),
        ),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{b}");
    assert_eq!(b["github_issue"], 98);
    assert!(
        started.elapsed() < Duration::from_secs(3),
        "no wait for the takeover time"
    );
}
