-- Server wave 1, after the dev push: the Supabase security advisor warns that public.exercises_no_delete (3000) has a
-- search_path that can change ("function_search_path_mutable"). The trigger only raises an error and names nothing,
-- so pinning the path to '' changes nothing it does and closes the path to look-alike objects.
alter function public.exercises_no_delete() set search_path = '';
