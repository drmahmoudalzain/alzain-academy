-- Make other-track grades consume academic policies.
-- Rollback: supabase/rollback/20261208000700_student_grades_policies.sql

begin;

create or replace function public.student_grades()
returns jsonb
language plpgsql
stable
security definer
set search_path = 'public'
as $$
declare
  v_uid bigint := public.current_user_id();
  v_track text;
  v_result jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not authenticated');
  end if;

  select u.track into v_track from public.users u where u.id = v_uid;

  if v_track not in ('equiv', 'external', 'grad') then
    return public.student_grades_bachelor();
  end if;

  with courses_rows as (
    select c.id, c.title, c.code, c.color,
           (select count(*)
              from public.exams e
             where e.course_id = c.id
               and e.audience = 'other'
               and e.is_published = true) as assignments_count,
           (select count(*)
              from public.exams e
              join public.exam_attempts a
                on a.exam_id = e.id
               and a.student_id = v_uid
               and a.submitted_at is not null
             where e.course_id = c.id
               and e.audience = 'other'
               and e.is_published = true) as completed_count,
           (select coalesce(sum(score), 0)
              from (
                select coalesce(a.score, 0) as score
                  from public.exams e
                  join public.exam_attempts a
                    on a.exam_id = e.id
                   and a.student_id = v_uid
                   and a.submitted_at is not null
                 where e.course_id = c.id
                   and e.audience = 'other'
                   and e.is_published = true
                 order by coalesce(a.score, 0) desc
                 limit coalesce(public.academic_policy_numeric('assignment_count_cap')::int, 10)
              ) s) as points_earned
      from public.courses c
      join public.enrollments en
        on en.course_id = c.id
       and en.student_id = v_uid
       and en.status = 'active'
     where c.track in ('equiv', 'external', 'grad')
       and coalesce(c.archived, false) = false
  ),
  final as (
    select r.*,
           least(
             coalesce(public.academic_policy_numeric('course_target_points'), 300),
             greatest(0, r.points_earned)
           ) as points_capped,
           round(
             least(
               coalesce(public.academic_policy_numeric('course_target_points'), 300),
               greatest(0, r.points_earned)
             )
             / nullif(coalesce(public.academic_policy_numeric('course_target_points'), 300), 0)
             * 100,
             2
           ) as final_pct,
           case
             when r.assignments_count >= coalesce(public.academic_policy_numeric('assignment_count_cap'), 10)
              and r.completed_count >= coalesce(public.academic_policy_numeric('assignment_count_cap'), 10)
             then 'complete'
             else 'incomplete'
           end as status
      from courses_rows r
  )
  select jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'gpa', coalesce((
        select round(avg(case
          when final_pct >= 90 then 4.0 when final_pct >= 85 then 3.7
          when final_pct >= 80 then 3.3 when final_pct >= 75 then 3.0
          when final_pct >= 70 then 2.7 when final_pct >= 65 then 2.3
          when final_pct >= 60 then 2.0 else 1.0 end), 2)
        from final where status = 'complete' and final_pct > 0
      ), 0),
      'average', coalesce((
        select round(avg(final_pct)) from final where status = 'complete' and final_pct > 0
      ), 0),
      'courses_count', (select count(*) from final),
      'completed_count', (select count(*) from final where status = 'complete'),
      'courses', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', f.id, 'title', f.title, 'code', f.code, 'color', f.color,
          'exam_pct', 0,
          'assignment_pct', f.final_pct,
          'attendance_pct', 0,
          'interaction_pct', 0,
          'final_pct', f.final_pct,
          'points_earned', f.points_capped,
          'points_total', coalesce(public.academic_policy_numeric('course_target_points'), 300),
          'status', f.status,
          'letter', case
            when f.final_pct >= 90 then 'A' when f.final_pct >= 85 then 'A-'
            when f.final_pct >= 80 then 'B+' when f.final_pct >= 75 then 'B'
            when f.final_pct >= 70 then 'B-' when f.final_pct >= 65 then 'C+'
            when f.final_pct >= 60 then 'C' else 'D' end,
          'lectures_count', (select count(*) from public.lectures l where l.course_id = f.id),
          'exams_count', 0,
          'assignments_count', f.assignments_count
        ) order by f.code)
        from final f
      ), '[]'::jsonb),
      'distribution', jsonb_build_object(
        'excellent', (select count(*) from final where final_pct >= 90),
        'very_good', (select count(*) from final where final_pct >= 80 and final_pct < 90),
        'good', (select count(*) from final where final_pct >= 70 and final_pct < 80),
        'pass', (select count(*) from final where final_pct >= 60 and final_pct < 70),
        'low', (select count(*) from final where final_pct > 0 and final_pct < 60)
      )
    )
  ) into v_result;

  return v_result;
end;
$$;

notify pgrst, 'reload schema';

commit;
