//! The api end to end in memory: a stand-in JWKS address (wiremock) with keys made for the
//! test, and for the account delete tests the local PostgreSQL 16 with the auth stand-in.

use std::sync::Arc;

use axum::body::Body;
use axum::http::{header, Request, StatusCode};
use axum::Router;
use gymbro_api::{router, AppState};
use gymbro_auth::testing::{jwks_json, now, supabase_claims, TestKey};
use gymbro_auth::{Verifier, VerifierConfig};
use serde_json::{json, Value};
use tower::ServiceExt;
use wiremock::matchers::{method, path};
use wiremock::{Mock, MockServer, ResponseTemplate};

const USER: &str = "33333333-3333-4333-8333-333333333333";
const OTHER: &str = "44444444-4444-4444-8444-444444444444";
const JWKS_PATH: &str = "/auth/v1/.well-known/jwks.json";
/// Nothing listens here: routes that must not touch the database prove it by still working.
const NO_DB: &str = "postgres://nobody:nothing@127.0.0.1:1/none";

struct Api {
    app: Router,
    key: TestKey,
    issuer: String,
    _server: MockServer,
}

async fn api_with_db(db_url: &str) -> Api {
    let key = TestKey::es256("test-es256");
    let server = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path(JWKS_PATH))
        .respond_with(ResponseTemplate::new(200).set_body_json(jwks_json(&[&key])))
        .mount(&server)
        .await;
    let issuer = format!("{}/auth/v1", server.uri());
    let verifier = Verifier::new(VerifierConfig::new(
        format!("{}{JWKS_PATH}", server.uri()),
        &issuer,
        "authenticated",
    ))
    .unwrap();
    let db = gymbro_db::connect_lazy(db_url, 2).unwrap();
    let app = router(
        AppState {
            verifier: Arc::new(verifier),
            db,
        },
        &["https://app.example.com".to_string()],
    );
    Api {
        app,
        key,
        issuer,
        _server: server,
    }
}

async fn api() -> Api {
    api_with_db(NO_DB).await
}

async fn send(app: &Router, req: Request<Body>) -> (StatusCode, axum::http::HeaderMap, Value) {
    let resp = app.clone().oneshot(req).await.unwrap();
    let status = resp.status();
    let headers = resp.headers().clone();
    let bytes = axum::body::to_bytes(resp.into_body(), 1 << 20)
        .await
        .unwrap();
    let body = if bytes.is_empty() {
        Value::Null
    } else {
        serde_json::from_slice(&bytes).unwrap_or(Value::Null)
    };
    (status, headers, body)
}

fn get(uri: &str, token: Option<&str>) -> Request<Body> {
    let mut b = Request::get(uri);
    if let Some(t) = token {
        b = b.header(header::AUTHORIZATION, format!("Bearer {t}"));
    }
    b.body(Body::empty()).unwrap()
}

fn delete_account(token: Option<&str>, body: Option<Value>) -> Request<Body> {
    let mut b = Request::delete("/v1/account");
    if let Some(t) = token {
        b = b.header(header::AUTHORIZATION, format!("Bearer {t}"));
    }
    match body {
        Some(v) => b
            .header(header::CONTENT_TYPE, "application/json")
            .body(Body::from(v.to_string()))
            .unwrap(),
        None => b.body(Body::empty()).unwrap(),
    }
}

#[tokio::test]
async fn health_answers_without_a_token_or_a_database() {
    let a = api().await;
    let (status, headers, body) = send(&a.app, get("/health", None)).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["status"], "ok");
    assert!(headers.contains_key("x-request-id"));
}

#[tokio::test]
async fn me_returns_the_signed_in_user() {
    let a = api().await;
    let token = a.key.sign(&supabase_claims(&a.issuer, USER));
    let (status, _, body) = send(&a.app, get("/v1/me", Some(&token))).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["id"], USER);
    assert_eq!(body["email"], "tester@example.com");
    assert_eq!(body["role"], "authenticated");
}

#[tokio::test]
async fn me_refuses_missing_forged_expired_and_wrong_tokens() {
    let a = api().await;
    let forger = TestKey::es256("test-es256");
    let mut expired = supabase_claims(&a.issuer, USER);
    expired["exp"] = json!(now() - 120);
    let mut wrong_aud = supabase_claims(&a.issuer, USER);
    wrong_aud["aud"] = json!("someone-else");

    let cases: Vec<(&str, Option<String>)> = vec![
        ("no token", None),
        ("not a jwt", Some("hello".into())),
        (
            "forged",
            Some(forger.sign(&supabase_claims(&a.issuer, USER))),
        ),
        ("expired", Some(a.key.sign(&expired))),
        (
            "wrong issuer",
            Some(
                a.key
                    .sign(&supabase_claims("https://evil.example.com/auth/v1", USER)),
            ),
        ),
        ("wrong audience", Some(a.key.sign(&wrong_aud))),
    ];
    for (name, token) in cases {
        let (status, headers, body) = send(&a.app, get("/v1/me", token.as_deref())).await;
        assert_eq!(status, StatusCode::UNAUTHORIZED, "{name}");
        assert_eq!(body["error"]["code"], "unauthorized", "{name}");
        assert!(headers.get(header::WWW_AUTHENTICATE).is_some(), "{name}");
        // The reason is never told to the caller.
        assert_eq!(
            body["error"]["message"], "Sign in again to continue.",
            "{name}"
        );
    }
    // A Basic header is not a bearer token.
    let req = Request::get("/v1/me")
        .header(header::AUTHORIZATION, "Basic dXNlcjpwdw==")
        .body(Body::empty())
        .unwrap();
    assert_eq!(send(&a.app, req).await.0, StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn keys_unavailable_is_503_not_401() {
    let server = MockServer::start().await;
    Mock::given(method("GET"))
        .respond_with(ResponseTemplate::new(500))
        .mount(&server)
        .await;
    let issuer = format!("{}/auth/v1", server.uri());
    let verifier = Verifier::new(VerifierConfig::new(
        format!("{}{JWKS_PATH}", server.uri()),
        &issuer,
        "authenticated",
    ))
    .unwrap();
    let app = router(
        AppState {
            verifier: Arc::new(verifier),
            db: gymbro_db::connect_lazy(NO_DB, 1).unwrap(),
        },
        &[],
    );
    let key = TestKey::es256("k");
    let (status, _, body) = send(
        &app,
        get("/v1/me", Some(&key.sign(&supabase_claims(&issuer, USER)))),
    )
    .await;
    assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE);
    assert_eq!(body["error"]["code"], "unavailable");
}

#[tokio::test]
async fn cors_allows_only_the_listed_web_origin() {
    let a = api().await;
    let preflight = |origin: &str| {
        Request::builder()
            .method("OPTIONS")
            .uri("/v1/me")
            .header(header::ORIGIN, origin)
            .header(header::ACCESS_CONTROL_REQUEST_METHOD, "GET")
            .header(header::ACCESS_CONTROL_REQUEST_HEADERS, "authorization")
            .body(Body::empty())
            .unwrap()
    };
    let (_, h, _) = send(&a.app, preflight("https://app.example.com")).await;
    assert_eq!(
        h.get(header::ACCESS_CONTROL_ALLOW_ORIGIN).unwrap(),
        "https://app.example.com"
    );
    let (_, h, _) = send(&a.app, preflight("https://evil.example.com")).await;
    assert!(h.get(header::ACCESS_CONTROL_ALLOW_ORIGIN).is_none());
}

#[tokio::test]
async fn delete_account_needs_a_token_and_the_confirm_flag() {
    let a = api().await;
    assert_eq!(
        send(&a.app, delete_account(None, Some(json!({"confirm": true}))))
            .await
            .0,
        StatusCode::UNAUTHORIZED
    );
    let token = a.key.sign(&supabase_claims(&a.issuer, USER));
    for body in [
        None,
        Some(json!({})),
        Some(json!({"confirm": false})),
        Some(json!({"confirm": "yes"})),
    ] {
        let (status, _, b) = send(&a.app, delete_account(Some(&token), body.clone())).await;
        assert!(
            status == StatusCode::BAD_REQUEST || status == StatusCode::UNPROCESSABLE_ENTITY,
            "{body:?} gave {status} {b}"
        );
    }
}

// Database backed tests (local PostgreSQL 16; GYMBRO_SKIP_DB_TESTS=1 skips them).

fn admin_url() -> String {
    std::env::var("GYMBRO_TEST_ADMIN_URL")
        .unwrap_or_else(|_| "postgres://claude:claude@localhost:5432/postgres".into())
}

fn skip_db() -> bool {
    std::env::var("GYMBRO_SKIP_DB_TESTS").is_ok_and(|v| v == "1")
}

/// A fresh database `gym_v5_api_<name>` with the auth stand-in, two users and one private table.
async fn fresh_db(name: &str) -> String {
    let db = format!("gym_v5_api_{name}");
    let admin = gymbro_db::connect(&admin_url(), 1)
        .await
        .expect("local Postgres must run (or set GYMBRO_SKIP_DB_TESTS=1)");
    sqlx::raw_sql(sqlx::AssertSqlSafe(format!(
        "drop database if exists {db} with (force)"
    )))
    .execute(&admin)
    .await
    .unwrap();
    sqlx::raw_sql(sqlx::AssertSqlSafe(format!("create database {db}")))
        .execute(&admin)
        .await
        .unwrap();
    admin.close().await;
    let base = admin_url();
    let url = format!("{}/{db}", &base[..base.rfind('/').unwrap()]);
    let pool = gymbro_db::connect(&url, 1).await.unwrap();
    let stub = std::fs::read_to_string(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../../../supabase/tests/auth-stub.sql"
    ))
    .unwrap();
    sqlx::raw_sql(sqlx::AssertSqlSafe(stub))
        .execute(&pool)
        .await
        .unwrap();
    sqlx::raw_sql(sqlx::AssertSqlSafe(format!(
        "insert into auth.users (id, email) values ('{USER}', 'me@example.com'), ('{OTHER}', 'other@example.com');
         create table public.notes (id serial primary key, user_id uuid not null references auth.users(id) on delete cascade, body text not null);
         alter table public.notes enable row level security;
         -- Each person reads and changes only their own notes.
         create policy notes_own on public.notes for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
         grant select, insert, update, delete on public.notes to authenticated;
         insert into public.notes (user_id, body) values ('{USER}', 'mine'), ('{OTHER}', 'theirs');"
    )))
    .execute(&pool)
    .await
    .unwrap();
    pool.close().await;
    url
}

#[tokio::test]
async fn delete_account_is_501_until_the_database_function_exists() {
    if skip_db() {
        return;
    }
    let url = fresh_db("missing").await;
    let a = api_with_db(&url).await;
    let token = a.key.sign(&supabase_claims(&a.issuer, USER));
    let (status, _, body) = send(
        &a.app,
        delete_account(Some(&token), Some(json!({"confirm": true}))),
    )
    .await;
    assert_eq!(status, StatusCode::NOT_IMPLEMENTED);
    assert_eq!(body["error"]["code"], "not_implemented");
}

#[tokio::test]
async fn delete_account_removes_only_the_callers_data() {
    if skip_db() {
        return;
    }
    let url = fresh_db("works").await;
    let pool = gymbro_db::connect(&url, 1).await.unwrap();
    // Test stand-in for stream 1's function: no arguments, acts on auth.uid().
    sqlx::raw_sql(
        "create function public.delete_account() returns void language plpgsql security definer set search_path = '' as $$
         begin
           if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
           delete from auth.users where id = auth.uid();
         end $$;
         revoke execute on function public.delete_account() from public;
         grant execute on function public.delete_account() to authenticated;",
    )
    .execute(&pool)
    .await
    .unwrap();

    let a = api_with_db(&url).await;
    let token = a.key.sign(&supabase_claims(&a.issuer, USER));
    let (status, _, body) = send(
        &a.app,
        delete_account(Some(&token), Some(json!({"confirm": true}))),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    assert_eq!(body["deleted"], true);

    let users: Vec<String> = sqlx::query_scalar("select email from auth.users")
        .fetch_all(&pool)
        .await
        .unwrap();
    assert_eq!(users, vec!["other@example.com".to_string()]);
    let notes: Vec<String> = sqlx::query_scalar("select body from public.notes")
        .fetch_all(&pool)
        .await
        .unwrap();
    assert_eq!(notes, vec!["theirs".to_string()]);

    // A forged token naming the other user is refused before the database is touched.
    let forger = TestKey::es256("test-es256");
    let forged = forger.sign(&supabase_claims(&a.issuer, OTHER));
    assert_eq!(
        send(
            &a.app,
            delete_account(Some(&forged), Some(json!({"confirm": true})))
        )
        .await
        .0,
        StatusCode::UNAUTHORIZED
    );
    let users: i64 = sqlx::query_scalar("select count(*) from auth.users")
        .fetch_one(&pool)
        .await
        .unwrap();
    assert_eq!(users, 1);
}
