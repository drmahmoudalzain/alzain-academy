-- Rollback for ASM-012: restore the unified points reader and 100-point cap.
begin;

drop function if exists public.student_points();

alter function public.student_points_bachelor() rename to student_points;

revoke all on function public.student_points() from public, anon, service_role;
grant execute on function public.student_points() to authenticated;

drop trigger if exists trg_points_ledger_cap_assignment on public.points_ledger;
drop function if exists public.points_ledger_cap_assignment();

create or replace function public.student_assignment_quiz_submit(p_attempt_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_track text;
  v_attempt public.exam_attempts;
  v_exam public.exams;
  v_course_id bigint;
  v_has_essay boolean;
  v_max numeric := 0;
  v_earned numeric := 0;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not authenticated');
  end if;

  select u.track into v_track from public.users u where u.id = v_uid;
  if v_track not in ('equiv', 'external', 'grad') then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select * into v_attempt from public.exam_attempts
  where id = p_attempt_id and student_id = v_uid;
  if not found or v_attempt.submitted_at is not null then
    return jsonb_build_object('ok', false, 'error', 'attempt_closed');
  end if;

  select * into v_exam from public.exams where id = v_attempt.exam_id;
  if v_exam.id is null or v_exam.audience <> 'other' then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select c.id into v_course_id
  from public.courses c
  join public.enrollments en on en.course_id = c.id and en.student_id = v_uid and en.status = 'active'
  where c.id = v_exam.course_id
  limit 1;
  if v_course_id is null then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select exists(
    select 1 from public.exam_questions where exam_id = v_exam.id and type = 'essay'
  ) into v_has_essay;

  update public.exam_answers aa
     set points = case
       when q.type = 'essay' then null
       when q.type = 'truefalse' and aa.choice_index = q.correct_index then q.points
       when q.type = 'mcq' and aa.choice_index = q.correct_index then q.points
       when q.type = 'multi' and aa.choice_indices = q.correct_indices then q.points
       else 0
     end
  from public.exam_questions q
  where aa.attempt_id = p_attempt_id and aa.question_id = q.id;

  insert into public.exam_answers (attempt_id, question_id, points)
  select p_attempt_id, q.id, 0
  from public.exam_questions q
  where q.exam_id = v_exam.id
    and not exists (
      select 1 from public.exam_answers aa
      where aa.attempt_id = p_attempt_id and aa.question_id = q.id
    )
    and q.type <> 'essay'
  on conflict (attempt_id, question_id) do nothing;

  select coalesce(sum(points), 0) into v_earned
  from public.exam_answers where attempt_id = p_attempt_id;

  select coalesce(sum(points), 0) into v_max
  from public.exam_questions where exam_id = v_exam.id;

  update public.exam_attempts
     set submitted_at = now(),
         score = v_earned,
         status = case when v_has_essay then 'submitted' else 'graded' end,
         graded_at = case when v_has_essay then null else now() end
   where id = p_attempt_id;

  if not v_has_essay then
    insert into public.points_ledger (user_id, course_id, source_type, source_id, source_detail, points)
    values (
      v_uid,
      v_course_id,
      'assignment',
      v_exam.id,
      'تسليم واجب',
      least(100, greatest(0, round(v_earned)))::integer
    )
    on conflict on constraint points_ledger_user_course_source_uniq do nothing;
  end if;

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'attempt_id', p_attempt_id,
      'score', v_earned,
      'max_score', v_max,
      'percentage', case when v_max > 0 then round(v_earned / v_max * 100, 2) else 0 end,
      'pending_essay', v_has_essay
    )
  );
end;
$$;

revoke all on function public.student_assignment_quiz_submit(bigint) from public, anon;
grant execute on function public.student_assignment_quiz_submit(bigint) to authenticated;

notify pgrst, 'reload schema';

commit;
