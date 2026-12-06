-- Wire force delete to archive snapshots so records can be restored.
-- Rollback: supabase/rollback/20261206001200_force_delete_archive.sql

begin;

create or replace function public.management_force_delete_course(p_course_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_old public.courses%rowtype;
  v_archive bigint;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select * into v_old from public.courses where id = p_course_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'course_not_found');
  end if;

  v_archive := public.management_archive_course(p_course_id);

  insert into public.audit_logs (actor_id, action, table_name, record_id, old_data, new_data)
  values (
    v_uid, 'management_force_delete_course', 'courses', p_course_id,
    to_jsonb(v_old), jsonb_build_object('archive_id', v_archive)
  );

  delete from public.courses where id = p_course_id;

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object('id', p_course_id, 'archive_id', v_archive)
  );
end;
$$;

create or replace function public.management_force_delete_lecture(p_lecture_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_old public.lectures%rowtype;
  v_archive bigint;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select * into v_old from public.lectures where id = p_lecture_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'lecture_not_found');
  end if;

  v_archive := public.management_archive_lecture(p_lecture_id);

  delete from public.points_ledger pl
   where (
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

  insert into public.audit_logs (actor_id, action, table_name, record_id, old_data, new_data)
  values (
    v_uid, 'management_force_delete_lecture', 'lectures', p_lecture_id,
    to_jsonb(v_old), jsonb_build_object('archive_id', v_archive)
  );

  delete from public.exams where lecture_id = p_lecture_id;
  delete from public.lectures where id = p_lecture_id;

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object('id', p_lecture_id, 'archive_id', v_archive)
  );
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
  v_archive bigint;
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

  v_archive := public.management_archive_exam(p_exam_id);

  delete from public.points_ledger pl
   where pl.source_type in ('exam', 'assignment')
     and pl.source_id = p_exam_id;

  insert into public.audit_logs (actor_id, action, table_name, record_id, old_data, new_data)
  values (
    v_uid, 'assessment_force_delete', 'exams', p_exam_id,
    jsonb_build_object('title', v_exam.title, 'audience', v_exam.audience),
    jsonb_build_object('archive_id', v_archive)
  );

  delete from public.exams where id = p_exam_id;

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object('archive_id', v_archive)
  );
end;
$$;

create or replace function public.management_force_delete_user_cleanup(p_user_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_owner bigint;
  v_courses integer;
  v_publications integer;
  v_enrollments integer;
  v_attendance integer;
  v_points integer;
  v_archive bigint;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;
  if not exists (select 1 from public.users where id = p_user_id) then
    return jsonb_build_object('ok', false, 'error', 'user_not_found');
  end if;

  select min(id) into v_owner from public.users where role = 'teacher';
  if p_user_id = v_owner then
    return jsonb_build_object('ok', false, 'error', 'cannot_delete_owner');
  end if;

  select count(*) into v_courses from public.courses where teacher_id = p_user_id;
  select count(*) into v_publications from public.publications where author_id = p_user_id;
  select count(*) into v_enrollments from public.enrollments where student_id = p_user_id;
  select count(*) into v_attendance from public.attendance where student_id = p_user_id;
  select count(*) into v_points from public.points_ledger where user_id = p_user_id;

  v_archive := public.management_archive_user(p_user_id);

  update public.publication_review_assignments
     set assigned_by = v_owner
   where assigned_by = p_user_id;

  update public.publication_reviewer_credentials
     set verified_by = v_owner
   where verified_by = p_user_id;

  update public.publication_reviewer_conflicts
     set declared_by = v_owner
   where declared_by = p_user_id;

  delete from public.publication_review_decisions where reviewer_id = p_user_id;
  delete from public.publication_review_assignments
   where reviewer1_id = p_user_id or reviewer2_id = p_user_id;
  delete from public.publication_reviewer_conflicts where reviewer_id = p_user_id;
  delete from public.publication_reviewer_credentials where user_id = p_user_id;

  delete from public.publications where author_id = p_user_id;
  delete from public.courses where teacher_id = p_user_id;

  update public.graduation_approvals
     set approver_id = v_owner
   where approver_id = p_user_id;

  insert into public.audit_logs (actor_id, action, table_name, record_id, old_data, new_data)
  values (
    v_uid,
    'management_force_delete_user_cleanup',
    'users',
    p_user_id,
    jsonb_build_object(
      'courses', v_courses,
      'publications', v_publications,
      'enrollments', v_enrollments,
      'attendance', v_attendance,
      'points', v_points
    ),
    jsonb_build_object('archive_id', v_archive)
  );

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'archive_id', v_archive,
      'courses', v_courses,
      'publications', v_publications,
      'enrollments', v_enrollments,
      'attendance', v_attendance,
      'points', v_points
    )
  );
end;
$$;

revoke all on function public.management_force_delete_course(bigint)
  from public, anon;
grant execute on function public.management_force_delete_course(bigint)
  to authenticated;

revoke all on function public.management_force_delete_lecture(bigint)
  from public, anon;
grant execute on function public.management_force_delete_lecture(bigint)
  to authenticated;

revoke all on function public.assessment_force_delete(bigint)
  from public, anon;
grant execute on function public.assessment_force_delete(bigint)
  to authenticated;

revoke all on function public.management_force_delete_user_cleanup(bigint)
  from public, anon;
grant execute on function public.management_force_delete_user_cleanup(bigint)
  to authenticated;

notify pgrst, 'reload schema';

commit;
