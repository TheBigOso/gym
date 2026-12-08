//! Token checks against a local stand-in for the project's JWKS address, with keys made fresh
//! for each test. Covers: good ES256 and RS256 tokens; forged (other key, tampered body,
//! alg none, HS256 made with the public key, unknown kid); expired; wrong issuer; wrong
//! audience; wrong role; issued in the future; key rotation and the cache limits.

use std::time::Duration;

use gymbro_auth::testing::{jwks_json, now, supabase_claims, TestKey};
use gymbro_auth::{AuthError, Verifier, VerifierConfig};
use jsonwebtoken::{encode, Algorithm, EncodingKey, Header};
use serde_json::json;
use wiremock::matchers::{method, path};
use wiremock::{Mock, MockServer, ResponseTemplate};

const USER: &str = "8d0c2f8e-4b8a-4e8f-9d6a-1f1d2c3b4a59";
const JWKS_PATH: &str = "/auth/v1/.well-known/jwks.json";

struct Setup {
    server: MockServer,
    verifier: Verifier,
    issuer: String,
}

async fn setup(keys: &[&TestKey]) -> Setup {
    setup_with(keys, |_| {}).await
}

async fn setup_with(keys: &[&TestKey], tweak: impl FnOnce(&mut VerifierConfig)) -> Setup {
    let server = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path(JWKS_PATH))
        .respond_with(ResponseTemplate::new(200).set_body_json(jwks_json(keys)))
        .mount(&server)
        .await;
    let issuer = format!("{}/auth/v1", server.uri());
    let mut cfg = VerifierConfig::new(
        format!("{}{JWKS_PATH}", server.uri()),
        &issuer,
        "authenticated",
    );
    tweak(&mut cfg);
    Setup {
        verifier: Verifier::new(cfg).unwrap(),
        server,
        issuer,
    }
}

fn jwks_calls(requests: &[wiremock::Request]) -> usize {
    requests
        .iter()
        .filter(|r| r.url.path() == JWKS_PATH)
        .count()
}

#[tokio::test]
async fn accepts_a_good_es256_token() {
    let key = TestKey::es256("es-1");
    let s = setup(&[&key]).await;
    let user = s
        .verifier
        .verify(&key.sign(&supabase_claims(&s.issuer, USER)))
        .await
        .unwrap();
    assert_eq!(user.user_id.to_string(), USER);
    assert_eq!(user.email.as_deref(), Some("tester@example.com"));
    assert_eq!(user.role, "authenticated");
    assert_eq!(user.aal.as_deref(), Some("aal1"));
    assert_eq!(user.claims["sub"], USER);
}

#[tokio::test]
async fn accepts_a_good_rs256_token() {
    let key = TestKey::rs256("rs-1");
    let s = setup(&[&key]).await;
    let user = s
        .verifier
        .verify(&key.sign(&supabase_claims(&s.issuer, USER)))
        .await
        .unwrap();
    assert_eq!(user.user_id.to_string(), USER);
}

#[tokio::test]
async fn refuses_a_token_signed_by_another_key_with_the_same_kid() {
    let real = TestKey::es256("es-1");
    let forger = TestKey::es256("es-1");
    let s = setup(&[&real]).await;
    let forged = forger.sign(&supabase_claims(&s.issuer, USER));
    assert_eq!(
        s.verifier.verify(&forged).await.unwrap_err(),
        AuthError::BadSignature
    );
}

#[tokio::test]
async fn refuses_a_tampered_body() {
    let key = TestKey::es256("es-1");
    let s = setup(&[&key]).await;
    let good = key.sign(&supabase_claims(&s.issuer, USER));
    let parts: Vec<&str> = good.split('.').collect();
    let other = key.sign(&supabase_claims(
        &s.issuer,
        "00000000-0000-4000-8000-000000000000",
    ));
    let other_body = other.split('.').nth(1).unwrap();
    let tampered = format!("{}.{}.{}", parts[0], other_body, parts[2]);
    assert_eq!(
        s.verifier.verify(&tampered).await.unwrap_err(),
        AuthError::BadSignature
    );
}

#[tokio::test]
async fn refuses_alg_none_and_hs256_tokens() {
    let key = TestKey::es256("es-1");
    let s = setup(&[&key]).await;
    let claims = supabase_claims(&s.issuer, USER);

    // alg none: header {"alg":"none","kid":"es-1"}, no signature.
    use base64_url as b64;
    let none = format!(
        "{}.{}.",
        b64::encode(br#"{"alg":"none","typ":"JWT","kid":"es-1"}"#),
        b64::encode(claims.to_string().as_bytes())
    );
    assert!(matches!(
        s.verifier.verify(&none).await.unwrap_err(),
        AuthError::Malformed | AuthError::UnsupportedAlgorithm
    ));

    // HS256 signed with the public key text (the classic key confusion attack).
    let public = serde_json::to_vec(&key.public_jwk()).unwrap();
    let mut header = Header::new(Algorithm::HS256);
    header.kid = Some("es-1".into());
    let hs = encode(
        &header,
        &claims,
        &EncodingKey::from_secret(&public).unwrap(),
    )
    .unwrap();
    assert_eq!(
        s.verifier.verify(&hs).await.unwrap_err(),
        AuthError::UnsupportedAlgorithm
    );
}

#[tokio::test]
async fn refuses_an_rs256_token_that_names_an_es256_key() {
    let es = TestKey::es256("es-1");
    let rs = TestKey::rs256("rs-1");
    let s = setup(&[&es]).await;
    let token = rs.sign_with_kid(&supabase_claims(&s.issuer, USER), "es-1");
    assert_eq!(
        s.verifier.verify(&token).await.unwrap_err(),
        AuthError::AlgorithmMismatch
    );
}

#[tokio::test]
async fn refuses_unknown_and_missing_kid() {
    let key = TestKey::es256("es-1");
    let s = setup(&[&key]).await;
    let token = key.sign_with_kid(&supabase_claims(&s.issuer, USER), "nobody");
    assert_eq!(
        s.verifier.verify(&token).await.unwrap_err(),
        AuthError::UnknownKey
    );
    let token = key.sign_with_kid(&supabase_claims(&s.issuer, USER), "");
    assert_eq!(
        s.verifier.verify(&token).await.unwrap_err(),
        AuthError::UnknownKey
    );
}

#[tokio::test]
async fn refuses_expired_tokens_beyond_the_small_allowance() {
    let key = TestKey::es256("es-1");
    let s = setup(&[&key]).await;
    let mut claims = supabase_claims(&s.issuer, USER);
    claims["exp"] = json!(now() - 31);
    claims["iat"] = json!(now() - 3631);
    assert_eq!(
        s.verifier.verify(&key.sign(&claims)).await.unwrap_err(),
        AuthError::Expired
    );

    // Within the 30 second allowance it still passes (clocks differ slightly).
    claims["exp"] = json!(now() - 10);
    assert!(s.verifier.verify(&key.sign(&claims)).await.is_ok());
}

#[tokio::test]
async fn refuses_a_token_without_exp() {
    let key = TestKey::es256("es-1");
    let s = setup(&[&key]).await;
    let mut claims = supabase_claims(&s.issuer, USER);
    claims.as_object_mut().unwrap().remove("exp");
    assert!(s.verifier.verify(&key.sign(&claims)).await.is_err());
}

#[tokio::test]
async fn refuses_a_token_issued_in_the_future_or_not_yet_valid() {
    let key = TestKey::es256("es-1");
    let s = setup(&[&key]).await;
    let mut claims = supabase_claims(&s.issuer, USER);
    claims["iat"] = json!(now() + 600);
    assert_eq!(
        s.verifier.verify(&key.sign(&claims)).await.unwrap_err(),
        AuthError::NotYetValid
    );
    let mut claims = supabase_claims(&s.issuer, USER);
    claims["nbf"] = json!(now() + 600);
    assert_eq!(
        s.verifier.verify(&key.sign(&claims)).await.unwrap_err(),
        AuthError::NotYetValid
    );
}

#[tokio::test]
async fn refuses_wrong_or_missing_issuer() {
    let key = TestKey::es256("es-1");
    let s = setup(&[&key]).await;
    let claims = supabase_claims("https://someone-else.supabase.co/auth/v1", USER);
    assert_eq!(
        s.verifier.verify(&key.sign(&claims)).await.unwrap_err(),
        AuthError::WrongIssuer
    );
    let mut claims = supabase_claims(&s.issuer, USER);
    claims.as_object_mut().unwrap().remove("iss");
    assert_eq!(
        s.verifier.verify(&key.sign(&claims)).await.unwrap_err(),
        AuthError::WrongIssuer
    );
}

#[tokio::test]
async fn refuses_wrong_or_missing_audience() {
    let key = TestKey::es256("es-1");
    let s = setup(&[&key]).await;
    let mut claims = supabase_claims(&s.issuer, USER);
    claims["aud"] = json!("anon");
    assert_eq!(
        s.verifier.verify(&key.sign(&claims)).await.unwrap_err(),
        AuthError::WrongAudience
    );
    claims.as_object_mut().unwrap().remove("aud");
    assert_eq!(
        s.verifier.verify(&key.sign(&claims)).await.unwrap_err(),
        AuthError::WrongAudience
    );
}

#[tokio::test]
async fn refuses_wrong_role_and_bad_subject() {
    let key = TestKey::es256("es-1");
    let s = setup(&[&key]).await;
    let mut claims = supabase_claims(&s.issuer, USER);
    claims["role"] = json!("service_role");
    assert_eq!(
        s.verifier.verify(&key.sign(&claims)).await.unwrap_err(),
        AuthError::WrongRole
    );
    let claims = supabase_claims(&s.issuer, "not-a-uuid");
    assert_eq!(
        s.verifier.verify(&key.sign(&claims)).await.unwrap_err(),
        AuthError::BadSubject
    );
}

#[tokio::test]
async fn refuses_garbage() {
    let key = TestKey::es256("es-1");
    let s = setup(&[&key]).await;
    for bad in ["", "abc", "a.b", "a.b.c", "....."] {
        assert_eq!(
            s.verifier.verify(bad).await.unwrap_err(),
            AuthError::Malformed,
            "{bad}"
        );
    }
}

#[tokio::test]
async fn keys_are_fetched_once_and_reused_while_fresh() {
    let key = TestKey::es256("es-1");
    let s = setup(&[&key]).await;
    for _ in 0..5 {
        s.verifier
            .verify(&key.sign(&supabase_claims(&s.issuer, USER)))
            .await
            .unwrap();
    }
    assert_eq!(jwks_calls(&s.server.received_requests().await.unwrap()), 1);
}

#[tokio::test]
async fn unknown_kid_refetches_at_most_once_per_interval() {
    let key = TestKey::es256("es-1");
    let s = setup(&[&key]).await;
    s.verifier.prefetch().await.unwrap();
    // The refetch window is 30 seconds by default, so right after a fetch these made up key
    // ids cause no further fetch at all.
    for i in 0..10 {
        let t = key.sign_with_kid(&supabase_claims(&s.issuer, USER), &format!("made-up-{i}"));
        assert_eq!(
            s.verifier.verify(&t).await.unwrap_err(),
            AuthError::UnknownKey
        );
    }
    assert_eq!(jwks_calls(&s.server.received_requests().await.unwrap()), 1);
}

#[tokio::test]
async fn a_rotated_key_is_picked_up() {
    let old = TestKey::es256("old");
    let new = TestKey::es256("new");
    let s = setup_with(&[&old], |c| c.min_refetch_interval = Duration::ZERO).await;
    s.verifier
        .verify(&old.sign(&supabase_claims(&s.issuer, USER)))
        .await
        .unwrap();

    s.server.reset().await;
    Mock::given(method("GET"))
        .and(path(JWKS_PATH))
        .respond_with(ResponseTemplate::new(200).set_body_json(jwks_json(&[&old, &new])))
        .mount(&s.server)
        .await;
    s.verifier
        .verify(&new.sign(&supabase_claims(&s.issuer, USER)))
        .await
        .unwrap();
}

#[tokio::test]
async fn keys_are_not_trusted_past_the_cache_time() {
    let key = TestKey::es256("es-1");
    let s = setup_with(&[&key], |c| c.cache_ttl = Duration::from_millis(200)).await;
    let token = key.sign(&supabase_claims(&s.issuer, USER));
    s.verifier.verify(&token).await.unwrap();

    // The key address now fails. Within the cache time the token still passes; after it,
    // the old keys are dropped and the answer is "keys unavailable", not a silent pass.
    s.server.reset().await;
    Mock::given(method("GET"))
        .respond_with(ResponseTemplate::new(500))
        .mount(&s.server)
        .await;
    s.verifier.verify(&token).await.unwrap();
    tokio::time::sleep(Duration::from_millis(250)).await;
    assert!(matches!(
        s.verifier.verify(&token).await.unwrap_err(),
        AuthError::KeysUnavailable(_)
    ));
}

#[tokio::test]
async fn odd_entries_in_the_key_set_are_skipped() {
    let key = TestKey::es256("es-1");
    let server = MockServer::start().await;
    let mut doc = jwks_json(&[&key]);
    doc["keys"].as_array_mut().unwrap().extend([
        json!({"kty": "oct", "kid": "shared", "k": "c2VjcmV0", "alg": "HS256"}),
        json!({"kty": "OKP", "kid": "ed", "crv": "Ed25519", "x": "11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo"}),
        json!({"kty": "EC", "kid": "nokidcurve", "crv": "P-384", "x": "a", "y": "b"}),
        json!({"nonsense": true}),
    ]);
    Mock::given(method("GET"))
        .and(path(JWKS_PATH))
        .respond_with(ResponseTemplate::new(200).set_body_json(doc))
        .mount(&server)
        .await;
    let issuer = format!("{}/auth/v1", server.uri());
    let v = Verifier::new(VerifierConfig::new(
        format!("{}{JWKS_PATH}", server.uri()),
        &issuer,
        "authenticated",
    ))
    .unwrap();
    assert_eq!(v.prefetch().await.unwrap(), 1);
    v.verify(&key.sign(&supabase_claims(&issuer, USER)))
        .await
        .unwrap();
}

mod base64_url {
    // Tiny URL safe base64 without padding, so the test needs no extra crate.
    const A: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    pub fn encode(input: &[u8]) -> String {
        let mut out = String::new();
        for chunk in input.chunks(3) {
            let b = [
                chunk[0],
                *chunk.get(1).unwrap_or(&0),
                *chunk.get(2).unwrap_or(&0),
            ];
            let n = (b[0] as u32) << 16 | (b[1] as u32) << 8 | b[2] as u32;
            for i in 0..=chunk.len() {
                out.push(A[(n >> (18 - 6 * i) & 63) as usize] as char);
            }
        }
        out
    }
}

/// A project still on the old shared secret publishes only an `oct` key. That is a setup
/// problem, not a bad token: the answer is KeysUnavailable (503) with a log that says what to
/// change, and the empty set is not fetched again on every request.
#[tokio::test]
async fn a_key_set_with_only_a_shared_secret_is_keys_unavailable() {
    let server = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path(JWKS_PATH))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({"keys": [
            {"kty": "oct", "kid": "legacy", "k": "c2VjcmV0", "alg": "HS256"}
        ]})))
        .mount(&server)
        .await;
    let issuer = format!("{}/auth/v1", server.uri());
    let v = Verifier::new(VerifierConfig::new(
        format!("{}{JWKS_PATH}", server.uri()),
        &issuer,
        "authenticated",
    ))
    .unwrap();

    let err = v.prefetch().await.unwrap_err();
    let AuthError::KeysUnavailable(why) = &err else {
        panic!("expected KeysUnavailable, got {err:?}");
    };
    assert_eq!(why, gymbro_auth::NO_USABLE_KEYS);
    assert!(why.contains("no ES256 or RS256"), "{why}");
    assert!(why.contains("asymmetric JWT signing keys"), "{why}");

    // A token signed by some ES256 key: still keys unavailable, not "unknown key".
    let key = TestKey::es256("es-1");
    for _ in 0..5 {
        assert!(matches!(
            v.verify(&key.sign(&supabase_claims(&issuer, USER)))
                .await
                .unwrap_err(),
            AuthError::KeysUnavailable(_)
        ));
    }
    assert_eq!(jwks_calls(&server.received_requests().await.unwrap()), 1);
}
