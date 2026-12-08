use thiserror::Error;

/// Errors from the outside service clients.
#[derive(Debug, Error)]
pub enum ClientError {
    #[error("environment variable {0} is not set")]
    MissingEnv(&'static str),
    #[error("environment variable {name} is not valid: {reason}")]
    BadEnv { name: &'static str, reason: String },
    #[error("{service} request failed: {source}")]
    Http {
        service: &'static str,
        #[source]
        source: reqwest::Error,
    },
    #[error("{service} answered {status}: {body}")]
    Status {
        service: &'static str,
        status: u16,
        body: String,
    },
    #[error("{service} answer could not be read: {reason}")]
    Decode {
        service: &'static str,
        reason: String,
    },
    #[error("database error: {0}")]
    Db(#[from] sqlx::Error),
}

impl ClientError {
    pub(crate) fn http(service: &'static str) -> impl FnOnce(reqwest::Error) -> Self {
        move |source| ClientError::Http { service, source }
    }

    pub(crate) fn decode(service: &'static str) -> impl FnOnce(reqwest::Error) -> Self {
        move |e| ClientError::Decode {
            service,
            reason: e.to_string(),
        }
    }
}

/// Turns a non-success answer into `ClientError::Status`, keeping at most 2,000 characters of the body.
pub(crate) async fn check_status(
    service: &'static str,
    response: reqwest::Response,
) -> Result<reqwest::Response, ClientError> {
    if response.status().is_success() {
        return Ok(response);
    }
    let status = response.status().as_u16();
    let mut body = response.text().await.unwrap_or_default();
    if body.len() > 2000 {
        let mut cut = 2000;
        while !body.is_char_boundary(cut) {
            cut -= 1;
        }
        body.truncate(cut);
    }
    Err(ClientError::Status {
        service,
        status,
        body,
    })
}
