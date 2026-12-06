-- Rollback for force delete points fix (restore course-scoped cleanup).
begin;

create or replace function public.management_force_delete_lecture(p_lecture_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_old public.lectures%rowtype;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select * into v_old from public.lectures where id = p_lecture_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'lecture_not_found');
  end if;

  delete from public.points_ledger pl
   where pl.course_id = v_old.course_id
     and (
       (pl.source_type = 'attendance' and pl.source_id = p_lecture_id)
       or (
         pl.source_type = 'interaction'
         and pl.source_id in (
           select q.id from public.questions q where q.lecture_id = p_lecture_id
         )
       )
       or (
         pl.source_type in ('exam', 'assignment')
         and pl.source_id in (
           select e.id from public.exams e where e.lecture_id = p_lecture_id
         )
       )
     );

  insert into public.audit_logs (actor_id, action, table_name, record_id, old_data)
  values (
    v_uid, 'management_force_delete_lecture', 'lectures', p_lecture_id, to_jsonb(v_old)
  );

  delete from public.exams where lecture_id = p_lecture_id;
  delete from public.lectures where id = p_lecture_id;

  return jsonb_build_object('ok', true, 'data', jsonb_build_object('id', p_lecture_id));
end;
$$;

create or replace function public.assessment_force_delete(p_exam_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_exam public.exams%rowtype;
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

  delete from public.points_ledger pl
   where pl.course_id = v_exam.course_id
     and pl.source_type in ('exam', 'assignment')
     and pl.source_id = p_exam_id;

  insert into public.audit_logs (actor_id, action, table_name, record_id, old_data)
  values (
    v_uid, 'assessment_force_delete', 'exams', p_exam_id,
    jsonb_build_object('title', v_exam.title, 'audience', v_exam.audience)
  );

  delete from public.exams where id = p_exam_id;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.management_force_delete_lecture(bigint)
  from public, anon;
grant execute on function public.management_force_delete_lecture(bigint)
  to authenticated;

revoke all on function public.assessment_force_delete(bigint)
  from public, anon;
grant execute on function public.assessment_force_delete(bigint)
  to authenticated;

notify pgrst, 'reload schema';

commit;
