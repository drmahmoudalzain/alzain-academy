-- Rollback student point totals for management.
begin;

drop function if exists public.management_student_points();

notify pgrst, 'reload schema';

commit;
