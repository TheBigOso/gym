//! gymbro worker (stream 6, server wave 1): scheduled jobs and the RevenueCat event apply.
//!
//! Jobs (each one can also be run once from the command line, see main.rs):
//! - `stamp`: holds suspicious new sets for review (lift_hold_reasons, lift_reviews) and stamps
//!   set_logs.logged_on_pro and workout_sessions.logged_on_pro from pro_periods by when each set was
//!   lifted (GYM-151, GYM-21.3).
//! - `ranks`: refreshes leaderboard_rows (GYM-68.1, GYM-151, GYM-149).
//! - `expire`: turns Pro off at ends_at through service_set_entitlement (GYM-117).
//! - `notices`: the 30, 14 and 3 day Pro end email and push, each once (GYM-200).
//! - `pushes`: reply notices (GYM-136) to the phone, each once, following notification_prefs (GYM-244).
//! - `hashes`: keeps findable_hashes in step with sign-in emails and profile phones (GYM-20).
//! - `cleanup`: purge_removed_saved_workouts() (GYM-201) and unconfirmed accounts after 7 days (GYM-102).
//!
//! Every job is safe to run twice at once or again after a restart: each change is idempotent or
//! guarded by a key in the database.

pub mod billing;
pub mod jobs;
pub mod schedule;

pub use jobs::JobError;
