-- Rollback optional enrollment controls.
begin;

drop function if exists public.management_enroll_student(bigint, text, boolean, boolean, boolean);
drop function if exists public.management_bulk_enroll_students(
  bigint[], bigint[], boolean, text, smallint, text,
  boolean, boolean, boolean, boolean, boolean
);
drop function if exists public.enrollment_scope_matches(smallint, text, smallint, text);

create or replace function public.management_enroll_student(
  p_course_id bigint, p_identifier text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid     bigint := public.current_user_id();
  v_student bigint;
  v_name    text;
begin
  if v_uid is null or not public.is_owner()
     or not exists (select 1 from public.courses where id = p_course_id) then
    return jsonb_build_object('ok', false, 'error', 'not allowed');
  end if;

  select id, name into v_student, v_name
  from public.users
  where role = 'student' and is_active = true
    and (lower(coalesce(email, '')) = lower(btrim(coalesce(p_identifier, '')))
      or lower(coalesce(university_id, '')) = lower(btrim(coalesce(p_identifier, '')))
      or lower(coalesce(platform_id, '')) = lower(btrim(coalesce(p_identifier, ''))))
  limit 1;

  if v_student is null then
    return jsonb_build_object('ok', false, 'error', 'لم يُعثر على طالب بهذا المعرّف');
  end if;

  insert into public.enrollments (course_id, student_id, status, year_id, semester_id)
  values (
    p_course_id, v_student, 'active',
    public.current_academic_year_id(), public.current_semester_id(1::smallint)
  )
  on conflict (course_id, student_id, year_id, semester_id) do update set status = 'active';

  insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
  values (
    v_uid, 'management_enroll_student', 'enrollments', v_student,
    jsonb_build_object('course_id', p_course_id)
  );

  return jsonb_build_object('ok', true, 'data', jsonb_build_object('id', v_student, 'name', v_name));
end;
$$;

revoke all on function public.management_enroll_student(bigint, text) from public, anon;
grant execute on function public.management_enroll_student(bigint, text) to authenticated;

notify pgrst, 'reload schema';

commit;
