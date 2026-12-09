//! Two-step sign in and the developer check (stream s2): `TwoFactorDeveloper` lets a request
//! through only with an aal2 token for an account `public.dev_whoami()` calls a developer.
//! The database tests use the local PostgreSQL 16 with the auth stand-in and a test-only
//! stand-in of `public.dev_whoami()` (the real one comes in migration 10300, stream s5).

use std::sync::Arc;

use axum::body::Body;
use axum::http::{header, Request, StatusCode};
use axum::routing::get;
use axum::{Json, Router};
use gymbro_api::{router, AppState, StorageCleaner, TwoFactorDeveloper};
use gymbro_auth::testing::{jwks_json, supabase_claims, TestKey};
use gymbro_auth::{Verifier, VerifierConfig};
use serde_json::{json, Value};
use tower::ServiceExt;
use wiremock::matchers::{method, path};
use wiremock::{Mock, MockServer, ResponseTemplate};

const DEV: &str = "55555555-5555-4555-8555-555555555555";
const PLAIN: &str = "66666666-6666-4666-8666-666666666666";
const OWNER_ONLY: &str = "77777777-7777-4777-8777-777777777777";
const JWKS_PATH: &str = "/auth/v1/.well-known/jwks.json";
/// Nothing listens here.
const NO_DB: &str = "postgres://nobody:nothing@127.0.0.1:1/none";

struct Setup {
    state: AppState,
    key: TestKey,
    issuer: String,
    _server: MockServer,
}

async fn setup(db_url: &str) -> Setup {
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
    let state = AppState::new(
        Arc::new(verifier),
        gymbro_db::connect_lazy(db_url, 2).unwrap(),
        StorageCleaner::new(&server.uri(), None),
    );
    Setup {
        state,
        key,
        issuer,
        _server: server,
    }
}

impl Setup {
    fn token(&self, user: &str, aal: Option<&str>) -> String {
        let mut claims = supabase_claims(&self.issuer, user);
        match aal {
            Some(a) => claims["aal"] = json!(a),
            None => {
                claims.as_object_mut().unwrap().remove("aal");
            }
        }
        self.key.sign(&claims)
    }

    /// A router with one probe route behind the guard, so these tests do not depend on what the
    /// developer routes do once stream s5 fills them.
    fn probe(&self) -> Router {
        async fn whoami(TwoFactorDeveloper(user): TwoFactorDeveloper) -> Json<Value> {
            Json(json!({"id": user.user_id}))
        }
        Router::new()
            .route("/probe", get(whoami))
            .with_state(self.state.clone())
    }
}

async fn call(app: &Router, token: Option<&str>) -> (StatusCode, Value) {
    let mut b = Request::get("/probe");
    if let Some(t) = token {
        b = b.header(header::AUTHORIZATION, format!("Bearer {t}"));
    }
    let resp = app
        .clone()
        .oneshot(b.body(Body::empty()).unwrap())
        .await
        .unwrap();
    let status = resp.status();
    let bytes = axum::body::to_bytes(resp.into_body(), 1 << 20)
        .await
        .unwrap();
    (
        status,
        serde_json::from_slice(&bytes).unwrap_or(Value::Null),
    )
}

#[tokio::test]
async fn aal1_and_tokens_without_aal_need_two_factor_before_any_database_call() {
    // No database at all: an aal1 refusal must not depend on one.
    let s = setup(NO_DB).await;
    let app = s.probe();
    assert_eq!(call(&app, None).await.0, StatusCode::UNAUTHORIZED);
    for token in [
        s.token(DEV, Some("aal1")),
        s.token(DEV, None),
        s.token(DEV, Some("AAL2")),
    ] {
        let (status, body) = call(&app, Some(&token)).await;
        assert_eq!(status, StatusCode::FORBIDDEN, "{body}");
        assert_eq!(body["error"]["code"], "needs_two_factor");
        assert_eq!(
            body["error"]["message"],
            "Finish two-step sign in to continue."
        );
    }
}

#[tokio::test]
async fn aal2_without_a_reachable_database_is_never_let_through() {
    let s = setup(NO_DB).await;
    let (status, body) = call(&s.probe(), Some(&s.token(DEV, Some("aal2")))).await;
    assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE, "{body}");
    assert!(body.get("id").is_none());
}

#[tokio::test]
async fn health_serves_with_no_outside_keys() {
    let s = setup(NO_DB).await;
    assert!(s.state.coach.is_none() && s.state.claude.is_none());
    assert!(s.state.github.is_none() && s.state.revenuecat_auth.is_none());
    assert!(s.state.revenuecat_api.is_none());
    for err in [
        s.state.coach().err().unwrap(),
        s.state.github().err().unwrap(),
        s.state.revenuecat_api().err().unwrap(),
    ] {
        assert_eq!(err.0.status(), 503);
        assert_eq!(err.0.code(), "not_configured");
    }
    let app = router(s.state.clone(), &[]);
    let resp = app
        .oneshot(Request::get("/health").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(resp.status(), StatusCode::OK);
}

// Database backed tests (local PostgreSQL 16; GYMBRO_SKIP_DB_TESTS=1 skips them).

fn admin_url() -> String {
    std::env::var("GYMBRO_TEST_ADMIN_URL")
        .unwrap_or_else(|_| "postgres://claude:claude@localhost:5432/postgres".into())
}

fn skip_db() -> bool {
    std::env::var("GYMBRO_SKIP_DB_TESTS").is_ok_and(|v| v == "1")
}

/// Test-only stand-in shaped like stream s5's `public.dev_whoami()` (migration 10300): no
/// arguments, answers for auth.uid() only, security definer over a private table, execute for
/// authenticated only. Never applied to a real project.
const WHOAMI_STAND_IN: &str = "
create schema if not exists private;
create table private.test_roles (user_id uuid primary key, developer boolean not null, owner boolean not null);
create function public.dev_whoami() returns table (is_developer boolean, is_owner boolean)
language sql stable security definer set search_path = '' as $$
  select coalesce(r.developer, false), coalesce(r.owner, false)
  from (select auth.uid() as uid) me left join private.test_roles r on r.user_id = me.uid
$$;
revoke execute on function public.dev_whoami() from public, anon;
grant execute on function public.dev_whoami() to authenticated;";

/// A fresh database `gym_w2s2_<name>` with the auth stand-in and three users; with
/// `whoami` true also the dev_whoami stand-in, where DEV is a developer, PLAIN is not, and
/// OWNER_ONLY is the owner without the developer flag.
async fn fresh_db(name: &str, whoami: bool) -> String {
    let db = format!("gym_w2s2_{name}");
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
        "insert into auth.users (id, email) values ('{DEV}', 'dev@example.com'), \
         ('{PLAIN}', 'plain@example.com'), ('{OWNER_ONLY}', 'owner@example.com');"
    )))
    .execute(&pool)
    .await
    .unwrap();
    if whoami {
        sqlx::raw_sql(sqlx::AssertSqlSafe(format!(
            "{WHOAMI_STAND_IN}
             insert into private.test_roles values ('{DEV}', true, false), \
             ('{PLAIN}', false, false), ('{OWNER_ONLY}', false, true);"
        )))
        .execute(&pool)
        .await
        .unwrap();
    }
    pool.close().await;
    url
}

#[tokio::test]
async fn aal2_developer_passes_and_everyone_else_is_not_developer() {
    if skip_db() {
        return;
    }
    let url = fresh_db("roles", true).await;
    let s = setup(&url).await;
    let app = s.probe();

    let (status, body) = call(&app, Some(&s.token(DEV, Some("aal2")))).await;
    assert_eq!(status, StatusCode::OK, "{body}");
    assert_eq!(body["id"], DEV);

    // The same developer at aal1 is still sent to two-step sign in.
    let (status, body) = call(&app, Some(&s.token(DEV, Some("aal1")))).await;
    assert_eq!(status, StatusCode::FORBIDDEN);
    assert_eq!(body["error"]["code"], "needs_two_factor");

    // Not a developer, the owner without the developer flag, and an account with no roles row
    // at all (signed in, not in the stand-in table) are all refused.
    let nobody = "88888888-8888-4888-8888-888888888888";
    for user in [PLAIN, OWNER_ONLY, nobody] {
        let (status, body) = call(&app, Some(&s.token(user, Some("aal2")))).await;
        assert_eq!(status, StatusCode::FORBIDDEN, "{user} {body}");
        assert_eq!(body["error"]["code"], "not_developer", "{user}");
        assert_eq!(body["error"]["message"], "Only developers can do that.");
    }
}

#[tokio::test]
async fn the_check_reads_only_the_signed_in_users_own_roles() {
    if skip_db() {
        return;
    }
    // A token is for PLAIN even if it claims a developer's email: the database answers about
    // auth.uid() (the verified sub), never about anything else in the token.
    let url = fresh_db("own", true).await;
    let s = setup(&url).await;
    let mut claims = supabase_claims(&s.issuer, PLAIN);
    claims["aal"] = json!("aal2");
    claims["email"] = json!("dev@example.com");
    claims["role"] = json!("authenticated");
    claims["user_metadata"] = json!({"developer": true, "sub": DEV});
    let (status, body) = call(&s.probe(), Some(&s.key.sign(&claims))).await;
    assert_eq!(status, StatusCode::FORBIDDEN);
    assert_eq!(body["error"]["code"], "not_developer");
}

#[tokio::test]
async fn missing_dev_whoami_is_501_and_never_let_through() {
    if skip_db() {
        return;
    }
    let url = fresh_db("nofn", false).await;
    let s = setup(&url).await;
    let (status, body) = call(&s.probe(), Some(&s.token(DEV, Some("aal2")))).await;
    assert_eq!(status, StatusCode::NOT_IMPLEMENTED, "{body}");
    assert_eq!(body["error"]["code"], "not_implemented");
}
