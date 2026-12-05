-- Rollback for ASM-011: restore the original student_grades function.
begin;

drop function if exists public.student_grades();

alter function public.student_grades_bachelor() rename to student_grades;

revoke all on function public.student_grades() from public, anon, service_role;
grant execute on function public.student_grades() to authenticated;

notify pgrst, 'reload schema';

commit;
