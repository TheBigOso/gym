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

/// Heading before the build steps in a ticket description from the developer panel.
pub const HOW_TO_BUILD_HEADING: &str = "How to build it";
/// Heading before the checks in a ticket description from the developer panel.
pub const HOW_IT_IS_TESTED_HEADING: &str = "How it is tested";
/// What a description part says when the developer left it out.
pub const NOT_WRITTEN_YET: &str = "Not written yet.";

/// The one plain-text description the panel shows and edits (`POST /v1/dev/tickets/draft`): what
/// was asked, then the build steps and the checks under their headings. [`NewTicket::from_description`]
/// splits it back.
pub fn draft_description(
    what_ryan_said: &str,
    how_to_build: &str,
    how_it_is_tested: &str,
) -> String {
    format!(
        "{}\n\n{HOW_TO_BUILD_HEADING}\n{}\n\n{HOW_IT_IS_TESTED_HEADING}\n{}",
        what_ryan_said.trim(),
        how_to_build.trim(),
        how_it_is_tested.trim()
    )
}

impl NewTicket {
    /// A ticket from the panel's form: the description may hold the "How to build it" and "How it is
    /// tested" parts (as [`draft_description`] writes them); a part that is missing or empty says
    /// [`NOT_WRITTEN_YET`], so a hand-written description still makes a whole ticket.
    pub fn from_description(
        title: &str,
        kind: &str,
        description: &str,
        screen: Option<String>,
        sent_by: &str,
    ) -> Self {
        let text = description.replace("\r\n", "\n");
        let (said, rest) = split_heading(&text, HOW_TO_BUILD_HEADING);
        let (build, test) = match rest {
            Some(rest) => {
                let (build, test) = split_heading(rest, HOW_IT_IS_TESTED_HEADING);
                (Some(build), test)
            }
            None => {
                let (said_only, test) = split_heading(said, HOW_IT_IS_TESTED_HEADING);
                return Self::from_parts(title, kind, said_only, None, test, screen, sent_by);
            }
        };
        Self::from_parts(title, kind, said, build, test, screen, sent_by)
    }

    fn from_parts(
        title: &str,
        kind: &str,
        said: &str,
        build: Option<&str>,
        test: Option<&str>,
        screen: Option<String>,
        sent_by: &str,
    ) -> Self {
        let part = |p: Option<&str>| {
            let p = p.unwrap_or("").trim();
            if p.is_empty() {
                NOT_WRITTEN_YET.to_string()
            } else {
                p.to_string()
            }
        };
        Self {
            title: title.trim().to_string(),
            kind: kind.to_string(),
            what_ryan_said: part(Some(said)),
            how_to_build: part(build),
            how_it_is_tested: part(test),
            screen,
            sent_by: sent_by.to_string(),
        }
    }
}

impl NewTicket {
    /// A copy whose typed text cannot hold a [`client_marker`]: a description that pastes another
    /// ticket's marker would otherwise let a resend of that other Create tap answer this ticket.
    fn without_markers(&self) -> Self {
        let defuse = |s: &str| s.replace(MARKER_WORD, "gymbro client id");
        Self {
            title: defuse(&self.title),
            kind: defuse(&self.kind),
            what_ryan_said: defuse(&self.what_ryan_said),
            how_to_build: defuse(&self.how_to_build),
            how_it_is_tested: defuse(&self.how_it_is_tested),
            screen: self.screen.as_deref().map(defuse),
            sent_by: defuse(&self.sent_by),
        }
    }
}

/// Splits at the first line that is exactly `heading`: (before, Some(after)) or (all, None).
fn split_heading<'a>(text: &'a str, heading: &str) -> (&'a str, Option<&'a str>) {
    let mut offset = 0;
    for line in text.split_inclusive('\n') {
        if line.trim() == heading {
            return (&text[..offset], Some(&text[offset + line.len()..]));
        }
        offset += line.len();
    }
    (text, None)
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

    /// The number the next ticket would take now (highest GYM-N in the tickets file plus one), for
    /// the panel's "next number". The real number is only taken by [`Self::create_ticket`].
    pub async fn next_number(&self) -> Result<u32, ClientError> {
        let (text, _) = self.read_file(&self.tickets_path).await?;
        Ok(next_ticket_number(&text))
    }

    /// Approve in the developer panel (GYM-77.3): next GYM number, tickets file entry, then the
    /// GitHub issue with the same number.
    pub async fn create_ticket(&self, ticket: &NewTicket) -> Result<CreatedTicket, ClientError> {
        self.create_ticket_inner(ticket, None).await
    }

    /// [`Self::create_ticket`] for one Create tap, safe to call again for the same `client_id`:
    /// the tickets file entry and the issue body carry [`client_marker`]. With `look_first` (a
    /// resend whose first try may have reached GitHub) the recent developer panel issues are
    /// searched for the marker and a found issue is answered without creating anything. A file
    /// entry that already has the marker (the first try wrote the file but never made the issue)
    /// keeps its number instead of taking a new one.
    pub async fn create_ticket_once(
        &self,
        ticket: &NewTicket,
        client_id: &str,
        look_first: bool,
    ) -> Result<CreatedTicket, ClientError> {
        let marker = client_marker(client_id);
        if look_first {
            if let Some(issue) = self.find_issue_with_marker(&marker).await? {
                let number = issue_key_number(&issue.title).ok_or(ClientError::Decode {
                    service: SERVICE,
                    reason: format!("issue {} title has no GYM number", issue.number),
                })?;
                return Ok(CreatedTicket {
                    number,
                    key: format!("GYM-{number}"),
                    issue,
                });
            }
        }
        self.create_ticket_inner(ticket, Some(&marker)).await
    }

    /// The newest developer panel issue (of the latest [`MARKER_LOOKBACK`], open or closed) whose
    /// body holds `marker`.
    pub async fn find_issue_with_marker(&self, marker: &str) -> Result<Option<Issue>, ClientError> {
        let response = self
            .request(reqwest::Method::GET, "issues")
            .query(&[
                ("labels", PANEL_LABEL),
                ("state", "all"),
                ("per_page", &MARKER_LOOKBACK.to_string()),
                ("sort", "created"),
                ("direction", "desc"),
            ])
            .send()
            .await
            .map_err(ClientError::http(SERVICE))?;
        let issues: Vec<IssueWithBody> = check_status(SERVICE, response)
            .await?
            .json()
            .await
            .map_err(ClientError::decode(SERVICE))?;
        Ok(issues
            .into_iter()
            .find(|i| i.body.as_deref().is_some_and(|b| b.contains(marker)))
            .map(|i| i.issue))
    }

    async fn create_ticket_inner(
        &self,
        ticket: &NewTicket,
        marker: Option<&str>,
    ) -> Result<CreatedTicket, ClientError> {
        // Typed text can never carry a marker, so a lookup only ever finds the line added here.
        let ticket = &ticket.without_markers();
        for _ in 0..WRITE_TRIES {
            let (text, sha) = self.read_file(&self.tickets_path).await?;
            let earlier = marker.and_then(|m| entry_number_with_marker(&text, m));
            let number = match earlier {
                Some(n) => n,
                None => next_ticket_number(&text),
            };
            let key = format!("GYM-{number}");
            if earlier.is_none() {
                let mut updated = text.clone();
                if !updated.ends_with('\n') {
                    updated.push('\n');
                }
                updated.push_str(&ticket_entry(&key, ticket, marker));
                let message = format!("{key}: {} (from the developer panel)", ticket.title);
                if !self
                    .write_file(&self.tickets_path, &updated, &sha, &message)
                    .await?
                {
                    continue;
                }
            }
            let labels = vec![
                label_for_kind(&ticket.kind).to_string(),
                PANEL_LABEL.to_string(),
            ];
            let mut body = issue_body(&key, ticket, &self.tickets_path);
            if let Some(m) = marker {
                body.push_str(&format!("\n{m}\n"));
            }
            let issue = self
                .create_issue(&format!("{key}: {}", ticket.title), &body, &labels)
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

/// Label on every issue the developer panel opens.
pub const PANEL_LABEL: &str = "developer-panel";
/// How many recent developer panel issues [`GitHubClient::find_issue_with_marker`] looks through.
pub const MARKER_LOOKBACK: u8 = 50;

const MARKER_WORD: &str = "gymbro-client-id";

/// The hidden line that ties a tickets file entry and an issue to the Create tap that made them.
pub fn client_marker(client_id: &str) -> String {
    format!("<!-- {MARKER_WORD}: {client_id} -->")
}

#[derive(Deserialize)]
struct IssueWithBody {
    #[serde(flatten)]
    issue: Issue,
    #[serde(default)]
    body: Option<String>,
}

/// "GYM-208: title" -> 208.
fn issue_key_number(title: &str) -> Option<u32> {
    let rest = title.trim().strip_prefix("GYM-")?;
    let digits: String = rest.chars().take_while(char::is_ascii_digit).collect();
    digits.parse().ok()
}

/// The number of the tickets file entry ("### GYM-N: ...") that holds `marker`, if any.
fn entry_number_with_marker(text: &str, marker: &str) -> Option<u32> {
    let at = text.find(marker)?;
    let heading = text[..at].rfind("### GYM-")?;
    issue_key_number(&text[heading + 4..])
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

fn ticket_entry(key: &str, t: &NewTicket, marker: Option<&str>) -> String {
    let marker = marker.map(|m| format!("{m}\n")).unwrap_or_default();
    let screen = t
        .screen
        .as_deref()
        .map(|s| format!("**Screen:** {s}\n"))
        .unwrap_or_default();
    format!(
        "\n### {key}: {title}\n{marker}**Kind:** {kind}\n**Sent by:** {by} (developer panel)\n{screen}**What Ryan said**\n{said}\n\n**How to build it**\n{build}\n\n**How it is tested**\n{test}\n",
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

    #[test]
    fn markers_find_their_entry_and_issue_number() {
        let m = client_marker("abc");
        let t = NewTicket::from_description("T", "Bug", "x", None, "a#1");
        let file = format!(
            "### GYM-7: old\n{}{}",
            ticket_entry("GYM-8", &t, Some(&m)),
            ticket_entry("GYM-9", &t, None)
        );
        assert_eq!(entry_number_with_marker(&file, &m), Some(8));
        assert_eq!(
            entry_number_with_marker(&file, &client_marker("other")),
            None
        );
        assert_eq!(issue_key_number("GYM-208: Blue"), Some(208));
        assert_eq!(issue_key_number("Blue"), None);
    }

    #[test]
    fn typed_text_cannot_carry_a_marker() {
        let stolen = client_marker("victim");
        let t = NewTicket::from_description(
            &format!("T {stolen}"),
            "Bug",
            &format!("pasted {stolen}"),
            Some(stolen.clone()),
            &stolen,
        )
        .without_markers();
        let mine = client_marker("mine");
        let file = ticket_entry("GYM-8", &t, Some(&mine));
        let body = issue_body("GYM-8", &t, "tickets.md");
        assert!(!file.contains(&stolen) && !body.contains(&stolen));
        assert_eq!(entry_number_with_marker(&file, &stolen), None);
        assert_eq!(entry_number_with_marker(&file, &mine), Some(8));
    }

    #[test]
    fn description_round_trips_through_the_form() {
        let text = draft_description(
            "The button is grey.",
            "1. Make it blue.",
            "Open the screen.",
        );
        let t = NewTicket::from_description(
            " Blue button ",
            "Bug",
            &text,
            Some("Home".into()),
            "Ryan#0001",
        );
        assert_eq!(t.title, "Blue button");
        assert_eq!(t.what_ryan_said, "The button is grey.");
        assert_eq!(t.how_to_build, "1. Make it blue.");
        assert_eq!(t.how_it_is_tested, "Open the screen.");
        assert_eq!(t.screen.as_deref(), Some("Home"));
    }

    #[test]
    fn hand_written_descriptions_still_make_a_whole_ticket() {
        let t = NewTicket::from_description("x", "Change", "Just words.", None, "a#1");
        assert_eq!(t.what_ryan_said, "Just words.");
        assert_eq!(t.how_to_build, NOT_WRITTEN_YET);
        assert_eq!(t.how_it_is_tested, NOT_WRITTEN_YET);
        let t = NewTicket::from_description(
            "x",
            "Change",
            "Words\r\nHow it is tested\r\nTap it.",
            None,
            "a#1",
        );
        assert_eq!(t.what_ryan_said, "Words");
        assert_eq!(t.how_to_build, NOT_WRITTEN_YET);
        assert_eq!(t.how_it_is_tested, "Tap it.");
        let t = NewTicket::from_description("x", "Bug", "", None, "a#1");
        assert_eq!(t.what_ryan_said, NOT_WRITTEN_YET);
    }
}
