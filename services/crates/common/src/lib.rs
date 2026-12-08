//! Shared pieces for every gymbro service: settings read from the environment and the error
//! type that handlers turn into HTTP answers.

pub mod config;
pub mod error;

pub use config::{Config, ConfigError};
pub use error::AppError;
