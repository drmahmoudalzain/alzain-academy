-- ASM-010: save an answer for a question-based assignment attempt.
-- Rollback: supabase/rollback/20261205000500_asm010_assignment_answers.sql

begin;

create or replace function public.student_assignment_save_answer(
  p_attempt_id bigint,
  p_question_id bigint,
  p_choice_index integer default null,
  p_choice_indices jsonb default null,
  p_text text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_track text;
  v_ok boolean;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not authenticated');
  end if;

  select u.track into v_track from public.users u where u.id = v_uid;
  if v_track not in ('equiv', 'external', 'grad') then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select true into v_ok
  from public.exam_attempts a
  join public.exam_questions q on q.exam_id = a.exam_id
  join public.exams e on e.id = a.exam_id
  where a.id = p_attempt_id
    and a.student_id = v_uid
    and a.submitted_at is null
    and q.id = p_question_id
    and e.audience = 'other'
  limit 1;

  if v_ok is not true then
    return jsonb_build_object('ok', false, 'error', 'attempt_closed');
  end if;

  insert into public.exam_answers (
    attempt_id, question_id, choice_index, choice_indices, text
  )
  values (
    p_attempt_id, p_question_id, p_choice_index, p_choice_indices, p_text
  )
  on conflict (attempt_id, question_id) do update
    set choice_index = excluded.choice_index,
        choice_indices = excluded.choice_indices,
        text = excluded.text;

  return jsonb_build_object('ok', true, 'data', jsonb_build_object('saved', true));
end;
$$;

revoke all on function public.student_assignment_save_answer(bigint, bigint, integer, jsonb, text) from public, anon;
grant execute on function public.student_assignment_save_answer(bigint, bigint, integer, jsonb, text) to authenticated;

notify pgrst, 'reload schema';

commit;
