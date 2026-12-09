-- GYM-241: the public exercise-models bucket for the 3D models (glb) of the top 250 exercises.
--
-- Files are named "<slug>/<first 12 characters of the file's sha256>.glb" (gymbro/src/data/model-manifest.json), so
-- a changed model gets a new path and a copy saved on a phone is never served in its place.
--
-- File rules in plain words (storage.objects, bucket exercise-models):
-- * Read a file: anyone, signed in or not. The models are the same for everyone and hold nothing private. The app
--   downloads them from the public address <project>/storage/v1/object/public/exercise-models/<path>, which the
--   Storage API serves for a public bucket without these rules; the read rule below also lets the app list or look
--   up a file with the publishable key.
-- * Add, replace or delete a file: nobody from the app. There is no insert, update or delete rule for anon or
--   authenticated, so row level security refuses them. Only the service (service_role, which is not bound by these
--   rules) uploads, from scripts/storage/upload-models.ps1 on Ryan's PC.
-- * The bucket is public, at most 5 MB a file (the biggest model is about 2.1 MB), model/gltf-binary only. The
--   Storage API enforces the size and type; these rules enforce who.
--
-- Only on a database that has Supabase Storage (a real project, or the local stand-in in tests/auth-stub.sql).

do $$
begin
  if to_regclass('storage.buckets') is null or to_regclass('storage.objects') is null then
    raise notice 'No Storage schema here: the exercise-models bucket is not made.';
    return;
  end if;

  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('exercise-models', 'exercise-models', true, 5242880, array['model/gltf-binary'])
  on conflict (id) do update set
    public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

  execute 'drop policy if exists exercise_models_read on storage.objects';
  execute $p$create policy exercise_models_read on storage.objects for select to anon, authenticated
    using (bucket_id = 'exercise-models')$p$;
end $$;
