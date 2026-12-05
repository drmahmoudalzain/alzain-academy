-- ASM-016: essay grading, feedback, attempt recalculation, and audit.
-- Rollback: supabase/rollback/20261205001100_asm016_essay_grading.sql

begin;

create or replace function public.teacher_list_grading_queue(p_course_id bigint default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_data jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'attempt_id', s.attempt_id,
        'exam_id', s.exam_id,
        'exam_title', s.exam_title,
        'exam_kind', s.exam_kind,
        'audience', s.audience,
        'course_id', s.course_id,
        'course_title', s.course_title,
        'course_code', s.course_code,
        'student_id', s.student_id,
        'student_name', s.student_name,
        'platform_id', s.platform_id,
        'submitted_at', s.submitted_at,
        'attempt_number', s.attempt_number,
        'status', s.status,
        'score', s.score,
        'total_points', s.total_points,
        'essay_count', s.essay_count,
        'pending_essays', s.pending_essays
      )
      order by s.pending_essays desc, s.submitted_at desc, s.attempt_id desc
    ),
    '[]'::jsonb
  )
  into v_data
  from (
    select a.id as attempt_id,
           e.id as exam_id,
           e.title as exam_title,
           e.exam_kind,
           e.audience,
           e.course_id,
           c.title as course_title,
           c.code as course_code,
           a.student_id,
           u.name as student_name,
           u.platform_id,
           a.submitted_at,
           a.attempt_number,
           a.status,
           a.score,
           (select coalesce(sum(q.points), 0)
              from public.exam_questions q
             where q.exam_id = e.id) as total_points,
           (select count(*)
              from public.exam_questions q
             where q.exam_id = e.id and q.type = 'essay') as essay_count,
           (select count(*)
              from public.exam_questions q
             where q.exam_id = e.id
               and q.type = 'essay'
               and not exists (
                 select 1 from public.exam_answers aa
                 where aa.attempt_id = a.id
                   and aa.question_id = q.id
                   and aa.points is not null
               )) as pending_essays
      from public.exam_attempts a
      join public.exams e on e.id = a.exam_id
      join public.courses c on c.id = e.course_id
      join public.users u on u.id = a.student_id
     where a.submitted_at is not null
       and public.can_manage_course(e.course_id)
       and (p_course_id is null or e.course_id = p_course_id)
       and exists (
         select 1 from public.exam_questions q
         where q.exam_id = e.id and q.type = 'essay'
       )
  ) s;

  return jsonb_build_object('ok', true, 'attempts', v_data);
end;
$$;

create or replace function public.teacher_grading_detail(p_attempt_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_attempt public.exam_attempts;
  v_exam public.exams;
  v_course public.courses;
  v_student public.users;
  v_essays jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select * into v_attempt from public.exam_attempts where id = p_attempt_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  select * into v_exam from public.exams where id = v_attempt.exam_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  if not public.can_manage_course(v_exam.course_id) then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select * into v_course from public.courses where id = v_exam.course_id;
  select * into v_student from public.users where id = v_attempt.student_id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'answer_id', aa.id,
    'question_id', q.id,
    'question_text', q.text,
    'max_points', q.points,
    'points', aa.points,
    'feedback', aa.feedback,
    'answer_text', aa.text,
    'position', q.position
  ) order by q.position, q.id), '[]'::jsonb)
  into v_essays
  from public.exam_questions q
  left join public.exam_answers aa
    on aa.question_id = q.id and aa.attempt_id = v_attempt.id
  where q.exam_id = v_exam.id and q.type = 'essay';

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'attempt', jsonb_build_object(
        'id', v_attempt.id,
        'attempt_number', v_attempt.attempt_number,
        'status', v_attempt.status,
        'score', v_attempt.score,
        'started_at', v_attempt.started_at,
        'submitted_at', v_attempt.submitted_at,
        'graded_at', v_attempt.graded_at
      ),
      'exam', jsonb_build_object(
        'id', v_exam.id,
        'title', v_exam.title,
        'exam_kind', v_exam.exam_kind,
        'audience', v_exam.audience,
        'course_id', v_exam.course_id,
        'course_title', v_course.title,
        'course_code', v_course.code,
        'total_points', (select coalesce(sum(q.points), 0) from public.exam_questions q where q.exam_id = v_exam.id),
        'passing_score', v_exam.passing_score,
        'show_score', v_exam.show_score
      ),
      'student', jsonb_build_object(
        'id', v_student.id,
        'name', v_student.name,
        'platform_id', v_student.platform_id
      ),
      'essays', v_essays
    )
  );
end;
$$;

create or replace function public.teacher_grade_essay(
  p_attempt_id bigint,
  p_question_id bigint,
  p_points numeric,
  p_feedback text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_attempt public.exam_attempts;
  v_exam public.exams;
  v_question public.exam_questions;
  v_answer_id bigint;
  v_old_points numeric;
  v_pending integer := 0;
  v_score numeric := 0;
  v_status text;
  v_effective_course_id bigint;
  v_lecture_type text;
  v_cap integer;
  v_award_points integer;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select * into v_attempt from public.exam_attempts where id = p_attempt_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  if v_attempt.submitted_at is null then
    return jsonb_build_object('ok', false, 'error', 'attempt_not_submitted');
  end if;

  select * into v_exam from public.exams where id = v_attempt.exam_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  if not public.can_manage_course(v_exam.course_id) then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select * into v_question
  from public.exam_questions
  where id = p_question_id and exam_id = v_exam.id and type = 'essay';
  if not found then
    return jsonb_build_object('ok', false, 'error', 'question_not_found');
  end if;

  if p_points is null or p_points < 0 or p_points > v_question.points then
    return jsonb_build_object('ok', false, 'error', 'invalid_points');
  end if;

  select id, points into v_answer_id, v_old_points
  from public.exam_answers
  where attempt_id = p_attempt_id and question_id = p_question_id;

  insert into public.exam_answers (attempt_id, question_id, points, feedback)
  values (
    p_attempt_id,
    p_question_id,
    p_points,
    nullif(btrim(coalesce(p_feedback, '')), '')
  )
  on conflict (attempt_id, question_id) do update
    set points = excluded.points,
        feedback = excluded.feedback
  returning id into v_answer_id;

  select count(*) into v_pending
  from public.exam_questions q
  where q.exam_id = v_exam.id
    and q.type = 'essay'
    and not exists (
      select 1 from public.exam_answers aa
      where aa.attempt_id = p_attempt_id
        and aa.question_id = q.id
        and aa.points is not null
    );

  select coalesce(sum(coalesce(points, 0)), 0) into v_score
  from public.exam_answers
  where attempt_id = p_attempt_id;

  v_status := case when v_pending = 0 then 'graded' else 'submitted' end;

  update public.exam_attempts
     set score = v_score,
         status = v_status,
         graded_at = case when v_pending = 0 then now() else null end
   where id = p_attempt_id;

  if v_pending = 0 and v_exam.audience = 'other' then
    insert into public.points_ledger (
      user_id, course_id, source_type, source_id, source_detail, points
    )
    values (
      v_attempt.student_id,
      v_exam.course_id,
      'assignment',
      v_exam.id,
      'تصحيح واجب',
      least(30, greatest(0, round(v_score)))::integer
    )
    on conflict on constraint points_ledger_user_course_source_uniq do update
      set points = excluded.points,
          source_detail = excluded.source_detail;
  end if;

  if v_pending = 0 and v_exam.audience = 'bachelor' and v_exam.lecture_id is not null then
    select coalesce(
             public.course_for_student_lecture(v_exam.lecture_id, v_attempt.student_id),
             v_exam.course_id
           )
      into v_effective_course_id;

    select l.lecture_type into v_lecture_type
    from public.lectures l where l.id = v_exam.lecture_id;

    select (p.value #>> '{}')::integer into v_cap
    from public.academic_policies p
    where p.key = case
      when v_lecture_type = 'recorded' then 'recorded_exam_points'
      else 'lecture_exam_points'
    end;

    if v_cap is not null then
      v_award_points := least(v_score, v_cap)::integer;
      update public.points_ledger
         set points = v_award_points
       where user_id = v_attempt.student_id
         and course_id = v_effective_course_id
         and source_type = 'exam'
         and source_id = v_exam.id;
    end if;
  end if;

  insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
  values (
    v_uid,
    'teacher_grade_essay',
    'exam_answers',
    v_answer_id,
    jsonb_build_object(
      'attempt_id', p_attempt_id,
      'question_id', p_question_id,
      'old_points', v_old_points,
      'points', p_points,
      'pending_essays', v_pending,
      'attempt_score', v_score,
      'status', v_status
    )
  );

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'answer_id', v_answer_id,
      'score', v_score,
      'status', v_status,
      'pending_essays', v_pending
    )
  );
end;
$$;

revoke all on function public.teacher_list_grading_queue(bigint) from public, anon;
grant execute on function public.teacher_list_grading_queue(bigint) to authenticated;

revoke all on function public.teacher_grading_detail(bigint) from public, anon;
grant execute on function public.teacher_grading_detail(bigint) to authenticated;

revoke all on function public.teacher_grade_essay(bigint, bigint, numeric, text) from public, anon;
grant execute on function public.teacher_grade_essay(bigint, bigint, numeric, text) to authenticated;

notify pgrst, 'reload schema';

commit;
