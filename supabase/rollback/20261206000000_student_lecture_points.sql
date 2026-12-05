-- Rollback for student lecture points breakdown.
begin;

drop function if exists public.student_lecture_points();

notify pgrst, 'reload schema';

commit;
