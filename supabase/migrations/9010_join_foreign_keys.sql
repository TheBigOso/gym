-- Server wave 1 joining (integrator): foreign keys between the streams.
-- * Training rows name a real exercise from the catalog (public.exercises). Exercises are never deleted (the catalog
--   refuses it; a retired one gets removed_at), so these keys never block a delete and old workouts keep their names.
-- * A held lift in the review queue (social stream) points at the real set it holds. When the set row itself goes
--   (Delete account, or the person's data purge), its review goes with it.
-- Each key is added NOT VALID and then validated, so on a database that already has rows the add is quick and the
-- check still runs over every old row (it fails loudly if any row names an unknown exercise or set).
-- The catalog seed (supabase/scripts/catalog/seed.sql) must be loaded before any training rows exist.

alter table public.session_exercises
  add constraint session_exercises_exercise_fk foreign key (exercise_id) references public.exercises (id) not valid;
alter table public.session_exercises validate constraint session_exercises_exercise_fk;

alter table public.set_logs
  add constraint set_logs_exercise_fk foreign key (exercise_id) references public.exercises (id) not valid;
alter table public.set_logs validate constraint set_logs_exercise_fk;

alter table public.saved_workout_exercises
  add constraint saved_workout_exercises_exercise_fk foreign key (exercise_id) references public.exercises (id) not valid;
alter table public.saved_workout_exercises validate constraint saved_workout_exercises_exercise_fk;

alter table public.favorites
  add constraint favorites_exercise_fk foreign key (exercise_id) references public.exercises (id) not valid;
alter table public.favorites validate constraint favorites_exercise_fk;

alter table public.lift_reviews
  add constraint lift_reviews_set_log_fk foreign key (set_log_id) references public.set_logs (id) on delete cascade not valid;
alter table public.lift_reviews validate constraint lift_reviews_set_log_fk;


-- No extra indexes on the exercise columns: exercise ids never change and exercises are never deleted, so the
-- database never has to look up training rows by exercise to check these keys.
