-- ASM-018: hide draft exams from students at the row level.
-- Rollback: supabase/rollback/20261205001300_asm018_security_hardening.sql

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
  or (
    exams.is_published = true
    and exists (
      select 1
        from public.enrollments e
        join public.courses c on c.id = e.course_id
        join public.users u on u.id = e.student_id
       where e.course_id = exams.course_id
         and e.student_id = public.current_user_id()
         and e.status = 'active'
         and (
           (c.track in ('equiv', 'external', 'grad') and u.track = c.track)
           or (
             c.track in ('bachelor', 'bachelor_m', 'bachelor_f')
             and (
               u.track = 'bachelor'
               or u.track = c.track
               or (u.track in ('bachelor_m', 'bachelor_f') and c.track = 'bachelor')
             )
           )
         )
    )
  )
);

notify pgrst, 'reload schema';

commit;
