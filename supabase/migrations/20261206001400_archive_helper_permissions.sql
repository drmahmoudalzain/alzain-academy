-- Security: archive snapshot helpers must not be callable by API roles.
-- Rollback: supabase/rollback/20261206001400_archive_helper_permissions.sql

begin;

revoke all on function public.archive_course_tables(bigint[]) from public, anon, authenticated;
revoke all on function public.archive_lecture_tables(bigint[]) from public, anon, authenticated;
revoke all on function public.archive_exam_tables(bigint[]) from public, anon, authenticated;
revoke all on function public.archive_append(jsonb, text, jsonb) from public, anon, authenticated;

notify pgrst, 'reload schema';

commit;
