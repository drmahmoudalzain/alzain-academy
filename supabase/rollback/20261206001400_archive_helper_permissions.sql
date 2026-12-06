-- Rollback archive helper permission hardening.
begin;

grant execute on function public.archive_course_tables(bigint[]) to public;
grant execute on function public.archive_lecture_tables(bigint[]) to public;
grant execute on function public.archive_exam_tables(bigint[]) to public;
grant execute on function public.archive_append(jsonb, text, jsonb) to public;

notify pgrst, 'reload schema';

commit;
