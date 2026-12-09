//! Billing routes end to end (stream s3): RevenueCat webhooks and `POST /v1/billing/refresh`.
//!
//! The database is built the way `supabase/scripts/db-test.sh` builds one: the auth stand-in, then
//! every migration in `sort -V` order (no catalog seed; billing does not need it), in database
//! `gym_w2s3_api` (or `GYMBRO_BILLING_TEST_DB`). RevenueCat's REST api is a wiremock server.
//! GYMBRO_SKIP_DB_TESTS=1 skips the database tests.

use std::process::Command;
use std::sync::{Arc, OnceLock};
use std::time::{SystemTime, UNIX_EPOCH};

use axum::body::Body;
use axum::http::{header, Request, StatusCode};
use axum::Router;
use gymbro_api::{router, AppState, StorageCleaner};
use gymbro_auth::testing::{jwks_json, supabase_claims, TestKey};
use gymbro_auth::{Verifier, VerifierConfig};
use gymbro_clients::revenuecat::{RevenueCatApi, WebhookAuth};
use serde_json::{json, Value};
use sqlx::PgPool;
use tower::ServiceExt;
use wiremock::matchers::{header as has_header, method, path};
use wiremock::{Mock, MockServer, ResponseTemplate};

const JWKS_PATH: &str = "/auth/v1/.well-known/jwks.json";
const HOOK_SECRET: &str = "a-long-shared-secret-from-the-revenuecat-dashboard";
const RC_KEY: &str = "sk_test_revenuecat_secret";
/// Nothing listens here.
const NO_DB: &str = "postgres://nobody:nothing@127.0.0.1:1/none";

fn skip_db() -> bool {
    std::env::var("GYMBRO_SKIP_DB_TESTS").is_ok_and(|v| v == "1")
}

fn pg_env(cmd: &mut Command) -> &mut Command {
    for (k, v) in [
        ("PGUSER", "claude"),
        ("PGPASSWORD", "claude"),
        ("PGHOST", "localhost"),
    ] {
        if std::env::var(k).is_err() {
            cmd.env(k, v);
        }
    }
    cmd
}

fn run(cmd: &mut Command) {
    let out = pg_env(cmd).output().expect("psql tools must be installed");
    assert!(
        out.status.success(),
        "{cmd:?} failed: {}",
        String::from_utf8_lossy(&out.stderr)
    );
}

/// Builds the database once per test run and returns its URL.
fn database() -> &'static str {
    static URL: OnceLock<String> = OnceLock::new();
    URL.get_or_init(|| {
        let db = std::env::var("GYMBRO_BILLING_TEST_DB").unwrap_or_else(|_| "gym_w2s3_api".into());
        let supabase = concat!(env!("CARGO_MANIFEST_DIR"), "/../../../supabase");
        let _ = pg_env(Command::new("dropdb").args(["--if-exists", "--force", &db])).output();
        run(Command::new("createdb").arg(&db));
        let psql = |file: &str| {
            run(Command::new("psql").args(["-q", "-v", "ON_ERROR_STOP=1", "-d", &db, "-f", file]))
        };
        psql(&format!("{supabase}/tests/auth-stub.sql"));
        let mut migrations: Vec<_> = std::fs::read_dir(format!("{supabase}/migrations"))
            .unwrap()
            .map(|e| e.unwrap().path())
            .filter(|p| p.extension().is_some_and(|x| x == "sql"))
            .collect();
        // sort -V on names that start with a number: compare the number, then the name.
        migrations.sort_by_key(|p| {
            let name = p.file_name().unwrap().to_string_lossy().to_string();
            let n: u64 = name
                .split('_')
                .next()
                .and_then(|n| n.parse().ok())
                .unwrap_or(u64::MAX);
            (n, name)
        });
        for m in &migrations {
            psql(m.to_str().unwrap());
        }
        let host = std::env::var("PGHOST").unwrap_or_else(|_| "localhost".into());
        format!("postgres://claude:claude@{host}:5432/{db}")
    })
}

async fn pool() -> PgPool {
    gymbro_db::connect(database(), 2).await.unwrap()
}

struct Api {
    app: Router,
    key: TestKey,
    issuer: String,
    /// JWKS and RevenueCat's REST api.
    server: MockServer,
}

#[derive(Clone, Copy)]
struct Opts {
    db: bool,
    auth: bool,
    rest: bool,
}

const ALL: Opts = Opts {
    db: true,
    auth: true,
    rest: true,
};

async fn api(o: Opts) -> Api {
    let key = TestKey::es256("billing-es256");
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
    let db_url = if o.db { database() } else { NO_DB };
    let mut state = AppState::new(
        Arc::new(verifier),
        gymbro_db::connect_lazy(db_url, 2).unwrap(),
        StorageCleaner::new(&server.uri(), None),
    );
    if o.auth {
        state.revenuecat_auth = Some(Arc::new(WebhookAuth::new(HOOK_SECRET).unwrap()));
    }
    if o.rest {
        state.revenuecat_api = Some(Arc::new(RevenueCatApi::new(server.uri(), RC_KEY)));
    }
    Api {
        app: router(state, &[]),
        key,
        issuer,
        server,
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

fn hook(auth: Option<&str>, body: impl Into<Body>) -> Request<Body> {
    let mut b =
        Request::post("/v1/webhooks/revenuecat").header(header::CONTENT_TYPE, "application/json");
    if let Some(a) = auth {
        b = b.header(header::AUTHORIZATION, a);
    }
    b.body(body.into()).unwrap()
}

fn refresh_req(token: Option<&str>) -> Request<Body> {
    let mut b = Request::post("/v1/billing/refresh");
    if let Some(t) = token {
        b = b.header(header::AUTHORIZATION, format!("Bearer {t}"));
    }
    b.body(Body::empty()).unwrap()
}

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap()
        .as_millis() as i64
}

const HOUR_MS: i64 = 3_600_000;

/// A fixture from crates/clients/tests/fixtures/revenuecat with its blanks filled.
fn fixture(name: &str, user: &str, event_id: &str, purchased: i64, expires: i64) -> String {
    std::fs::read_to_string(format!(
        "{}/../clients/tests/fixtures/revenuecat/{name}.json",
        env!("CARGO_MANIFEST_DIR")
    ))
    .unwrap()
    .replace("{{USER}}", user)
    .replace("{{EVENT_ID}}", event_id)
    .replace("{{PURCHASED_MS}}", &purchased.to_string())
    .replace("{{EXPIRES_MS}}", &expires.to_string())
    .replace("{{EVENT_MS}}", &(now_ms() - 1000).to_string())
}

/// A signed-up user with a profile and a Free entitlement row. Returns the id.
async fn new_user(pool: &PgPool) -> String {
    let id: String = sqlx::query_scalar("select gen_random_uuid()::text")
        .fetch_one(pool)
        .await
        .unwrap();
    let name = format!("B{}", &id.replace('-', "")[..12]);
    sqlx::query("insert into auth.users (id, email) values ($1::uuid, $2)")
        .bind(&id)
        .bind(format!("{name}@example.com"))
        .execute(pool)
        .await
        .unwrap();
    sqlx::query(
        "insert into public.profiles (id, profile_name, tag_number) values ($1::uuid, $2, 1)",
    )
    .bind(&id)
    .bind(&name)
    .execute(pool)
    .await
    .unwrap();
    sqlx::query("insert into public.entitlements (user_id) values ($1::uuid)")
        .bind(&id)
        .execute(pool)
        .await
        .unwrap();
    id
}

async fn plan(pool: &PgPool, user: &str) -> Value {
    sqlx::query_scalar(
        "select jsonb_build_object('plan', plan, 'billing_period', billing_period, 'store', store,
           'will_renew', will_renew, 'renews_at', renews_at, 'ends_at', ends_at,
           'payment_problem', payment_problem,
           'open_periods', (select count(*) from public.pro_periods p where p.user_id = e.user_id and p.ended_at is null),
           'periods', (select count(*) from public.pro_periods p where p.user_id = e.user_id))
         from public.entitlements e where user_id = $1::uuid",
    )
    .bind(user)
    .fetch_one(pool)
    .await
    .unwrap()
}

async fn post_event(a: &Api, body: String) -> (StatusCode, Value) {
    send(&a.app, hook(Some(HOOK_SECRET), body)).await
}

// Webhook

#[tokio::test]
async fn webhook_refuses_wrong_empty_and_missing_auth() {
    let a = api(Opts { db: false, ..ALL }).await;
    let body = fixture(
        "initial_purchase",
        "33333333-3333-4333-8333-333333333333",
        "evt-x",
        1,
        2,
    );
    for auth in [
        None,
        Some(""),
        Some("Bearer "),
        Some("wrong-value-wrong-value-wrong-value-wrong"),
        Some(&HOOK_SECRET[..HOOK_SECRET.len() - 1]),
    ] {
        let (status, b) = send(&a.app, hook(auth, body.clone())).await;
        assert_eq!(status, StatusCode::UNAUTHORIZED, "{auth:?} {b}");
        assert_eq!(b["error"]["code"], "unauthorized");
    }
    // The value with or without "Bearer " passes the check (and then fails on the missing database).
    for auth in [HOOK_SECRET.to_string(), format!("Bearer {HOOK_SECRET}")] {
        let (status, _) = send(&a.app, hook(Some(&auth), body.clone())).await;
        assert_ne!(status, StatusCode::UNAUTHORIZED);
    }
}

#[tokio::test]
async fn webhook_without_settings_is_not_configured() {
    let a = api(Opts {
        db: false,
        auth: false,
        rest: false,
    })
    .await;
    let (status, b) = send(&a.app, hook(Some(HOOK_SECRET), "{}")).await;
    assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE);
    assert_eq!(b["error"]["code"], "not_configured");
}

#[tokio::test]
async fn webhook_bad_body_is_400_and_big_body_is_413() {
    let a = api(Opts { db: false, ..ALL }).await;
    for body in ["", "not json", "{}", r#"{"event": {"type": "RENEWAL"}}"#] {
        let (status, b) = send(&a.app, hook(Some(HOOK_SECRET), body)).await;
        assert_eq!(status, StatusCode::BAD_REQUEST, "{body} {b}");
        assert_eq!(b["error"]["code"], "bad_request");
    }
    let big = format!(r#"{{"pad": "{}"}}"#, "x".repeat(65 * 1024));
    let (status, _) = send(&a.app, hook(Some(HOOK_SECRET), big)).await;
    assert_eq!(status, StatusCode::PAYLOAD_TOO_LARGE);
}

#[tokio::test]
async fn webhook_database_failure_is_500() {
    let a = api(Opts { db: false, ..ALL }).await;
    let body = fixture(
        "initial_purchase",
        "33333333-3333-4333-8333-333333333333",
        "evt-db",
        now_ms(),
        now_ms() + HOUR_MS,
    );
    let (status, b) = post_event(&a, body).await;
    assert_eq!(status, StatusCode::INTERNAL_SERVER_ERROR, "{b}");
    assert_eq!(b["error"]["code"], "internal");
}

#[tokio::test]
async fn every_fixture_applies_then_is_a_duplicate() {
    if skip_db() {
        return;
    }
    let a = api(ALL).await;
    let pool = pool().await;
    let now = now_ms();
    let expires = now + 30 * 24 * HOUR_MS;
    // (fixture, buy Pro first, first outcome, plan after, payment problem after)
    let cases = [
        ("test", false, "ignored", "free", false),
        ("initial_purchase", false, "applied", "pro", false),
        ("renewal", false, "applied", "pro", false),
        ("uncancellation", false, "applied", "pro", false),
        ("cancellation", true, "applied", "pro", false),
        ("billing_issue", true, "applied", "free", true),
        ("expiration", true, "applied", "free", false),
        ("refund", true, "applied", "free", false),
    ];
    for (name, buy_first, first, plan_after, problem) in cases {
        let user = new_user(&pool).await;
        if buy_first {
            let buy = fixture(
                "initial_purchase",
                &user,
                &format!("buy-{user}"),
                now - HOUR_MS,
                expires,
            );
            assert_eq!(post_event(&a, buy).await.1["outcome"], "applied");
        }
        let body = fixture(
            name,
            &user,
            &format!("{name}-{user}"),
            now - HOUR_MS,
            expires,
        );
        let (status, b) = post_event(&a, body.clone()).await;
        assert_eq!(status, StatusCode::OK, "{name} {b}");
        assert_eq!(b, json!({"ok": true, "outcome": first}), "{name}");
        let p = plan(&pool, &user).await;
        assert_eq!(p["plan"], plan_after, "{name} {p}");
        assert_eq!(p["payment_problem"], problem, "{name} {p}");

        let (status, b) = post_event(&a, body).await;
        assert_eq!(status, StatusCode::OK, "{name} again {b}");
        assert_eq!(b["outcome"], "duplicate", "{name} again");
        assert_eq!(
            plan(&pool, &user).await,
            p,
            "{name}: a repeat changes nothing"
        );
    }
    let stored: i64 = sqlx::query_scalar(
        "select count(*) from public.billing_events where processed_at is not null",
    )
    .fetch_one(&pool)
    .await
    .unwrap();
    assert!(stored >= 12, "every event is kept: {stored}");
}

#[tokio::test]
async fn cancel_keeps_pro_to_the_end_and_refund_or_expiry_ends_it() {
    if skip_db() {
        return;
    }
    let a = api(ALL).await;
    let pool = pool().await;
    let now = now_ms();
    let expires = now + 30 * 24 * HOUR_MS;

    // Cancel: Pro to the end of the paid period, will not renew.
    let user = new_user(&pool).await;
    post_event(
        &a,
        fixture(
            "initial_purchase",
            &user,
            &format!("b1-{user}"),
            now,
            expires,
        ),
    )
    .await;
    let p = plan(&pool, &user).await;
    assert_eq!(
        (
            p["plan"].as_str(),
            p["store"].as_str(),
            p["billing_period"].as_str()
        ),
        (Some("pro"), Some("app_store"), Some("monthly"))
    );
    assert_eq!(p["will_renew"], true);
    post_event(
        &a,
        fixture("cancellation", &user, &format!("c1-{user}"), now, expires),
    )
    .await;
    let p = plan(&pool, &user).await;
    assert_eq!(p["plan"], "pro");
    assert_eq!(p["will_renew"], false);
    assert!(p["ends_at"].is_string(), "{p}");

    // Refund (customer support cancel): Pro ends now and the Pro period is closed.
    let user = new_user(&pool).await;
    post_event(
        &a,
        fixture(
            "initial_purchase",
            &user,
            &format!("b2-{user}"),
            now,
            expires,
        ),
    )
    .await;
    post_event(
        &a,
        fixture("refund", &user, &format!("r2-{user}"), now, expires),
    )
    .await;
    let p = plan(&pool, &user).await;
    assert_eq!(p["plan"], "free", "{p}");
    assert_eq!(
        (p["open_periods"].as_i64(), p["periods"].as_i64()),
        (Some(0), Some(1))
    );

    // Expiry: Pro ends and the period is closed.
    let user = new_user(&pool).await;
    post_event(
        &a,
        fixture(
            "initial_purchase",
            &user,
            &format!("b3-{user}"),
            now,
            expires,
        ),
    )
    .await;
    post_event(
        &a,
        fixture("expiration", &user, &format!("x3-{user}"), now, expires),
    )
    .await;
    let p = plan(&pool, &user).await;
    assert_eq!(p["plan"], "free", "{p}");
    assert_eq!(p["open_periods"], 0);
}

#[tokio::test]
async fn events_for_unknown_users_are_ignored() {
    if skip_db() {
        return;
    }
    let a = api(ALL).await;
    let now = now_ms();
    let stranger = "55555555-5555-4555-8555-555555555555";
    let anon = "$RCAnonymousID:feedface";
    for (who, id) in [(stranger, "u-stranger"), (anon, "u-anon")] {
        let id = format!("{id}-{now}");
        for _ in 0..2 {
            let (status, b) = post_event(
                &a,
                fixture("initial_purchase", who, &id, now, now + HOUR_MS),
            )
            .await;
            assert_eq!(status, StatusCode::OK, "{b}");
            assert_eq!(b["outcome"], "ignored", "{who}");
        }
    }
}

// Refresh

fn subscriber(entitlements: Value, subscriptions: Value) -> Value {
    json!({
        "request_date": "2026-12-08T12:00:00Z",
        "request_date_ms": 1_796_731_200_000_i64,
        "subscriber": {
            "original_app_user_id": "ignored",
            "first_seen": "2026-12-01T00:00:00Z",
            "entitlements": entitlements,
            "subscriptions": subscriptions,
            "non_subscriptions": {},
            "other_purchases": {},
            "subscriber_attributes": {}
        }
    })
}

fn iso(ms: i64) -> String {
    // Days since 1970 to a civil date (Howard Hinnant's algorithm), enough for test dates.
    let secs = ms.div_euclid(1000);
    let (days, rem) = (secs.div_euclid(86_400), secs.rem_euclid(86_400));
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = yoe + era * 400 + i64::from(m <= 2);
    format!(
        "{y:04}-{m:02}-{d:02}T{:02}:{:02}:{:02}Z",
        rem / 3600,
        rem % 3600 / 60,
        rem % 60
    )
}

fn active_monthly(expires: i64, extra: Value) -> Value {
    let mut sub = json!({
        "expires_date": iso(expires),
        "purchase_date": iso(now_ms() - HOUR_MS),
        "original_purchase_date": iso(now_ms() - HOUR_MS),
        "period_type": "normal",
        "store": "play_store",
        "is_sandbox": false,
        "unsubscribe_detected_at": null,
        "billing_issues_detected_at": null,
        "grace_period_expires_date": null,
        "refunded_at": null,
        "ownership_type": "PURCHASED"
    });
    for (k, v) in extra.as_object().unwrap() {
        sub[k] = v.clone();
    }
    subscriber(
        json!({"pro": {
            "expires_date": iso(expires),
            "grace_period_expires_date": null,
            "product_identifier": "gymbro_pro_monthly",
            "purchase_date": iso(now_ms() - HOUR_MS)
        }}),
        json!({"gymbro_pro_monthly": sub}),
    )
}

async fn rc_answers(a: &Api, user: &str, status: u16, body: Value) {
    Mock::given(method("GET"))
        .and(path(format!("/v1/subscribers/{user}")))
        .and(has_header(
            "authorization",
            format!("Bearer {RC_KEY}").as_str(),
        ))
        .respond_with(ResponseTemplate::new(status).set_body_json(body))
        .mount(&a.server)
        .await;
}

fn token(a: &Api, user: &str) -> String {
    a.key.sign(&supabase_claims(&a.issuer, user))
}

#[tokio::test]
async fn refresh_needs_a_token_and_settings() {
    let a = api(Opts {
        db: false,
        auth: false,
        rest: false,
    })
    .await;
    assert_eq!(
        send(&a.app, refresh_req(None)).await.0,
        StatusCode::UNAUTHORIZED
    );
    let t = token(&a, "66666666-6666-4666-8666-666666666666");
    let (status, b) = send(&a.app, refresh_req(Some(&t))).await;
    assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE);
    assert_eq!(b["error"]["code"], "not_configured");
}

#[tokio::test]
async fn refresh_turns_a_purchase_into_pro_before_the_webhook() {
    if skip_db() {
        return;
    }
    let a = api(ALL).await;
    let pool = pool().await;
    let user = new_user(&pool).await;
    rc_answers(
        &a,
        &user,
        200,
        active_monthly(now_ms() + 30 * 24 * HOUR_MS, json!({})),
    )
    .await;
    let (status, b) = send(&a.app, refresh_req(Some(&token(&a, &user)))).await;
    assert_eq!(status, StatusCode::OK, "{b}");
    assert_eq!(b["plan"], "pro");
    assert_eq!(b["billing_period"], "monthly");
    assert_eq!(b["store"], "play_store");
    assert_eq!(b["will_renew"], true);
    assert!(b["renews_at"].is_string());
    assert_eq!(b["ends_at"], Value::Null);
    assert_eq!(b["payment_problem"], false);
    let keys: Vec<_> = b.as_object().unwrap().keys().cloned().collect();
    assert_eq!(keys.len(), 7, "exactly the Entitlement contract: {keys:?}");
    let p = plan(&pool, &user).await;
    assert_eq!(
        (p["plan"].as_str(), p["open_periods"].as_i64()),
        (Some("pro"), Some(1))
    );

    // A second refresh within 10 seconds is refused without calling RevenueCat again.
    let (status, b) = send(&a.app, refresh_req(Some(&token(&a, &user)))).await;
    assert_eq!(status, StatusCode::TOO_MANY_REQUESTS, "{b}");
    assert_eq!(b["error"]["code"], "rate_limited");
    let calls = a
        .server
        .received_requests()
        .await
        .unwrap()
        .iter()
        .filter(|r| r.url.path().starts_with("/v1/subscribers/"))
        .count();
    assert_eq!(calls, 1);
}

#[tokio::test]
async fn refresh_for_a_user_revenuecat_does_not_know_is_free() {
    if skip_db() {
        return;
    }
    let a = api(ALL).await;
    let pool = pool().await;
    let empty = new_user(&pool).await;
    rc_answers(&a, &empty, 201, subscriber(json!({}), json!({}))).await;
    let missing = new_user(&pool).await;
    rc_answers(
        &a,
        &missing,
        404,
        json!({"code": 7259, "message": "Subscriber not found"}),
    )
    .await;
    for user in [&empty, &missing] {
        let (status, b) = send(&a.app, refresh_req(Some(&token(&a, user)))).await;
        assert_eq!(status, StatusCode::OK, "{b}");
        assert_eq!(b["plan"], "free");
        assert_eq!(b["payment_problem"], false);
    }
    // Signed in but no profile yet: Free, nothing written.
    let no_profile = "77777777-7777-4777-8777-777777777777";
    rc_answers(
        &a,
        no_profile,
        200,
        active_monthly(now_ms() + HOUR_MS, json!({})),
    )
    .await;
    let (status, b) = send(&a.app, refresh_req(Some(&token(&a, no_profile)))).await;
    assert_eq!(status, StatusCode::OK, "{b}");
    assert_eq!(b["plan"], "free");
}

#[tokio::test]
async fn refresh_ends_pro_on_expiry_refund_and_failed_payment_but_not_hand_given_pro() {
    if skip_db() {
        return;
    }
    let a = api(ALL).await;
    let pool = pool().await;
    let now = now_ms();
    let buy = |user: &str| {
        fixture(
            "initial_purchase",
            user,
            &format!("rb-{user}"),
            now - HOUR_MS,
            now + 30 * 24 * HOUR_MS,
        )
    };

    let expired = new_user(&pool).await;
    post_event(&a, buy(&expired)).await;
    rc_answers(&a, &expired, 200, active_monthly(now - 60_000, json!({}))).await;

    let refunded = new_user(&pool).await;
    post_event(&a, buy(&refunded)).await;
    rc_answers(
        &a,
        &refunded,
        200,
        active_monthly(now + HOUR_MS, json!({"refunded_at": iso(now - 60_000)})),
    )
    .await;

    let failed = new_user(&pool).await;
    post_event(&a, buy(&failed)).await;
    rc_answers(
        &a,
        &failed,
        200,
        active_monthly(
            now + HOUR_MS,
            json!({"billing_issues_detected_at": iso(now - 60_000)}),
        ),
    )
    .await;

    for (user, problem) in [(&expired, false), (&refunded, false), (&failed, true)] {
        assert_eq!(plan(&pool, user).await["plan"], "pro");
        let (status, b) = send(&a.app, refresh_req(Some(&token(&a, user)))).await;
        assert_eq!(status, StatusCode::OK, "{b}");
        assert_eq!(b["plan"], "free", "{b}");
        assert_eq!(b["payment_problem"], problem, "{b}");
        assert_eq!(plan(&pool, user).await["open_periods"], 0);
    }

    // Pro given by hand (no store) stays Pro even though RevenueCat has nothing.
    let gift = new_user(&pool).await;
    sqlx::query("select public.service_set_entitlement($1::uuid, 'pro', 'yearly', null, false, null, null, false, now())")
        .bind(&gift)
        .execute(&pool)
        .await
        .unwrap();
    rc_answers(&a, &gift, 200, subscriber(json!({}), json!({}))).await;
    let (status, b) = send(&a.app, refresh_req(Some(&token(&a, &gift)))).await;
    assert_eq!(status, StatusCode::OK, "{b}");
    assert_eq!(b["plan"], "pro");
}

#[tokio::test]
async fn refresh_when_revenuecat_is_down_is_503_and_changes_nothing() {
    if skip_db() {
        return;
    }
    let a = api(ALL).await;
    let pool = pool().await;
    let user = new_user(&pool).await;
    rc_answers(&a, &user, 500, json!({"message": "oops"})).await;
    let (status, b) = send(&a.app, refresh_req(Some(&token(&a, &user)))).await;
    assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE, "{b}");
    assert_eq!(b["error"]["code"], "unavailable");
    assert_eq!(plan(&pool, &user).await["plan"], "free");
}
