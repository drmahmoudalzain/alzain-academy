-- ASM-007: assessment question authoring for the course teacher or owner.
-- Supports mcq, multi, truefalse, essay. Assignment questions cannot exceed 30 points.
-- Rollback: supabase/rollback/20261205000400_asm007_question_authoring.sql

begin;

create or replace function public.assessment_save_question(
  p_exam_id bigint,
  p_text text,
  p_question_id bigint default null,
  p_type text default 'mcq',
  p_options jsonb default null,
  p_correct_index integer default null,
  p_correct_indices jsonb default null,
  p_points numeric default 1,
  p_position integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_exam public.exams;
  v_id bigint;
  v_position integer;
  v_points numeric := coalesce(p_points, 1);
  v_options jsonb := p_options;
  v_correct_index integer := p_correct_index;
  v_correct_indices jsonb := p_correct_indices;
  v_existing numeric := 0;
  v_total numeric := 0;
  v_option_count integer;
  v_index integer;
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
  if nullif(btrim(coalesce(p_text, '')), '') is null then
    return jsonb_build_object('ok', false, 'error', 'text_required');
  end if;
  if p_type not in ('mcq', 'multi', 'truefalse', 'essay') then
    return jsonb_build_object('ok', false, 'error', 'bad_type');
  end if;
  if v_points <= 0 then
    return jsonb_build_object('ok', false, 'error', 'invalid_points');
  end if;

  if p_type = 'essay' then
    v_options := null;
    v_correct_index := null;
    v_correct_indices := null;
  elsif p_type = 'truefalse' then
    if v_options is null or jsonb_typeof(v_options) <> 'array' or jsonb_array_length(v_options) < 2 then
      v_options := '["صح","خطأ"]'::jsonb;
    end if;
    v_option_count := jsonb_array_length(v_options);
    if v_option_count <> 2 or v_correct_index is null or v_correct_index not between 0 and 1 then
      return jsonb_build_object('ok', false, 'error', 'bad_truefalse');
    end if;
    v_correct_indices := null;
  elsif p_type = 'mcq' then
    if v_options is null or jsonb_typeof(v_options) <> 'array' or jsonb_array_length(v_options) < 2 then
      return jsonb_build_object('ok', false, 'error', 'bad_options');
    end if;
    v_option_count := jsonb_array_length(v_options);
    if v_correct_index is null or v_correct_index not between 0 and v_option_count - 1 then
      return jsonb_build_object('ok', false, 'error', 'bad_correct_index');
    end if;
    v_correct_indices := null;
  elsif p_type = 'multi' then
    if v_options is null or jsonb_typeof(v_options) <> 'array' or jsonb_array_length(v_options) < 2 then
      return jsonb_build_object('ok', false, 'error', 'bad_options');
    end if;
    v_option_count := jsonb_array_length(v_options);
    if v_correct_indices is null
       or jsonb_typeof(v_correct_indices) <> 'array'
       or jsonb_array_length(v_correct_indices) = 0 then
      return jsonb_build_object('ok', false, 'error', 'bad_correct_indices');
    end if;
    for v_index in select value::integer from jsonb_array_elements_text(v_correct_indices) loop
      if v_index not between 0 and v_option_count - 1 then
        return jsonb_build_object('ok', false, 'error', 'bad_correct_indices');
      end if;
    end loop;
    v_correct_index := null;
  end if;

  if v_exam.audience = 'other' then
    select coalesce(sum(points), 0) into v_existing
    from public.exam_questions
    where exam_id = p_exam_id
      and (p_question_id is null or id <> p_question_id);

    if v_existing + v_points > 30 then
      return jsonb_build_object('ok', false, 'error', 'points_exceeded');
    end if;
  end if;

  if p_question_id is null then
    select coalesce(max(position), -1) + 1 into v_position
    from public.exam_questions where exam_id = p_exam_id;

    insert into public.exam_questions (
      exam_id, type, text, options, correct_index, correct_indices, points, position
    )
    values (
      p_exam_id, p_type, btrim(p_text), v_options, v_correct_index,
      v_correct_indices, v_points, coalesce(p_position, v_position)
    )
    returning id into v_id;
  else
    update public.exam_questions
       set type = p_type,
           text = btrim(p_text),
           options = v_options,
           correct_index = v_correct_index,
           correct_indices = v_correct_indices,
           points = v_points,
           position = coalesce(p_position, position)
     where id = p_question_id and exam_id = p_exam_id
     returning id into v_id;

    if v_id is null then
      return jsonb_build_object('ok', false, 'error', 'question_not_found');
    end if;
  end if;

  select coalesce(sum(points), 0) into v_total
  from public.exam_questions where exam_id = p_exam_id;

  insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
  values (
    v_uid, 'assessment_question_save', 'exam_questions', v_id,
    jsonb_build_object('exam_id', p_exam_id, 'type', p_type, 'points', v_points)
  );

  return jsonb_build_object(
    'ok', true,
    'question_id', v_id,
    'total_points', v_total
  );
end;
$$;

create or replace function public.assessment_delete_question(p_question_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_question public.exam_questions;
  v_course_id bigint;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select * into v_question from public.exam_questions where id = p_question_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'question_not_found');
  end if;

  select e.course_id into v_course_id from public.exams e where e.id = v_question.exam_id;
  if not public.can_manage_course(v_course_id) then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  delete from public.exam_questions where id = p_question_id;

  insert into public.audit_logs (actor_id, action, table_name, record_id, old_data)
  values (
    v_uid, 'assessment_question_delete', 'exam_questions', p_question_id,
    jsonb_build_object('exam_id', v_question.exam_id, 'type', v_question.type)
  );

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.assessment_reorder_questions(
  p_exam_id bigint,
  p_question_ids bigint[]
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_course_id bigint;
  v_count integer;
  v_expected integer;
  v_index integer;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select e.course_id into v_course_id from public.exams e where e.id = p_exam_id;
  if v_course_id is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  if not public.can_manage_course(v_course_id) then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select count(*) into v_count from public.exam_questions where exam_id = p_exam_id;
  v_expected := coalesce(array_length(p_question_ids, 1), 0);

  if v_count <> v_expected then
    return jsonb_build_object('ok', false, 'error', 'invalid_order');
  end if;

  if exists (
    select 1
    from unnest(p_question_ids) as qid
    where not exists (
      select 1 from public.exam_questions q
      where q.id = qid and q.exam_id = p_exam_id
    )
  ) then
    return jsonb_build_object('ok', false, 'error', 'invalid_order');
  end if;

  if v_expected > 0 then
    for v_index in 1..v_expected loop
      update public.exam_questions
         set position = v_index - 1
       where id = p_question_ids[v_index] and exam_id = p_exam_id;
    end loop;
  end if;

  insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
  values (
    v_uid, 'assessment_questions_reorder', 'exams', p_exam_id,
    jsonb_build_object('question_ids', p_question_ids)
  );

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.assessment_save_question(bigint, text, bigint, text, jsonb, integer, jsonb, numeric, integer) from public, anon;
grant execute on function public.assessment_save_question(bigint, text, bigint, text, jsonb, integer, jsonb, numeric, integer) to authenticated;

revoke all on function public.assessment_delete_question(bigint) from public, anon;
grant execute on function public.assessment_delete_question(bigint) to authenticated;

revoke all on function public.assessment_reorder_questions(bigint, bigint[]) from public, anon;
grant execute on function public.assessment_reorder_questions(bigint, bigint[]) to authenticated;

notify pgrst, 'reload schema';

commit;
