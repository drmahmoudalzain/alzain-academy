-- ASM-018 acceptance checks (run inside a transaction; ends with rollback).
-- Usage:
--   supabase db query --remote --yes --file supabase/tests/asm018_acceptance.sql
--
-- Covers: RLS draft/cross-track hiding, anonymous blocking, student/teacher
-- authorization guards, and exact-track assignment visibility.

begin;

create temp table asm018_result (payload jsonb);

select set_config(
  'request.jwt.claims',
  json_build_object('sub','129fc0a8-575d-415a-a1c1-8b061e384dcd','role','authenticated')::text,
  true
);

do $$
declare
  v_cf bigint;
  v_cm bigint;
  v_ce bigint;
  v_cg bigint;
  v_ef bigint;
  v_ef_draft bigint;
  v_em bigint;
  v_ee bigint;
  v_eg bigint;
  v_q bigint;
  v jsonb;
  v_count integer;
  v_ids text[];
begin
  insert into public.courses (teacher_id, title, code, track, level)
  values (1, 'ASM-018 F', 'ASM018F-' || floor(random() * 100000)::text, 'bachelor_f', 2)
  returning id into v_cf;
  insert into public.courses (teacher_id, title, code, track, level)
  values (1, 'ASM-018 M', 'ASM018M-' || floor(random() * 100000)::text, 'bachelor_m', 2)
  returning id into v_cm;
  insert into public.courses (teacher_id, title, code, track, level)
  values (1, 'ASM-018 E', 'ASM018E-' || floor(random() * 100000)::text, 'equiv', 1)
  returning id into v_ce;
  insert into public.courses (teacher_id, title, code, track, level)
  values (1, 'ASM-018 G', 'ASM018G-' || floor(random() * 100000)::text, 'grad', 1)
  returning id into v_cg;

  insert into public.enrollments (course_id, student_id, status) values
    (v_cf, 81, 'active'), (v_cm, 81, 'active'),
    (v_ce, 81, 'active'), (v_cg, 81, 'active');

  insert into public.exams (course_id, title, audience, is_published, duration_min)
  values (v_cf, 'F published', 'bachelor', true, 10)
  returning id into v_ef;
  insert into public.exam_questions (exam_id, text, type, options, correct_index, points, position)
  values (v_ef, 'Q', 'mcq', '["A","B"]'::jsonb, 0, 10, 0)
  returning id into v_q;

  insert into public.exams (course_id, title, audience, is_published)
  values (v_cf, 'F draft', 'bachelor', false)
  returning id into v_ef_draft;

  insert into public.exams (course_id, title, audience, is_published)
  values (v_cm, 'M published', 'bachelor', true)
  returning id into v_em;

  insert into public.exams (course_id, title, audience, exam_kind, is_published, target_points)
  values (v_ce, 'E assignment', 'other', 'assignment', true, 30)
  returning id into v_ee;
  insert into public.exam_questions (exam_id, text, type, points, position)
  values (v_ee, 'Essay', 'essay', 30, 0);

  insert into public.exams (course_id, title, audience, exam_kind, is_published, target_points)
  values (v_cg, 'G assignment', 'other', 'assignment', true, 30)
  returning id into v_eg;

  -- Student 81 is bachelor_f level 2.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub','4a825905-f6b8-49a1-b068-34fbc23a0402','role','authenticated')::text,
    true
  );

  v := public.student_exams();
  if (v->>'ok')::boolean is not true then raise exception 'student exams: %', v; end if;
  select array_agg(e->>'title') into v_ids
  from jsonb_array_elements(v->'data'->'exams') e;
  if not ('F published' = any(v_ids)) then raise exception 'own exam missing: %', v_ids; end if;
  if 'M published' = any(v_ids) or 'E assignment' = any(v_ids) then
    raise exception 'cross-track exam leaked: %', v_ids;
  end if;

  v := public.student_exam_take(v_em);
  if v->>'error' <> 'exam_not_found' then raise exception 'male take: %', v; end if;

  v := public.student_assignment_quizzes();
  if v->>'error' <> 'not_allowed' then raise exception 'bachelor assignments: %', v; end if;

  -- Direct RLS: published own exam only; draft and cross-track are hidden.
  execute 'set local role authenticated';
  select count(*) into v_count from public.exams where id = v_ef;
  if v_count <> 1 then raise exception 'rls own published: %', v_count; end if;
  select count(*) into v_count from public.exams where id = v_ef_draft;
  if v_count <> 0 then raise exception 'rls draft leaked: %', v_count; end if;
  select count(*) into v_count from public.exams where id = v_em;
  if v_count <> 0 then raise exception 'rls male leaked: %', v_count; end if;
  select count(*) into v_count from public.exams where id = v_ee;
  if v_count <> 0 then raise exception 'rls equiv leaked: %', v_count; end if;
  execute 'reset role';

  -- Unauthorized RPCs.
  v := public.assessment_create(v_cf, 'blocked');
  if v->>'error' <> 'not_allowed' then raise exception 'student create: %', v; end if;

  v := public.owner_assessment_overview();
  if v->>'error' <> 'not_allowed' then raise exception 'student owner report: %', v; end if;

  perform set_config(
    'request.jwt.claims',
    json_build_object('sub','0f525747-ced4-42c5-8944-29cb0a44636d','role','authenticated')::text,
    true
  );
  v := public.assessment_create(v_cf, 'blocked');
  if v->>'error' <> 'not_allowed' then raise exception 'other teacher create: %', v; end if;
  v := public.owner_assessment_overview();
  if v->>'error' <> 'not_allowed' then raise exception 'other teacher owner report: %', v; end if;

  -- Anonymous session.
  perform set_config('request.jwt.claims', '', true);
  v := public.student_exams();
  if v->>'error' <> 'not authenticated' and v->>'error' <> 'not_authenticated' then
    raise exception 'anonymous: %', v;
  end if;

  -- Other-track student: exact track only.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub','4a825905-f6b8-49a1-b068-34fbc23a0402','role','authenticated')::text,
    true
  );
  update public.users set track = 'equiv', level = 1 where id = 81;

  v := public.student_exams();
  if v->>'error' <> 'not_allowed' then raise exception 'equiv exams: %', v; end if;

  v := public.student_assignment_quizzes();
  if (v->>'ok')::boolean is not true then raise exception 'equiv list: %', v; end if;
  select array_agg(e->>'title') into v_ids
  from jsonb_array_elements(v->'data'->'assignments') e;
  if not ('E assignment' = any(v_ids)) then raise exception 'equiv assignment missing: %', v_ids; end if;
  if 'G assignment' = any(v_ids) then raise exception 'grad assignment leaked: %', v_ids; end if;

  v := public.student_assignment_take(v_eg);
  if v->>'error' <> 'exam_not_found' then raise exception 'grad take: %', v; end if;

  v := public.student_assignment_take(v_ee);
  if (v->>'ok')::boolean is not true then raise exception 'equiv take: %', v; end if;

  insert into asm018_result (payload)
  values (jsonb_build_object(
    'ok', true,
    'bachelor_visible', true,
    'draft_hidden', true,
    'cross_track_hidden', true,
    'anonymous_blocked', true
  ));
end $$;

select payload from asm018_result;
rollback;
