//! Throwaway signing keys for tests. Each run makes brand new keys with the `openssl` command,
//! keeps them only in memory, and drops them when the test ends. No real key is ever used or
//! written to disk.

use std::process::Command;
use std::time::{SystemTime, UNIX_EPOCH};

use jsonwebtoken::jwk::{Jwk, JwkSet, KeyAlgorithm, PublicKeyUse};
use jsonwebtoken::{encode, Algorithm, EncodingKey, Header};
use serde_json::{json, Value};

/// A private key made for one test, with its key id.
pub struct TestKey {
    pub kid: String,
    pub alg: Algorithm,
    encoding: EncodingKey,
}

fn openssl_genpkey(args: &[&str]) -> Vec<u8> {
    let out = Command::new("openssl")
        .arg("genpkey")
        .args(args)
        .output()
        .expect("the openssl command is needed to make test keys");
    assert!(
        out.status.success(),
        "openssl genpkey failed: {}",
        String::from_utf8_lossy(&out.stderr)
    );
    out.stdout
}

impl TestKey {
    /// A new P-256 key for ES256 (what new Supabase projects use).
    pub fn es256(kid: &str) -> Self {
        let pem = openssl_genpkey(&["-algorithm", "EC", "-pkeyopt", "ec_paramgen_curve:P-256"]);
        Self {
            kid: kid.into(),
            alg: Algorithm::ES256,
            encoding: EncodingKey::from_ec_pem(&pem).expect("EC test key"),
        }
    }

    /// A new 2048 bit RSA key for RS256.
    pub fn rs256(kid: &str) -> Self {
        let pem = openssl_genpkey(&["-algorithm", "RSA", "-pkeyopt", "rsa_keygen_bits:2048"]);
        Self {
            kid: kid.into(),
            alg: Algorithm::RS256,
            encoding: EncodingKey::from_rsa_pem(&pem).expect("RSA test key"),
        }
    }

    /// The public half, as it appears in a JWKS.
    pub fn public_jwk(&self) -> Jwk {
        let mut jwk = Jwk::from_encoding_key(&self.encoding, self.alg).expect("public key");
        jwk.common.key_id = Some(self.kid.clone());
        jwk.common.public_key_use = Some(PublicKeyUse::Signature);
        jwk.common.key_algorithm = Some(match self.alg {
            Algorithm::ES256 => KeyAlgorithm::ES256,
            _ => KeyAlgorithm::RS256,
        });
        jwk
    }

    /// Signs `claims` with this key, putting its `kid` in the header.
    pub fn sign(&self, claims: &Value) -> String {
        self.sign_with_kid(claims, &self.kid)
    }

    /// Signs with this key but names another key id (to fake a forged token).
    pub fn sign_with_kid(&self, claims: &Value, kid: &str) -> String {
        let mut header = Header::new(self.alg);
        header.kid = Some(kid.to_owned());
        header.typ = Some("JWT".into());
        encode(&header, claims, &self.encoding).expect("sign")
    }
}

/// The JWKS document for these keys, as Supabase would publish it.
pub fn jwks_json(keys: &[&TestKey]) -> Value {
    let set = JwkSet {
        keys: keys.iter().map(|k| k.public_jwk()).collect(),
    };
    serde_json::to_value(set).expect("jwks")
}

/// Seconds since 1970.
pub fn now() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .expect("clock")
        .as_secs() as i64
}

/// Claims shaped like a Supabase access token for a signed-in user.
pub fn supabase_claims(issuer: &str, user_id: &str) -> Value {
    let now = now();
    json!({
        "iss": issuer,
        "sub": user_id,
        "aud": "authenticated",
        "exp": now + 3600,
        "iat": now,
        "email": "tester@example.com",
        "phone": "",
        "app_metadata": {"provider": "email", "providers": ["email"]},
        "user_metadata": {},
        "role": "authenticated",
        "aal": "aal1",
        "amr": [{"method": "password", "timestamp": now}],
        "session_id": "5b7e0b7c-0000-4000-8000-000000000001",
        "is_anonymous": false
    })
}
