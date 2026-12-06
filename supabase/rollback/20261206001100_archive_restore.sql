-- Rollback archive snapshots and restore support.
begin;

drop function if exists public.management_restore_archive(bigint);
drop function if exists public.restore_archive_tables(jsonb);

drop function if exists public.management_archive_user(bigint);
drop function if exists public.management_archive_exam(bigint);
drop function if exists public.management_archive_lecture(bigint);
drop function if exists public.management_archive_course(bigint);

drop function if exists public.archive_exam_tables(bigint[]);
drop function if exists public.archive_lecture_tables(bigint[]);
drop function if exists public.archive_course_tables(bigint[]);
drop function if exists public.archive_append(jsonb, text, jsonb);

alter table public.archived_records
  drop column if exists restored_by,
  drop column if exists restored_at,
  drop column if exists is_restorable;

notify pgrst, 'reload schema';

commit;
