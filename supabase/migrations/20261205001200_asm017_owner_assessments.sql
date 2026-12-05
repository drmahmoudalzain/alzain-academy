-- ASM-017: owner assessment overview with track/level filters,
-- 10/300 compliance, and publishing/submission monitoring.
-- Rollback: supabase/rollback/20261205001200_asm017_owner_assessments.sql

begin;

create or replace function public.owner_assessment_overview(
  p_track text default null,
  p_level integer default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  if public.current_user_id() is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;
  if not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  with courses as (
    select c.id, c.title, c.code, c.track, c.level, c.archived,
           u.name as teacher_name
      from public.courses c
      left join public.users u on u.id = c.teacher_id
     where coalesce(c.archived, false) = false
       and (p_track is null or c.track = p_track)
       and (p_level is null or c.level = p_level)
  ),
  assessment_rows as (
    select e.course_id,
           e.id,
           e.title,
           e.audience,
           e.exam_kind,
           e.is_published,
           e.target_points,
           e.created_at,
           (select count(*) from public.exam_questions q where q.exam_id = e.id) as question_count,
           (select coalesce(sum(q.points), 0) from public.exam_questions q where q.exam_id = e.id) as total_points,
           (select count(*) from public.exam_attempts a
             where a.exam_id = e.id and a.submitted_at is not null) as attempts_count,
           (select count(*) from public.exam_answers aa
              join public.exam_questions q on q.id = aa.question_id
              join public.exam_attempts a on a.id = aa.attempt_id
             where a.exam_id = e.id
               and a.submitted_at is not null
               and q.type = 'essay'
               and aa.points is null) as pending_essays,
           (select max(a.submitted_at) from public.exam_attempts a
             where a.exam_id = e.id and a.submitted_at is not null) as last_submission_at
      from public.exams e
      join courses c on c.id = e.course_id
  ),
  course_stats as (
    select c.*,
           (select count(*) from assessment_rows r
             where r.course_id = c.id and r.audience = 'bachelor') as exams_total,
           (select count(*) from assessment_rows r
             where r.course_id = c.id and r.audience = 'bachelor' and r.is_published) as exams_published,
           (select count(*) from assessment_rows r
             where r.course_id = c.id and r.audience = 'other') as assignments_total,
           (select count(*) from assessment_rows r
             where r.course_id = c.id and r.audience = 'other' and r.is_published) as assignments_published,
           (select coalesce(sum(r.total_points), 0) from assessment_rows r
             where r.course_id = c.id and r.audience = 'other' and r.is_published) as assignment_points,
           (select coalesce(sum(r.attempts_count), 0) from assessment_rows r
             where r.course_id = c.id) as attempts_total,
           (select coalesce(sum(r.pending_essays), 0) from assessment_rows r
             where r.course_id = c.id) as pending_essays,
           (select count(distinct a.id)
              from public.exam_attempts a
              join public.exams e on e.id = a.exam_id
              join public.exam_answers aa on aa.attempt_id = a.id
              join public.exam_questions q on q.id = aa.question_id
             where e.course_id = c.id
               and a.submitted_at is not null
               and q.type = 'essay'
               and aa.points is null) as pending_attempts,
           (select max(r.last_submission_at) from assessment_rows r
             where r.course_id = c.id) as last_submission_at,
           case
             when c.track in ('equiv', 'external', 'grad') then
               (select count(*) from assessment_rows r
                 where r.course_id = c.id and r.audience = 'other' and r.is_published) >= 10
               and (select coalesce(sum(r.total_points), 0) from assessment_rows r
                 where r.course_id = c.id and r.audience = 'other' and r.is_published) >= 300
             else null
           end as compliant
      from courses c
  )
  select jsonb_build_object(
    'stats', jsonb_build_object(
      'courses', (select count(*) from course_stats),
      'exams_total', (select coalesce(sum(exams_total), 0) from course_stats),
      'exams_published', (select coalesce(sum(exams_published), 0) from course_stats),
      'assignments_total', (select coalesce(sum(assignments_total), 0) from course_stats),
      'assignments_published', (select coalesce(sum(assignments_published), 0) from course_stats),
      'compliant_courses', (select count(*) from course_stats where compliant is true),
      'attempts', (select coalesce(sum(attempts_total), 0) from course_stats),
      'pending_essays', (select coalesce(sum(pending_essays), 0) from course_stats),
      'pending_attempts', (select coalesce(sum(pending_attempts), 0) from course_stats),
      'last_submission_at', (select max(last_submission_at) from course_stats)
    ),
    'courses', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id,
        'title', c.title,
        'code', c.code,
        'track', c.track,
        'level', c.level,
        'archived', c.archived,
        'teacher_name', c.teacher_name,
        'exams_total', c.exams_total,
        'exams_published', c.exams_published,
        'assignments_total', c.assignments_total,
        'assignments_published', c.assignments_published,
        'assignment_points', c.assignment_points,
        'attempts_total', c.attempts_total,
        'pending_essays', c.pending_essays,
        'pending_attempts', c.pending_attempts,
        'last_submission_at', c.last_submission_at,
        'compliant', c.compliant,
        'assessments', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', r.id,
            'title', r.title,
            'audience', r.audience,
            'exam_kind', r.exam_kind,
            'is_published', r.is_published,
            'target_points', r.target_points,
            'question_count', r.question_count,
            'total_points', r.total_points,
            'attempts_count', r.attempts_count,
            'pending_essays', r.pending_essays,
            'last_submission_at', r.last_submission_at
          ) order by r.created_at desc, r.id desc)
          from assessment_rows r
          where r.course_id = c.id
        ), '[]'::jsonb)
      ) order by c.code)
      from course_stats c
    ), '[]'::jsonb)
  ) into v_result;

  return jsonb_build_object('ok', true, 'data', v_result);
end;
$$;

revoke all on function public.owner_assessment_overview(text, integer) from public, anon;
grant execute on function public.owner_assessment_overview(text, integer) to authenticated;

notify pgrst, 'reload schema';

commit;
