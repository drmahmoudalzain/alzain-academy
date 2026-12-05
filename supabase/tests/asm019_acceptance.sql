-- ASM-019 acceptance checks for AI generation quotas.
-- Usage:
--   supabase db query --remote --yes --file supabase/tests/asm019_acceptance.sql
-- Ends with rollback.

begin;

create temp table asm019_result (payload jsonb);

select set_config(
  'request.jwt.claims',
  json_build_object('sub','129fc0a8-575d-415a-a1c1-8b061e384dcd','role','authenticated')::text,
  true
);

do $$
declare
  v_course bigint;
  v_exam bigint;
  v jsonb;
  i integer;
begin
  insert into public.courses (teacher_id, title, code, track, level)
  values (1, 'ASM-019 AI', 'ASM019-' || floor(random() * 100000)::text, 'bachelor', 1)
  returning id into v_course;
  insert into public.exams (course_id, title, audience, is_published)
  values (v_course, 'ASM-019 exam', 'bachelor', true)
  returning id into v_exam;

  v := public.ai_generation_quota(v_exam);
  if (v->'data'->>'used')::integer <> 0
     or (v->'data'->>'remaining')::integer <> 10
     or (v->'data'->>'allowed')::boolean is not true then
    raise exception 'initial quota: %', v;
  end if;

  v := public.ai_record_generation(v_exam, 5);
  if (v->>'ok')::boolean is not true or (v->'data'->>'used')::integer <> 1 then
    raise exception 'record: %', v;
  end if;

  begin
    perform public.ai_record_generation(v_exam, 0);
    raise exception 'expected invalid count';
  exception when others then
    null;
  end;
  v := public.ai_record_generation(v_exam, 11);
  if v->>'error' <> 'invalid_count' then raise exception 'invalid count: %', v; end if;

  for i in 1..9 loop
    v := public.ai_record_generation(v_exam, 1);
    if (v->>'ok')::boolean is not true then raise exception 'loop %: %', i, v; end if;
  end loop;

  v := public.ai_generation_quota(v_exam);
  if (v->'data'->>'remaining')::integer <> 0
     or (v->'data'->>'allowed')::boolean is not false then
    raise exception 'exhausted quota: %', v;
  end if;

  v := public.ai_record_generation(v_exam, 1);
  if v->>'error' <> 'quota_exceeded' then raise exception 'quota guard: %', v; end if;

  -- Another teacher cannot use the exam quota.
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub','0f525747-ced4-42c5-8944-29cb0a44636d','role','authenticated')::text,
    true
  );
  v := public.ai_generation_quota(v_exam);
  if v->>'error' <> 'not_allowed' then raise exception 'teacher guard: %', v; end if;

  insert into asm019_result (payload)
  values (jsonb_build_object('ok', true, 'quota_limit', 10, 'guard', true));
end $$;

select payload from asm019_result;
rollback;
