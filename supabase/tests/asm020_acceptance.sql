-- ASM-020 acceptance checks for AI essay grading suggestions.
-- Usage:
--   supabase db query --remote --yes --file supabase/tests/asm020_acceptance.sql
-- Ends with rollback.

begin;

create temp table asm020_result (payload jsonb);

select set_config(
  'request.jwt.claims',
  json_build_object('sub','129fc0a8-575d-415a-a1c1-8b061e384dcd','role','authenticated')::text,
  true
);

do $$
declare
  v_course bigint;
  v_exam bigint;
  v_essay bigint;
  v_mcq bigint;
  v_attempt bigint;
  v_pending bigint;
  v jsonb;
  v_context jsonb;
  i integer;
begin
  insert into public.courses (teacher_id, title, code, track, level)
  values (1, 'ASM-020 course', 'ASM020-' || floor(random() * 100000)::text, 'bachelor_f', 2)
  returning id into v_course;

  insert into public.exams (course_id, title, audience, is_published, max_attempts)
  values (v_course, 'ASM-020 exam', 'bachelor', true, 1)
  returning id into v_exam;

  insert into public.exam_questions (exam_id, text, type, points, position)
  values (v_exam, 'Essay question', 'essay', 20, 0)
  returning id into v_essay;
  insert into public.exam_questions (exam_id, text, type, options, correct_index, points, position)
  values (v_exam, 'MCQ', 'mcq', '["A","B"]'::jsonb, 0, 10, 1)
  returning id into v_mcq;

  insert into public.exam_attempts (exam_id, student_id, attempt_number, submitted_at, score, status)
  values (v_exam, 81, 1, now(), 10, 'submitted')
  returning id into v_attempt;
  insert into public.exam_answers (attempt_id, question_id, text)
  values (v_attempt, v_essay, 'إجابة الطالب المقالية');

  -- In-progress attempts are not reviewable.
  insert into public.exam_attempts (exam_id, student_id, attempt_number, status)
  values (v_exam, 81, 2, 'in_progress')
  returning id into v_pending;
  v := public.ai_essay_review_context(v_pending, v_essay);
  if v->>'error' <> 'attempt_not_submitted' then raise exception 'pending: %', v; end if;

  v_context := public.ai_essay_review_context(v_attempt, v_essay);
  if v_context->'data'->>'answer_text' <> 'إجابة الطالب المقالية'
     or (v_context->'data'->>'max_points')::numeric <> 20
     or v_context->'data'->>'question_text' <> 'Essay question' then
    raise exception 'context: %', v_context;
  end if;

  v := public.ai_essay_review_context(v_attempt, v_mcq);
  if v->>'error' <> 'question_not_found' then raise exception 'mcq context: %', v; end if;

  v := public.ai_essay_review_quota(v_attempt, v_essay);
  if (v->'data'->>'limit')::integer <> 30
     or (v->'data'->>'remaining')::integer <> 30
     or (v->'data'->>'allowed')::boolean is not true then
    raise exception 'initial quota: %', v;
  end if;

  v := public.ai_essay_review_record(v_attempt, v_essay);
  if (v->'data'->>'used')::integer <> 1
     or (v->'data'->>'remaining')::integer <> 29 then
    raise exception 'record: %', v;
  end if;

  -- Question-generation quota stays independent.
  v := public.ai_generation_quota(v_exam);
  if (v->'data'->>'used')::integer <> 0 then
    raise exception 'questions quota polluted: %', v;
  end if;

  for i in 1..29 loop
    v := public.ai_essay_review_record(v_attempt, v_essay);
    if (v->>'ok')::boolean is not true then raise exception 'loop %: %', i, v; end if;
  end loop;

  v := public.ai_essay_review_record(v_attempt, v_essay);
  if v->>'error' <> 'quota_exceeded' then raise exception 'quota guard: %', v; end if;

  -- Another teacher cannot read or record.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub','0f525747-ced4-42c5-8944-29cb0a44636d','role','authenticated')::text,
    true
  );
  v := public.ai_essay_review_context(v_attempt, v_essay);
  if v->>'error' <> 'not_allowed' then raise exception 'teacher guard: %', v; end if;

  v := public.ai_essay_review_record(v_attempt, v_essay);
  if v->>'error' <> 'not_allowed' then raise exception 'record guard: %', v; end if;

  insert into asm020_result (payload)
  values (jsonb_build_object('ok', true, 'limit', 30, 'guard', true));
end $$;

select payload from asm020_result;
rollback;
