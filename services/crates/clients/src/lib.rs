//! Outside service clients for the gymbro server (stream 6, server wave 1).
//!
//! Every key comes from an environment variable, read by the `from_env` constructors. Nothing in
//! this crate holds a key in code or in a committed file. Each client also has a `new` constructor
//! that takes a base address, so tests point it at a local mock server and never reach the network.

pub mod b64;
pub mod claude;
pub mod coach;
pub mod env;
pub mod error;
pub mod expo_push;
pub mod github;
pub mod resend;
pub mod revenuecat;

pub use error::ClientError;

/// One shared HTTP client setup: 30 second timeout, a plain user agent, rustls.
pub fn http_client() -> reqwest::Client {
    reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(30))
        .user_agent("gymbro-server")
        .build()
        .expect("HTTP client settings are fixed and valid")
}
