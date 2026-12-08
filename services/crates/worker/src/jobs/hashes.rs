//! Keeps findable_hashes in step (GYM-20, GYM-162). Hash rule, the same as the phone's: lower-case
//! hex SHA-256 of the sign-in email trimmed and lower-cased, or of the profile phone in E.164 form
//! (spaces, dashes and brackets are removed first; anything that is then not E.164 is skipped).
//! Only people with a profile are findable. Whether someone may be found is checked at match time.

use sqlx::PgPool;

use super::JobError;

#[derive(Debug, Default, Clone, PartialEq, Eq)]
pub struct HashReport {
    pub added: i64,
    pub removed: i64,
}

pub async fn run(pool: &PgPool) -> Result<HashReport, JobError> {
    let (added, removed): (i64, i64) = sqlx::query_as(SYNC).fetch_one(pool).await?;
    Ok(HashReport { added, removed })
}

const SYNC: &str = "
with wanted as (
  select u.id as user_id, 'email'::text as kind,
         encode(sha256(convert_to(lower(trim(u.email)), 'UTF8')), 'hex') as hash
    from auth.users u join public.profiles p on p.id = u.id
   where u.email is not null and trim(u.email) <> ''
  union
  select p.id, 'phone', encode(sha256(convert_to(n.phone, 'UTF8')), 'hex')
    from public.profiles p
   cross join lateral (select regexp_replace(coalesce(p.phone, ''), '[\\s().-]', '', 'g') as phone) n
   where n.phone ~ '^\\+[1-9][0-9]{6,14}$'
), removed as (
  delete from public.findable_hashes f
   where not exists (select 1 from wanted w where w.user_id = f.user_id and w.kind = f.kind and w.hash = f.hash)
  returning 1
), added as (
  insert into public.findable_hashes (user_id, kind, hash)
  select user_id, kind, hash from wanted
  on conflict do nothing
  returning 1
)
select (select count(*) from added), (select count(*) from removed)";
