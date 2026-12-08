-- Search (GYM-13.1, GYM-96.2, GYM-70.1). Matching follows the app (src/home/search.ts and
-- src/search-all/filter.ts): the typed text is split into words, and an exercise matches when every typed word
-- starts a word of its name or one of its nicknames. The trigram index on exercises.search_text keeps this fast.
-- Both functions run with the caller's rights, so row level security still applies to everything they read.
set search_path = public, extensions;

-- The typed words, as the app splits them.
create function public.catalog_typed_words(q text) returns text[]
language sql immutable parallel safe set search_path = pg_catalog as $$
  select coalesce(array_remove(string_to_array(btrim(regexp_replace(lower(coalesce(q, '')), '[^a-z0-9]+', ' ', 'g')), ' '), ''), '{}')
$$;

-- Home and top bar search (GYM-13, GYM-96): muscle groups first, then exercises.
-- A group matches when its name contains the typed text, or one of its nicknames starts with it ("pec" finds Chest).
-- Exercises are ranked like the app: the name starts with the typed text, then the name has every typed word,
-- then only a nickname matches; shorter names first. At most max_exercises exercise rows are returned;
-- total_exercises on every exercise row is the full count, so the app can say how many more there are.
-- fuzzy = true adds close spellings (trigram word similarity) only when nothing matched exactly.
create function public.search_catalog(q text, max_exercises integer default 8, fuzzy boolean default false)
returns table (kind text, id text, name text, muscle_group text, rank integer, total_exercises integer)
language sql stable set search_path = public, extensions, pg_temp as $$
  with t as (
    select public.catalog_typed_words(q) as w, array_to_string(public.catalog_typed_words(q), ' ') as joined
  ),
  grp as (
    select g.name, g.ord
      from public.muscle_groups g, t
     where cardinality(t.w) > 0
       and (lower(g.name) like '%' || t.joined || '%'
            or exists (select 1 from public.muscle_group_nicknames n
                        where n.muscle_group = g.name and n.nickname like t.joined || '%'))
  ),
  exact as (
    select e.id, e.name, e.muscle_group,
           case when e.name_words like ' ' || t.joined || '%' then 0
                when not exists (select 1 from unnest(t.w) x where e.name_words not like '% ' || x || '%') then 1
                else 2 end as rank
      from public.exercises e, t
     where cardinality(t.w) > 0
       and e.removed_at is null
       and not exists (select 1 from unnest(t.w) x where e.search_text not like '% ' || x || '%')
  ),
  near as (
    select e.id, e.name, e.muscle_group, 3 as rank, word_similarity(t.joined, e.search_text) as sim
      from public.exercises e, t
     where fuzzy
       and cardinality(t.w) > 0
       and length(t.joined) >= 3
       and not exists (select 1 from exact)
       and e.removed_at is null
       and t.joined <% e.search_text
  ),
  found as (
    select x.id, x.name, x.muscle_group, x.rank,
           row_number() over (order by x.rank, length(x.name), x.name, x.id) as pos,
           count(*) over () as total
      from exact x
    union all
    select c.id, c.name, c.muscle_group, c.rank,
           row_number() over (order by c.sim desc, length(c.name), c.name, c.id),
           count(*) over ()
      from near c
  )
  select kind, id, name, muscle_group, rank, total_exercises from (
    select 'group'::text as kind, g.name as id, g.name, g.name as muscle_group, 0 as rank, null::integer as total_exercises,
           0 as part, g.ord::bigint as pos
      from grp g
    union all
    select 'exercise', f.id, f.name, f.muscle_group, f.rank, f.total::integer, 1, f.pos
      from found f
     where f.pos <= greatest(coalesce(max_exercises, 8), 0)
  ) r
  order by part, pos
$$;
grant execute on function public.search_catalog(text, integer, boolean) to anon, authenticated, service_role;

-- Search all exercises and the Leaderboard exercise picker (GYM-70.1, GYM-129, GYM-132): the library narrowed
-- by the checked muscle groups (null = all nine) and the typed words, in three parts:
--   starred  the caller's starred exercises, A to Z
--   recent   every other exercise the caller logged a set for in the last 30 days, newest first (GYM-129)
--   all      every other matching exercise, A to Z
-- Here a typed word may also start a word for the exercise's muscle group ("pecs" lists Chest exercises).
-- Starred and recent read public.favorites (user_id, exercise_id) and public.set_logs (user_id, exercise_id,
-- created_at) from the training stream when those tables exist, always for the signed-in caller only and under
-- their row level security. Signed out, or before those tables exist, the list is all A to Z.
create function public.library_search(q text default '', groups text[] default null)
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
  if uid is not null and to_regclass('public.favorites') is not null then
    execute 'select coalesce(array_agg(distinct exercise_id), ''{}'') from public.favorites
              where user_id = $1 and exercise_id is not null'
      into starred using uid;
  end if;
  if uid is not null and to_regclass('public.set_logs') is not null then
    execute 'select coalesce(array_agg(exercise_id order by at desc), ''{}''), coalesce(array_agg(at order by at desc), ''{}'')
               from (select exercise_id, max(created_at) as at from public.set_logs
                      where user_id = $1 and created_at > now() - interval ''30 days''
                      group by exercise_id) r'
      into recent_ids, recent_at using uid;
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
grant execute on function public.library_search(text, text[]) to anon, authenticated, service_role;
