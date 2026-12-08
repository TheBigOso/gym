//! Deleting a deleted account's files from Supabase Storage (GYM-208).
//!
//! Storage files cannot be removed with SQL on Supabase; they go through the Storage API with the
//! project's secret key. The key lives only in the service's environment (`SUPABASE_SECRET_KEY`).

use std::collections::BTreeMap;
use std::fmt;
use std::time::Duration;

use gymbro_db::StorageFile;

#[derive(Debug, thiserror::Error)]
pub enum StorageError {
    #[error("SUPABASE_SECRET_KEY is not set, so Storage files cannot be deleted")]
    NoKey,
    #[error("storage delete in bucket {bucket} failed: {detail}")]
    Failed { bucket: String, detail: String },
}

/// Talks to `<SUPABASE_URL>/storage/v1`.
#[derive(Clone)]
pub struct StorageCleaner {
    http: reqwest::Client,
    base_url: String,
    secret_key: Option<String>,
}

impl fmt::Debug for StorageCleaner {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("StorageCleaner")
            .field("base_url", &self.base_url)
            .field("secret_key", &self.secret_key.as_ref().map(|_| "<hidden>"))
            .finish()
    }
}

impl StorageCleaner {
    pub fn new(supabase_url: &str, secret_key: Option<String>) -> Self {
        let http = reqwest::Client::builder()
            .timeout(Duration::from_secs(10))
            .build()
            .unwrap_or_default();
        Self {
            http,
            base_url: supabase_url.trim_end_matches('/').to_owned(),
            secret_key: secret_key.filter(|k| !k.trim().is_empty()),
        }
    }

    /// Deletes every file, one call per bucket. A file that is already gone is not an error
    /// (Storage answers 200 with the files it did remove). Any other answer is an error, so the
    /// caller can roll back and the person can try again.
    pub async fn delete_files(&self, files: &[StorageFile]) -> Result<usize, StorageError> {
        if files.is_empty() {
            return Ok(0);
        }
        let key = self.secret_key.as_deref().ok_or(StorageError::NoKey)?;
        let mut by_bucket: BTreeMap<&str, Vec<&str>> = BTreeMap::new();
        for f in files {
            by_bucket.entry(&f.bucket).or_default().push(&f.path);
        }
        for (bucket, paths) in &by_bucket {
            let failed = |detail: String| StorageError::Failed {
                bucket: (*bucket).to_owned(),
                detail,
            };
            let mut url = reqwest::Url::parse(&format!("{}/storage/v1/object", self.base_url))
                .map_err(|e| failed(e.to_string()))?;
            url.path_segments_mut()
                .map_err(|_| failed("base url cannot take a path".into()))?
                .push(bucket);
            let resp = self
                .http
                .delete(url)
                .header("apikey", key)
                .bearer_auth(key)
                .json(&serde_json::json!({ "prefixes": paths }))
                .send()
                .await
                .map_err(|e| failed(e.without_url().to_string()))?;
            let status = resp.status();
            if !status.is_success() {
                return Err(failed(format!("status {status}")));
            }
        }
        Ok(files.len())
    }
}
