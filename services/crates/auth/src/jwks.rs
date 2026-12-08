//! Fetching and reading the project's public key set.

use std::collections::HashMap;

use jsonwebtoken::jwk::{AlgorithmParameters, EllipticCurve, Jwk, KeyAlgorithm, PublicKeyUse};
use jsonwebtoken::{Algorithm, DecodingKey};

/// One usable public key: the only algorithm it may verify, and the key itself.
#[derive(Clone)]
pub(crate) struct PublicKey {
    pub alg: Algorithm,
    pub key: DecodingKey,
}

/// Reads a JWKS document into usable keys by `kid`. Keys this service cannot or must not use
/// (no `kid`, meant for encryption, symmetric, other curves or algorithms) are skipped, so one
/// odd entry never blocks the rest.
pub(crate) fn parse_key_set(doc: &serde_json::Value) -> HashMap<String, PublicKey> {
    let mut out = HashMap::new();
    let Some(entries) = doc.get("keys").and_then(|k| k.as_array()) else {
        return out;
    };
    for entry in entries {
        let Ok(jwk) = serde_json::from_value::<Jwk>(entry.clone()) else {
            tracing::debug!("skipping a key the JWKS parser does not understand");
            continue;
        };
        let Some(kid) = jwk.common.key_id.clone() else {
            continue;
        };
        if matches!(jwk.common.public_key_use, Some(PublicKeyUse::Encryption)) {
            continue;
        }
        let Some(alg) = allowed_algorithm(&jwk) else {
            tracing::debug!(
                kid,
                "skipping a key with an algorithm this service does not accept"
            );
            continue;
        };
        match DecodingKey::from_jwk(&jwk) {
            Ok(key) => {
                out.insert(kid, PublicKey { alg, key });
            }
            Err(e) => tracing::warn!(kid, error = %e, "skipping a key that could not be read"),
        }
    }
    out
}

/// ES256 for P-256 elliptic curve keys and RS256 for RSA keys; nothing else. When the key names
/// its own `alg`, it must agree with its type.
fn allowed_algorithm(jwk: &Jwk) -> Option<Algorithm> {
    let by_type = match &jwk.algorithm {
        AlgorithmParameters::EllipticCurve(p) if p.curve == EllipticCurve::P256 => Algorithm::ES256,
        AlgorithmParameters::RSA(_) => Algorithm::RS256,
        _ => return None,
    };
    match jwk.common.key_algorithm {
        None => Some(by_type),
        Some(KeyAlgorithm::ES256) if by_type == Algorithm::ES256 => Some(by_type),
        Some(KeyAlgorithm::RS256) if by_type == Algorithm::RS256 => Some(by_type),
        Some(_) => None,
    }
}
