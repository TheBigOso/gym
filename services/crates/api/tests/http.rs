//! The api end to end in memory: a stand-in JWKS address (wiremock) with keys made for the
//! test, and for the account delete tests the local PostgreSQL 16 with the auth stand-in.

use std::sync::Arc;

use axum::body::Body;
use axum::http::{header, Request, StatusCode};
use axum::Router;
use gymbro_api::{router, AppState, StorageCleaner};
use gymbro_auth::testing::{jwks_json, now, supabase_claims, TestKey};
use gymbro_auth::{Verifier, VerifierConfig};
use serde_json::{json, Value};
use tower::ServiceExt;
use wiremock::matchers::{body_json, header as has_header, method, path};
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
    /// Serves the JWKS, and the Storage API for the account delete tests.
    server: MockServer,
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
        AppState::new(
            Arc::new(verifier),
            db,
            StorageCleaner::new(&server.uri(), Some("sb_secret_test".into())),
        ),
        &["https://app.example.com".to_string()],
    );
    Api {
        app,
        key,
        issuer,
        server,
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
        AppState::new(
            Arc::new(verifier),
            gymbro_db::connect_lazy(NO_DB, 1).unwrap(),
            StorageCleaner::new(&server.uri(), None),
        ),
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

/// Test stand-in shaped like the real `public.delete_account()` (9070): no arguments, acts on
/// auth.uid(), refuses the owner with hint owner_protected, deletes the person's rows but NOT the
/// login, and reports the Storage files the service must delete.
const DELETE_FN: &str = "
create table public.owner_flag (user_id uuid primary key);
create function public.delete_account() returns jsonb language plpgsql security definer set search_path = '' as $$
declare files jsonb;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if exists (select 1 from public.owner_flag where user_id = auth.uid()) then
    raise exception 'The owner account cannot be deleted from the app.' using hint = 'owner_protected';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('bucket', 'progress-photos', 'path', auth.uid()::text || '/' || n.body || '.jpg')), '[]'::jsonb)
    into files from public.notes n where n.user_id = auth.uid();
  delete from public.notes where user_id = auth.uid();
  return jsonb_build_object('account', auth.uid(), 'deleted', jsonb_build_object('public.notes.user_id', 1), 'storage_files', files);
end $$;
revoke execute on function public.delete_account() from public;
grant execute on function public.delete_account() to authenticated;
-- Migration 10400: the service deletes the login through this function (same body).
create schema if not exists private;
create function private.delete_login(target uuid) returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if target is null or target is distinct from auth.uid() then raise exception 'not yours' using errcode = '42501'; end if;
  delete from auth.users where id = target;
  get diagnostics n = row_count;
  return n;
end $$;";

async fn emails(pool: &sqlx::PgPool) -> Vec<String> {
    sqlx::query_scalar("select email from auth.users order by email")
        .fetch_all(pool)
        .await
        .unwrap()
}

async fn note_bodies(pool: &sqlx::PgPool) -> Vec<String> {
    sqlx::query_scalar("select body from public.notes order by body")
        .fetch_all(pool)
        .await
        .unwrap()
}

#[tokio::test]
async fn delete_account_removes_the_rows_the_files_and_the_login() {
    if skip_db() {
        return;
    }
    let url = fresh_db("works").await;
    let pool = gymbro_db::connect(&url, 1).await.unwrap();
    sqlx::raw_sql(DELETE_FN).execute(&pool).await.unwrap();

    let a = api_with_db(&url).await;
    Mock::given(method("DELETE"))
        .and(path("/storage/v1/object/progress-photos"))
        .and(has_header("apikey", "sb_secret_test"))
        .and(has_header("authorization", "Bearer sb_secret_test"))
        .and(body_json(json!({"prefixes": [format!("{USER}/mine.jpg")]})))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!([])))
        .expect(1)
        .mount(&a.server)
        .await;
    let token = a.key.sign(&supabase_claims(&a.issuer, USER));
    let (status, _, body) = send(
        &a.app,
        delete_account(Some(&token), Some(json!({"confirm": true}))),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    assert_eq!(body["deleted"], true);

    // The login is gone too (the real function leaves it to the service), the other person stays.
    assert_eq!(emails(&pool).await, vec!["other@example.com".to_string()]);
    assert_eq!(note_bodies(&pool).await, vec!["theirs".to_string()]);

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
    assert_eq!(emails(&pool).await.len(), 1);
}

#[tokio::test]
async fn delete_account_keeps_everything_when_storage_fails() {
    if skip_db() {
        return;
    }
    let url = fresh_db("storagefail").await;
    let pool = gymbro_db::connect(&url, 1).await.unwrap();
    sqlx::raw_sql(DELETE_FN).execute(&pool).await.unwrap();

    let a = api_with_db(&url).await;
    Mock::given(method("DELETE"))
        .and(path("/storage/v1/object/progress-photos"))
        .respond_with(ResponseTemplate::new(500))
        .mount(&a.server)
        .await;
    let token = a.key.sign(&supabase_claims(&a.issuer, USER));
    let (status, _, body) = send(
        &a.app,
        delete_account(Some(&token), Some(json!({"confirm": true}))),
    )
    .await;
    assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE, "{body}");
    // Nothing was committed: the person can try again and nothing is half deleted.
    assert_eq!(emails(&pool).await.len(), 2);
    assert_eq!(
        note_bodies(&pool).await,
        vec!["mine".to_string(), "theirs".to_string()]
    );
}

#[tokio::test]
async fn delete_account_refuses_the_owner_with_403() {
    if skip_db() {
        return;
    }
    let url = fresh_db("owner").await;
    let pool = gymbro_db::connect(&url, 1).await.unwrap();
    sqlx::raw_sql(DELETE_FN).execute(&pool).await.unwrap();
    sqlx::raw_sql(sqlx::AssertSqlSafe(format!(
        "insert into public.owner_flag values ('{USER}')"
    )))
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
    assert_eq!(status, StatusCode::FORBIDDEN, "{body}");
    assert_eq!(body["error"]["code"], "owner_protected");
    assert_eq!(emails(&pool).await.len(), 2);
    assert_eq!(note_bodies(&pool).await.len(), 2);
}

fn post(uri: &str, token: Option<&str>, body: Value) -> Request<Body> {
    let mut b = Request::post(uri).header(header::CONTENT_TYPE, "application/json");
    if let Some(t) = token {
        b = b.header(header::AUTHORIZATION, format!("Bearer {t}"));
    }
    b.body(Body::from(body.to_string())).unwrap()
}

// Phase 0 contracts: every wave 2 path is routed, the signed-in ones need a token, and the
// developer ones need two-step sign in. Written so it still holds once the streams fill them.
#[tokio::test]
async fn wave_two_routes_exist_and_are_guarded() {
    let a = api().await;
    let aal1 = a.key.sign(&supabase_claims(&a.issuer, USER));
    let mut claims = supabase_claims(&a.issuer, USER);
    claims["aal"] = json!("aal2");
    let aal2 = a.key.sign(&claims);

    for uri in ["/v1/billing/refresh", "/v1/coach/messages"] {
        let (status, _, body) = send(&a.app, post(uri, None, json!({}))).await;
        assert_eq!(status, StatusCode::UNAUTHORIZED, "{uri} {body}");
        let (status, _, body) = send(&a.app, post(uri, Some(&aal1), json!({}))).await;
        assert!(
            status != StatusCode::NOT_FOUND && status != StatusCode::METHOD_NOT_ALLOWED,
            "{uri} not routed: {status}"
        );
        assert!(body["error"]["code"].is_string(), "{uri} {status} {body}");
    }

    let (status, _, body) = send(
        &a.app,
        post("/v1/webhooks/revenuecat", None, json!({"event": {}})),
    )
    .await;
    assert!(
        status.is_client_error() || status.is_server_error(),
        "webhook without auth gave {status}"
    );
    assert!(status != StatusCode::NOT_FOUND && status != StatusCode::METHOD_NOT_ALLOWED);
    assert!(body["error"]["code"].is_string(), "{body}");

    let dev: [(&str, &str); 4] = [
        ("GET", "/v1/dev/tickets?limit=20"),
        ("POST", "/v1/dev/tickets/draft"),
        ("POST", "/v1/dev/tickets"),
        ("GET", "/v1/dev/costs?days=30"),
    ];
    for (m, uri) in dev {
        let req = |token: Option<&str>| {
            if m == "GET" {
                get(uri, token)
            } else {
                post(uri, token, json!({}))
            }
        };
        assert_eq!(send(&a.app, req(None)).await.0, StatusCode::UNAUTHORIZED);
        let (status, _, body) = send(&a.app, req(Some(&aal1))).await;
        assert_eq!(status, StatusCode::FORBIDDEN, "{m} {uri} {body}");
        assert_eq!(body["error"]["code"], "needs_two_factor");
        // aal2 goes on to the developer check in the database (tests/two_factor.rs); with no
        // database reachable here it is refused with 503, never let through.
        let (status, _, body) = send(&a.app, req(Some(&aal2))).await;
        assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE, "{m} {uri} {body}");
    }
}

#[tokio::test]
async fn cors_allows_the_client_id_header() {
    let a = api().await;
    let req = Request::builder()
        .method("OPTIONS")
        .uri("/v1/coach/messages")
        .header(header::ORIGIN, "https://app.example.com")
        .header(header::ACCESS_CONTROL_REQUEST_METHOD, "POST")
        .header(
            header::ACCESS_CONTROL_REQUEST_HEADERS,
            "authorization,content-type,x-client-id",
        )
        .body(Body::empty())
        .unwrap();
    let (_, h, _) = send(&a.app, req).await;
    let allowed = h
        .get(header::ACCESS_CONTROL_ALLOW_HEADERS)
        .map(|v| v.to_str().unwrap().to_ascii_lowercase())
        .unwrap_or_default();
    assert!(allowed.contains("x-client-id"), "{allowed}");
}
