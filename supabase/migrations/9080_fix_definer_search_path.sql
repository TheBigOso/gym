-- Server wave 1 fixes from validation: security definer functions run with an empty search_path.
-- These three catalog functions (3000, 3020) used `public, pg_temp`; every name they use is already written with its
-- schema (public.catalog_state, public.exercises, public.exercise_youtube_videos; the rest is pg_catalog, which is
-- always searched), so pinning the path to '' changes nothing they do and closes the path to look-alike objects.
alter function public.catalog_pending_version() set search_path = '';
alter function public.catalog_mark_changed() set search_path = '';
alter function public.youtube_link_problem(text, text, boolean) set search_path = '';
