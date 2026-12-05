-- Rollback for ASM-018: restore the previous exams_select policy.
begin;

drop policy if exists exams_select on public.exams;

create policy exams_select on public.exams
for select
to authenticated
using (
  public.is_owner()
  or public.is_assistant()
  or exists (
    select 1
      from public.courses c
     where c.id = exams.course_id
       and c.teacher_id = public.current_user_id()
  )
  or exists (
    select 1
      from public.enrollments e
     where e.course_id = exams.course_id
       and e.student_id = public.current_user_id()
       and e.status = 'active'
  )
);

notify pgrst, 'reload schema';

commit;
