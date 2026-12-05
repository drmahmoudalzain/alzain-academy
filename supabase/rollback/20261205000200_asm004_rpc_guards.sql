-- Rollback for ASM-004: remove assignment RPCs and restore the previous
-- student_exams/student_exam_take definitions.
-- Apply only if 20261205000200_asm004_rpc_guards.sql must be reverted.

begin;

drop function if exists public.student_assignment_quiz_submit(bigint);
drop function if exists public.student_assignment_take(bigint);
drop function if exists public.student_assignment_quizzes();

create or replace function public.student_exams()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_result jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not authenticated');
  end if;

  with rows as (
    select e.id, e.course_id, e.title, e.description, e.starts_at, e.ends_at,
           e.duration_min, e.exam_kind,
           c.title as course_title, c.code as course_code, c.color as course_color,
           a.id as attempt_id, a.status as attempt_status, a.score as attempt_score,
           a.submitted_at,
           (select count(*) from exam_questions q where q.exam_id = e.id) as questions_count,
           (select coalesce(sum(q.points), 0) from exam_questions q where q.exam_id = e.id) as total_points,
           case
             when a.id is not null and a.submitted_at is not null then 'completed'
             when a.id is not null and a.status = 'in_progress'
                  and now() between coalesce(e.starts_at, now() - interval '1 year')
                                and coalesce(e.ends_at + (e.duration_min || ' minutes')::interval, now() + interval '1 year') then 'open'
             when now() < coalesce(e.starts_at, now() + interval '1 year') then 'upcoming'
             else 'missed'
           end as computed_status
    from exams e
    join courses c on c.id = e.course_id
    join enrollments en on en.course_id = c.id and en.student_id = v_uid and en.status = 'active'
    left join exam_attempts a on a.exam_id = e.id and a.student_id = v_uid
    where e.is_published = true
  )
  select jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'stats', jsonb_build_object(
        'total', (select count(*) from rows),
        'completed', (select count(*) from rows where computed_status = 'completed'),
        'upcoming', (select count(*) from rows where computed_status = 'upcoming'),
        'open', (select count(*) from rows where computed_status = 'open'),
        'average', coalesce((
          select round(avg(case when total_points > 0 then (attempt_score * 100 / total_points) end))
          from rows where attempt_score is not null and total_points > 0
        ), 0)
      ),
      'courses', coalesce((
        select jsonb_agg(jsonb_build_object('id', c.id, 'title', c.title, 'code', c.code, 'color', c.color) order by c.code)
        from courses c
        join enrollments en on en.course_id = c.id and en.student_id = v_uid and en.status = 'active'
      ), '[]'::jsonb),
      'exams', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', r.id, 'course_id', r.course_id,
          'course_title', r.course_title, 'course_code', r.course_code, 'course_color', r.course_color,
          'title', r.title, 'description', r.description,
          'starts_at', r.starts_at, 'ends_at', r.ends_at, 'duration_min', r.duration_min,
          'exam_kind', r.exam_kind, 'questions_count', r.questions_count,
          'total_points', r.total_points, 'status', r.computed_status,
          'attempt_id', r.attempt_id, 'attempt_status', r.attempt_status,
          'score', r.attempt_score, 'submitted_at', r.submitted_at
        ) order by r.starts_at desc nulls last, r.id desc)
        from rows r
      ), '[]'::jsonb)
    )
  ) into v_result;

  return v_result;
end;
$$;

create or replace function public.student_exam_take(p_exam_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_exam record;
  v_attempt_id bigint;
  v_started_at timestamptz;
  v_result jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not authenticated');
  end if;

  select e.*, c.title as course_title, c.code as course_code,
         (select count(*) from exam_questions q where q.exam_id = e.id) as questions_count,
         (select coalesce(sum(q.points), 0) from exam_questions q where q.exam_id = e.id) as total_points
  into v_exam
  from exams e
  join courses c on c.id = e.course_id
  join enrollments en on en.course_id = c.id and en.student_id = v_uid and en.status = 'active'
  where e.id = p_exam_id and e.is_published = true
  limit 1;

  if v_exam.id is null then
    return jsonb_build_object('ok', false, 'error', 'exam_not_found');
  end if;

  select id into v_attempt_id from exam_attempts
  where exam_id = p_exam_id and student_id = v_uid limit 1;

  if v_attempt_id is null then
    if v_exam.starts_at is not null and now() < v_exam.starts_at then
      return jsonb_build_object('ok', false, 'error', 'exam_not_started');
    end if;
    if v_exam.ends_at is not null and now() > v_exam.ends_at + (v_exam.duration_min || ' minutes')::interval then
      return jsonb_build_object('ok', false, 'error', 'exam_closed');
    end if;
    insert into exam_attempts (exam_id, student_id, started_at, status)
    values (p_exam_id, v_uid, now(), 'in_progress')
    returning id into v_attempt_id;
  end if;

  select started_at into v_started_at from exam_attempts where id = v_attempt_id;

  select jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'attempt_id', v_attempt_id,
      'attempt_started_at', v_started_at,
      'exam', jsonb_build_object(
        'id', v_exam.id,
        'title', v_exam.title,
        'description', v_exam.description,
        'course_title', v_exam.course_title,
        'course_code', v_exam.course_code,
        'duration_min', v_exam.duration_min,
        'questions_count', v_exam.questions_count,
        'total_points', v_exam.total_points,
        'starts_at', v_exam.starts_at,
        'ends_at', v_exam.ends_at
      ),
      'questions', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', q.id,
          'type', q.type,
          'text', q.text,
          'options', q.options,
          'points', q.points,
          'position', q.position,
          'my_answer', (
            select jsonb_build_object(
              'choice_index', aa.choice_index,
              'choice_indices', aa.choice_indices,
              'text', aa.text
            )
            from exam_answers aa
            where aa.attempt_id = v_attempt_id and aa.question_id = q.id
            limit 1
          )
        ) order by q.position, q.id)
        from exam_questions q where q.exam_id = p_exam_id
      ), '[]'::jsonb)
    )
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.student_exams() from public, anon;
grant execute on function public.student_exams() to authenticated;

revoke all on function public.student_exam_take(bigint) from public, anon;
grant execute on function public.student_exam_take(bigint) to authenticated;

notify pgrst, 'reload schema';

commit;
