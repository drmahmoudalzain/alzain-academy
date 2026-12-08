-- Align exported point totals with the academy definition:
--   bachelor: attendance + interaction + exams.
--   equiv/external/grad: assignments only.
-- Rollback: supabase/rollback/20261208000200_student_points_definition.sql

begin;

create or replace function public.management_student_points()
returns table(
  student_id bigint,
  total_points numeric,
  attendance_points numeric,
  interaction_points numeric,
  assignment_points numeric,
  exam_points numeric
)
language sql
stable
security definer
set search_path = public
as $$
  with accessible as (
    select u.id, u.track
    from public.users u
    where u.role = 'student'
      and (
        public.is_owner()
        or public.is_assistant()
        or exists (
          select 1
          from public.enrollments e
          join public.courses c on c.id = e.course_id
          where e.student_id = u.id
            and c.teacher_id = public.current_user_id()
        )
      )
  ),
  ledger as (
    select
      pl.user_id,
      sum(case when pl.source_type = 'attendance' then pl.points else 0 end)::numeric as attendance,
      sum(case when pl.source_type = 'interaction' then pl.points else 0 end)::numeric as interaction,
      sum(case when pl.source_type = 'exam' then pl.points else 0 end)::numeric as exam
    from public.points_ledger pl
    join accessible a on a.id = pl.user_id
    group by pl.user_id
  ),
  other_course as (
    select
      e.student_id,
      e.course_id,
      least(300, greatest(0, coalesce((
        select sum(top.points)
        from (
          select pl.points
          from public.points_ledger pl
          where pl.user_id = e.student_id
            and pl.course_id = e.course_id
            and pl.source_type = 'assignment'
          order by pl.points desc
          limit 10
        ) top
      ), 0)))::numeric as points
    from public.enrollments e
    join public.courses c on c.id = e.course_id
    join accessible a on a.id = e.student_id
    where e.status = 'active'
      and coalesce(c.archived, false) = false
      and c.track in ('equiv', 'external', 'grad')
  ),
  other_total as (
    select student_id, sum(points)::numeric as total
    from other_course
    group by student_id
  )
  select
    a.id as student_id,
    case
      when a.track in ('equiv', 'external', 'grad') then coalesce(o.total, 0)
      else coalesce(l.attendance, 0)
        + coalesce(l.interaction, 0)
        + coalesce(l.exam, 0)
    end as total_points,
    case
      when a.track in ('equiv', 'external', 'grad') then 0
      else coalesce(l.attendance, 0)
    end as attendance_points,
    case
      when a.track in ('equiv', 'external', 'grad') then 0
      else coalesce(l.interaction, 0)
    end as interaction_points,
    case
      when a.track in ('equiv', 'external', 'grad') then coalesce(o.total, 0)
      else 0
    end as assignment_points,
    case
      when a.track in ('equiv', 'external', 'grad') then 0
      else coalesce(l.exam, 0)
    end as exam_points
  from accessible a
  left join ledger l on l.user_id = a.id
  left join other_total o on o.student_id = a.id
  order by a.id;
$$;

revoke all on function public.management_student_points() from public, anon;
grant execute on function public.management_student_points() to authenticated;

notify pgrst, 'reload schema';

commit;
