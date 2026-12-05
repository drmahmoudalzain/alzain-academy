-- Make course delete preflight report blockers when dependencies exist.
-- Rollback: supabase/rollback/20261205001800_owner_delete_course_guard.sql

begin;

create or replace function public.management_preflight_delete_course(p_course_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid         bigint := public.current_user_id();
  v_children    integer;
  v_lectures    integer;
  v_exams       integer;
  v_assignments integer;
  v_enrollments integer;
  v_submissions integer;
  v_points      integer;
  v_attendance  integer;
  v_blockers    text[] := '{}'::text[];
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not allowed');
  end if;
  if not exists (select 1 from public.courses where id = p_course_id) then
    return jsonb_build_object('ok', false, 'error', 'المقرر غير موجود');
  end if;

  select count(*) into v_children
  from public.courses where parent_course_id = p_course_id;
  select count(*) into v_lectures
  from public.lectures where lectures.course_id = p_course_id;
  select count(*) into v_exams
  from public.exams where exams.course_id = p_course_id;
  select count(*) into v_assignments
  from public.assignments where assignments.course_id = p_course_id;
  select count(*) into v_enrollments
  from public.enrollments where enrollments.course_id = p_course_id;
  select count(*) into v_submissions
  from public.submissions s
  join public.assignments a on a.id = s.assignment_id
  where a.course_id = p_course_id;
  select count(*) into v_points
  from public.points_ledger where points_ledger.course_id = p_course_id;
  select count(*) into v_attendance
  from public.attendance t
  join public.lectures l on l.id = t.lecture_id
  where l.course_id = p_course_id;

  if v_children > 0 then
    v_blockers := array_append(v_blockers, 'توجد مقررات فرعية مرتبطة');
  end if;
  if v_lectures > 0 then
    v_blockers := array_append(v_blockers, 'توجد محاضرات مرتبطة');
  end if;
  if v_exams > 0 then
    v_blockers := array_append(v_blockers, 'توجد اختبارات أو واجبات مرتبطة');
  end if;
  if v_assignments > 0 then
    v_blockers := array_append(v_blockers, 'توجد واجبات نصية مرتبطة');
  end if;
  if v_enrollments > 0 then
    v_blockers := array_append(v_blockers, 'توجد تسجيلات طلاب مرتبطة');
  end if;
  if v_submissions > 0 then
    v_blockers := array_append(v_blockers, 'توجد تسليمات مرتبطة');
  end if;
  if v_points > 0 then
    v_blockers := array_append(v_blockers, 'توجد نقاط مرتبطة');
  end if;
  if v_attendance > 0 then
    v_blockers := array_append(v_blockers, 'توجد سجلات حضور مرتبطة');
  end if;

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'blockers', to_jsonb(v_blockers),
      'counts', jsonb_build_object(
        'children', v_children,
        'lectures', v_lectures,
        'exams', v_exams,
        'assignments', v_assignments,
        'enrollments', v_enrollments,
        'submissions', v_submissions,
        'points', v_points,
        'attendance', v_attendance
      )
    )
  );
end;
$$;

revoke all on function public.management_preflight_delete_course(bigint) from public, anon;
grant execute on function public.management_preflight_delete_course(bigint) to authenticated;

notify pgrst, 'reload schema';

commit;
