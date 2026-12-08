//! GitHub client for developer tickets (GYM-43.3, GYM-77.3).
//!
//! Creating a ticket from an approved draft does two things with the same number: it adds the entry
//! to the tickets file (`frontend-tickets.md` by default) through the contents API, then opens the
//! GitHub issue titled "GYM-N: title". The file write uses the file's sha, so two tickets created at
//! once cannot take the same number: the second write is refused and retried with the next number.
//! The token is `GITHUB_TOKEN`; the repo is `GITHUB_REPO` (owner/name).

use serde::{Deserialize, Serialize};
use serde_json::json;

use crate::error::check_status;
use crate::{b64, env, http_client, ClientError};

const SERVICE: &str = "GitHub";
pub const DEFAULT_BASE_URL: &str = "https://api.github.com";
pub const DEFAULT_TICKETS_PATH: &str = "frontend-tickets.md";
const WRITE_TRIES: usize = 3;

#[derive(Clone)]
pub struct GitHubClient {
    http: reqwest::Client,
    base_url: String,
    token: String,
    /// owner/name
    pub repo: String,
    pub branch: String,
    pub tickets_path: String,
}

impl std::fmt::Debug for GitHubClient {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("GitHubClient")
            .field("base_url", &self.base_url)
            .field("repo", &self.repo)
            .finish_non_exhaustive()
    }
}

#[derive(Debug, Clone, Deserialize, PartialEq, Eq)]
pub struct Issue {
    pub number: u64,
    pub html_url: String,
    pub title: String,
    pub state: String,
    #[serde(default)]
    pub labels: Vec<Label>,
}

#[derive(Debug, Clone, Deserialize, PartialEq, Eq)]
pub struct Label {
    pub name: String,
}

/// An approved ticket to create.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct NewTicket {
    pub title: String,
    /// Bug, Change or New idea.
    pub kind: String,
    pub what_ryan_said: String,
    pub how_to_build: String,
    pub how_it_is_tested: String,
    /// Screen name when "attach the screen" was on.
    pub screen: Option<String>,
    /// Profile name#tag of the developer who sent it.
    pub sent_by: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CreatedTicket {
    pub number: u32,
    pub key: String,
    pub issue: Issue,
}

#[derive(Deserialize)]
struct FileContent {
    sha: String,
    content: String,
}

impl GitHubClient {
    pub fn new(
        base_url: impl Into<String>,
        token: impl Into<String>,
        repo: impl Into<String>,
    ) -> Self {
        Self {
            http: http_client(),
            base_url: base_url.into().trim_end_matches('/').to_string(),
            token: token.into(),
            repo: repo.into(),
            branch: "main".into(),
            tickets_path: DEFAULT_TICKETS_PATH.into(),
        }
    }

    /// `GITHUB_TOKEN` and `GITHUB_REPO` required; `GITHUB_BRANCH`, `GITHUB_TICKETS_PATH` and
    /// `GITHUB_API_URL` optional.
    pub fn from_env() -> Result<Self, ClientError> {
        let mut client = Self::new(
            env::or_default("GITHUB_API_URL", DEFAULT_BASE_URL),
            env::required("GITHUB_TOKEN")?,
            env::required("GITHUB_REPO")?,
        );
        client.branch = env::or_default("GITHUB_BRANCH", "main");
        client.tickets_path = env::or_default("GITHUB_TICKETS_PATH", DEFAULT_TICKETS_PATH);
        Ok(client)
    }

    fn request(&self, method: reqwest::Method, path: &str) -> reqwest::RequestBuilder {
        self.http
            .request(
                method,
                format!("{}/repos/{}/{}", self.base_url, self.repo, path),
            )
            .bearer_auth(&self.token)
            .header("Accept", "application/vnd.github+json")
            .header("X-GitHub-Api-Version", "2022-11-28")
    }

    pub async fn create_issue(
        &self,
        title: &str,
        body: &str,
        labels: &[String],
    ) -> Result<Issue, ClientError> {
        let response = self
            .request(reqwest::Method::POST, "issues")
            .json(&json!({ "title": title, "body": body, "labels": labels }))
            .send()
            .await
            .map_err(ClientError::http(SERVICE))?;
        check_status(SERVICE, response)
            .await?
            .json()
            .await
            .map_err(ClientError::decode(SERVICE))
    }

    /// The latest issues with a label, open and closed, for "Recent tickets" (GYM-43).
    pub async fn recent_issues(&self, label: &str, count: u8) -> Result<Vec<Issue>, ClientError> {
        let response = self
            .request(reqwest::Method::GET, "issues")
            .query(&[
                ("labels", label),
                ("state", "all"),
                ("per_page", &count.to_string()),
                ("sort", "created"),
                ("direction", "desc"),
            ])
            .send()
            .await
            .map_err(ClientError::http(SERVICE))?;
        check_status(SERVICE, response)
            .await?
            .json()
            .await
            .map_err(ClientError::decode(SERVICE))
    }

    async fn read_file(&self, path: &str) -> Result<(String, String), ClientError> {
        let response = self
            .request(reqwest::Method::GET, &format!("contents/{path}"))
            .query(&[("ref", self.branch.as_str())])
            .send()
            .await
            .map_err(ClientError::http(SERVICE))?;
        let file: FileContent = check_status(SERVICE, response)
            .await?
            .json()
            .await
            .map_err(ClientError::decode(SERVICE))?;
        let bytes = b64::decode(&file.content).ok_or(ClientError::Decode {
            service: SERVICE,
            reason: "file content is not base64".into(),
        })?;
        let text = String::from_utf8(bytes).map_err(|_| ClientError::Decode {
            service: SERVICE,
            reason: "file is not UTF-8".into(),
        })?;
        Ok((text, file.sha))
    }

    /// Writes the file only if it still has `sha`. Ok(false) means someone else wrote it first.
    async fn write_file(
        &self,
        path: &str,
        text: &str,
        sha: &str,
        message: &str,
    ) -> Result<bool, ClientError> {
        let response = self
            .request(reqwest::Method::PUT, &format!("contents/{path}"))
            .json(&json!({
                "message": message,
                "content": b64::encode(text.as_bytes()),
                "sha": sha,
                "branch": self.branch,
            }))
            .send()
            .await
            .map_err(ClientError::http(SERVICE))?;
        if matches!(response.status().as_u16(), 409 | 422) {
            return Ok(false);
        }
        check_status(SERVICE, response).await?;
        Ok(true)
    }

    /// Approve in the developer panel (GYM-77.3): next GYM number, tickets file entry, then the
    /// GitHub issue with the same number.
    pub async fn create_ticket(&self, ticket: &NewTicket) -> Result<CreatedTicket, ClientError> {
        for _ in 0..WRITE_TRIES {
            let (text, sha) = self.read_file(&self.tickets_path).await?;
            let number = next_ticket_number(&text);
            let key = format!("GYM-{number}");
            let mut updated = text.clone();
            if !updated.ends_with('\n') {
                updated.push('\n');
            }
            updated.push_str(&ticket_entry(&key, ticket));
            let message = format!("{key}: {} (from the developer panel)", ticket.title);
            if !self
                .write_file(&self.tickets_path, &updated, &sha, &message)
                .await?
            {
                continue;
            }
            let labels = vec![
                label_for_kind(&ticket.kind).to_string(),
                "developer-panel".to_string(),
            ];
            let issue = self
                .create_issue(
                    &format!("{key}: {}", ticket.title),
                    &issue_body(&key, ticket, &self.tickets_path),
                    &labels,
                )
                .await?;
            return Ok(CreatedTicket { number, key, issue });
        }
        Err(ClientError::Status {
            service: SERVICE,
            status: 409,
            body: "the tickets file kept changing; try again".into(),
        })
    }
}

/// The highest GYM-N (top-level number) in the file plus one. Sub-tasks like GYM-43.3 count as 43.
pub fn next_ticket_number(text: &str) -> u32 {
    let mut highest = 0;
    let bytes = text.as_bytes();
    let mut i = 0;
    while let Some(found) = text[i..].find("GYM-") {
        let start = i + found + 4;
        let mut end = start;
        while end < bytes.len() && bytes[end].is_ascii_digit() {
            end += 1;
        }
        if let Ok(n) = text[start..end].parse::<u32>() {
            highest = highest.max(n);
        }
        i = start;
    }
    highest + 1
}

fn label_for_kind(kind: &str) -> &'static str {
    match kind {
        "Bug" => "bug",
        "New idea" => "needs-approval",
        _ => "change",
    }
}

fn ticket_entry(key: &str, t: &NewTicket) -> String {
    let screen = t
        .screen
        .as_deref()
        .map(|s| format!("**Screen:** {s}\n"))
        .unwrap_or_default();
    format!(
        "\n### {key}: {title}\n**Kind:** {kind}\n**Sent by:** {by} (developer panel)\n{screen}**What Ryan said**\n{said}\n\n**How to build it**\n{build}\n\n**How it is tested**\n{test}\n",
        title = t.title,
        kind = t.kind,
        by = t.sent_by,
        said = t.what_ryan_said,
        build = t.how_to_build,
        test = t.how_it_is_tested,
    )
}

fn issue_body(key: &str, t: &NewTicket, path: &str) -> String {
    format!(
        "{key}, added to `{path}` from the developer panel by {by}.\n\n**Kind:** {kind}\n\n**What Ryan said**\n{said}\n\n**How to build it**\n{build}\n\n**How it is tested**\n{test}\n",
        by = t.sent_by,
        kind = t.kind,
        said = t.what_ryan_said,
        build = t.how_to_build,
        test = t.how_it_is_tested,
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn next_number_reads_the_highest() {
        assert_eq!(
            next_ticket_number("GYM-00 GYM-38 GYM-43.3 GYM-207: x GYM-99"),
            208
        );
        assert_eq!(next_ticket_number("nothing here"), 1);
        assert_eq!(next_ticket_number("GYM-"), 1);
    }
}
