-- Server wave 1 joining (integrator): library_search (catalog stream, 3010) reads the real training tables.
-- The catalog stream wrote it before the training tables existed, so it looked them up by name at call time and
-- did not know about removed rows. Now it reads public.favorites and public.set_logs directly and skips every row
-- with deleted_at set (GYM-70.1, GYM-129). Same arguments and result as 3010; the search part is unchanged.
-- Plain words: Starred lists the caller's live stars; Recent lists exercises the caller checked a set of in the last
-- 30 days; nobody else's stars or sets are ever used.

create or replace function public.library_search(q text default '', groups text[] default null)
returns table (section text, id text, name text, muscle_group text, equipment text, last_done timestamptz)
language plpgsql stable set search_path = public, pg_temp as $$
#variable_conflict use_column
declare
  w text[] := public.catalog_typed_words(q);
  uid uuid := auth.uid();
  starred text[] := '{}';
  recent_ids text[] := '{}';
  recent_at timestamptz[] := '{}';
begin
  -- Live stars only: an unstarred exercise keeps its row with deleted_at set (so other devices learn about it).
  if uid is not null then
    select coalesce(array_agg(distinct f.exercise_id), '{}') into starred
      from public.favorites f
     where f.user_id = uid and f.deleted_at is null;
  end if;
  -- Recent: exercises with a checked set in the last 30 days, newest first. Removed sets, sets of a removed workout
  -- and planned rows that were never checked do not count. Only the caller's own sets (friends' shared sets are
  -- readable through row level security, so the person filter matters).
  if uid is not null then
    select coalesce(array_agg(r.exercise_id order by r.at desc), '{}'), coalesce(array_agg(r.at order by r.at desc), '{}')
      into recent_ids, recent_at
      from (select l.exercise_id, max(coalesce(l.logged_at, l.created_at)) as at
              from public.set_logs l
              join public.workout_sessions s on s.id = l.session_id and s.deleted_at is null
             where l.user_id = uid and s.user_id = uid
               and l.done and l.deleted_at is null
               and coalesce(l.logged_at, l.created_at) > now() - interval '30 days'
             group by l.exercise_id) r;
  end if;

  return query
  with words_by_group as (
    select g.name as muscle_group,
           public.catalog_words(g.name || ' ' || coalesce(string_agg(n.nickname, ' '), '')) as words
      from public.muscle_groups g
      left join public.muscle_group_nicknames n on n.muscle_group = g.name
     group by g.name
  ),
  matching as (
    select e.id, e.name, e.muscle_group, e.equipment
      from public.exercises e
      join words_by_group gw on gw.muscle_group = e.muscle_group
     where e.removed_at is null
       and (groups is null or e.muscle_group = any (groups))
       and not exists (select 1 from unnest(w) x
                        where e.search_text not like '% ' || x || '%' and gw.words not like '% ' || x || '%')
  ),
  rec as (
    select r.exercise_id, r.at, r.ord from unnest(recent_ids, recent_at) with ordinality as r(exercise_id, at, ord)
  )
  select s.section, s.id, s.name, s.muscle_group, s.equipment, s.last_done from (
    select 'starred'::text as section, m.id, m.name, m.muscle_group, m.equipment, rec.at as last_done,
           1 as part, row_number() over (order by lower(m.name), m.name, m.id) as pos
      from matching m left join rec on rec.exercise_id = m.id
     where m.id = any (starred)
    union all
    select 'recent', m.id, m.name, m.muscle_group, m.equipment, rec.at, 2, rec.ord
      from matching m join rec on rec.exercise_id = m.id
     where not (m.id = any (starred))
    union all
    select 'all', m.id, m.name, m.muscle_group, m.equipment, null, 3,
           row_number() over (order by lower(m.name), m.name, m.id)
      from matching m
     where not (m.id = any (starred)) and not (m.id = any (recent_ids))
  ) s
  order by s.part, s.pos;
end $$;
