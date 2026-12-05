-- ASM-020: AI essay grading suggestions with quotas.
-- Suggestions are advisory only; the teacher must save the grade explicitly.
-- Rollback: supabase/rollback/20261205001600_asm020_ai_essay_review.sql

begin;

alter table public.ai_generation_usage
  add column if not exists kind text not null default 'questions'
    check (kind in ('questions', 'essay_review')),
  add column if not exists question_id bigint
    references public.exam_questions(id) on delete set null;

create index if not exists idx_ai_generation_usage_user_kind_day
  on public.ai_generation_usage (user_id, kind, created_at desc);

create or replace function public.ai_generation_quota(p_exam_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_exam public.exams;
  v_used integer := 0;
  v_limit integer := 10;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select * into v_exam from public.exams where id = p_exam_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  if not public.can_manage_course(v_exam.course_id) then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select count(*) into v_used
  from public.ai_generation_usage
  where user_id = v_uid
    and kind = 'questions'
    and created_at >= date_trunc('day', now());

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'used', v_used,
      'limit', v_limit,
      'remaining', greatest(0, v_limit - v_used),
      'allowed', v_used < v_limit
    )
  );
end;
$$;

create or replace function public.ai_record_generation(
  p_exam_id bigint,
  p_question_count integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_exam public.exams;
  v_used integer := 0;
  v_limit integer := 10;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select * into v_exam from public.exams where id = p_exam_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  if not public.can_manage_course(v_exam.course_id) then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  if p_question_count is null or p_question_count not between 1 and 10 then
    return jsonb_build_object('ok', false, 'error', 'invalid_count');
  end if;

  select count(*) into v_used
  from public.ai_generation_usage
  where user_id = v_uid
    and kind = 'questions'
    and created_at >= date_trunc('day', now());

  if v_used >= v_limit then
    return jsonb_build_object('ok', false, 'error', 'quota_exceeded');
  end if;

  insert into public.ai_generation_usage (user_id, exam_id, question_count, kind)
  values (v_uid, p_exam_id, p_question_count, 'questions');

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'used', v_used + 1,
      'limit', v_limit,
      'remaining', greatest(0, v_limit - v_used - 1)
    )
  );
end;
$$;

create or replace function public.ai_essay_review_context(
  p_attempt_id bigint,
  p_question_id bigint
)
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
  v_question public.exam_questions;
  v_course public.courses;
  v_student public.users;
  v_answer public.exam_answers;
  v_total numeric := 0;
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

  select * into v_answer
  from public.exam_answers
  where attempt_id = p_attempt_id and question_id = p_question_id;

  select * into v_course from public.courses where id = v_exam.course_id;
  select * into v_student from public.users where id = v_attempt.student_id;

  select coalesce(sum(q.points), 0) into v_total
  from public.exam_questions q where q.exam_id = v_exam.id;

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'attempt_id', v_attempt.id,
      'exam_id', v_exam.id,
      'exam_title', v_exam.title,
      'course_title', v_course.title,
      'course_code', v_course.code,
      'student_name', v_student.name,
      'question_id', v_question.id,
      'question_text', v_question.text,
      'max_points', v_question.points,
      'answer_text', v_answer.text,
      'attempt_score', v_attempt.score,
      'total_points', v_total
    )
  );
end;
$$;

create or replace function public.ai_essay_review_quota(
  p_attempt_id bigint,
  p_question_id bigint
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_context jsonb;
  v_used integer := 0;
  v_limit integer := 30;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  v_context := public.ai_essay_review_context(p_attempt_id, p_question_id);
  if (v_context->>'ok')::boolean is not true then
    return v_context;
  end if;

  select count(*) into v_used
  from public.ai_generation_usage
  where user_id = v_uid
    and kind = 'essay_review'
    and created_at >= date_trunc('day', now());

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'used', v_used,
      'limit', v_limit,
      'remaining', greatest(0, v_limit - v_used),
      'allowed', v_used < v_limit
    )
  );
end;
$$;

create or replace function public.ai_essay_review_record(
  p_attempt_id bigint,
  p_question_id bigint
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_context jsonb;
  v_exam_id bigint;
  v_used integer := 0;
  v_limit integer := 30;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  v_context := public.ai_essay_review_context(p_attempt_id, p_question_id);
  if (v_context->>'ok')::boolean is not true then
    return v_context;
  end if;
  v_exam_id := (v_context->'data'->>'exam_id')::bigint;

  select count(*) into v_used
  from public.ai_generation_usage
  where user_id = v_uid
    and kind = 'essay_review'
    and created_at >= date_trunc('day', now());

  if v_used >= v_limit then
    return jsonb_build_object('ok', false, 'error', 'quota_exceeded');
  end if;

  insert into public.ai_generation_usage (
    user_id, exam_id, question_id, question_count, kind
  )
  values (v_uid, v_exam_id, p_question_id, 1, 'essay_review');

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'used', v_used + 1,
      'limit', v_limit,
      'remaining', greatest(0, v_limit - v_used - 1)
    )
  );
end;
$$;

revoke all on function public.ai_essay_review_context(bigint, bigint) from public, anon;
grant execute on function public.ai_essay_review_context(bigint, bigint) to authenticated;

revoke all on function public.ai_essay_review_quota(bigint, bigint) from public, anon;
grant execute on function public.ai_essay_review_quota(bigint, bigint) to authenticated;

revoke all on function public.ai_essay_review_record(bigint, bigint) from public, anon;
grant execute on function public.ai_essay_review_record(bigint, bigint) to authenticated;

notify pgrst, 'reload schema';

commit;
