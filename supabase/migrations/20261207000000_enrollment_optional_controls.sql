-- Optional enrollment controls: bulk enrollment, scope/family toggles, notifications.
-- Rollback: supabase/rollback/20261207000000_enrollment_optional_controls.sql

begin;

create or replace function public.enrollment_scope_matches(
  p_student_level smallint,
  p_student_track text,
  p_course_level smallint,
  p_course_track text
)
returns boolean
language sql
immutable
as $$
  select case
    when p_course_level is not null
      and (p_student_level is null or p_student_level <> p_course_level)
      then false
    when p_course_track is null then true
    when p_course_track = 'bachelor'
      then p_student_track in ('bachelor_m', 'bachelor_f')
    else p_student_track = p_course_track
  end;
$$;

create or replace function public.management_bulk_enroll_students(
  p_course_ids bigint[],
  p_student_ids bigint[] default null,
  p_all_matching boolean default false,
  p_track_filter text default null,
  p_level_filter smallint default null,
  p_search text default null,
  p_enforce_scope boolean default true,
  p_include_family boolean default true,
  p_reactivate boolean default true,
  p_notify boolean default true,
  p_archive boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_year_id bigint;
  v_semester_id bigint;
  v_course_names text;
  v_inserted integer := 0;
  v_reactivated integer := 0;
  v_skipped integer := 0;
  v_touched bigint[] := '{}'::bigint[];
  v_target record;
  v_old_status text;
  v_student_id bigint;
  v_student_count integer;
  v_course_count integer;
  v_target_count integer;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  if p_course_ids is null or cardinality(p_course_ids) = 0 then
    return jsonb_build_object('ok', false, 'error', 'course_required');
  end if;
  if exists (
    select 1 from public.courses c
    where c.id = any(p_course_ids) and c.archived = true
  ) then
    return jsonb_build_object('ok', false, 'error', 'course_archived');
  end if;
  if not exists (
    select 1 from public.courses c where c.id = any(p_course_ids)
  ) then
    return jsonb_build_object('ok', false, 'error', 'course_not_found');
  end if;
  if p_level_filter is not null and p_level_filter not between 1 and 4 then
    return jsonb_build_object('ok', false, 'error', 'invalid_level');
  end if;
  if not p_all_matching
     and (p_student_ids is null or cardinality(p_student_ids) = 0) then
    return jsonb_build_object('ok', false, 'error', 'students_required');
  end if;

  v_year_id := public.current_academic_year_id();
  v_semester_id := public.current_semester_id(1::smallint);
  if v_year_id is null or v_semester_id is null then
    return jsonb_build_object('ok', false, 'error', 'no_open_semester');
  end if;

  select string_agg(c.title, '، ' order by c.id)
    into v_course_names
    from public.courses c
   where c.id = any(p_course_ids);

  create temp table if not exists _enrollment_targets (
    course_id bigint not null,
    student_id bigint not null,
    primary key (course_id, student_id)
  ) on commit drop;
  truncate table _enrollment_targets;

  insert into _enrollment_targets (course_id, student_id)
  with selected_courses as (
    select c.id, c.title, c.level, c.track, c.parent_course_id
      from public.courses c
     where c.id = any(p_course_ids)
       and c.archived = false
  ),
  selected_students as (
    select u.id, u.level, u.track
      from public.users u
     where u.role = 'student'
       and u.is_active = true
       and (
         not p_all_matching
         and u.id = any(coalesce(p_student_ids, '{}'::bigint[]))
         or p_all_matching
         and (p_track_filter is null or p_track_filter = 'all' or u.track = p_track_filter)
         and (p_level_filter is null or u.level = p_level_filter)
         and (
           nullif(btrim(coalesce(p_search, '')), '') is null
           or u.name ilike '%' || btrim(p_search) || '%'
           or coalesce(u.platform_id, '') ilike '%' || btrim(p_search) || '%'
           or coalesce(u.university_id, '') ilike '%' || btrim(p_search) || '%'
         )
       )
  ),
  direct_targets as (
    select c.id as course_id, s.id as student_id
      from selected_courses c
      join selected_students s on true
     where not p_enforce_scope
        or public.enrollment_scope_matches(s.level, s.track, c.level, c.track)
  ),
  family_targets as (
    -- Original course: add the branch matching the student's gender only.
    select b.id as course_id, s.id as student_id
      from selected_courses c
      join selected_students s on true
      join public.courses b
        on b.parent_course_id = c.id
       and b.track = s.track
       and b.archived = false
     where p_include_family
       and c.parent_course_id is null
       and c.track = 'bachelor'
       and (
         not p_enforce_scope
         or public.enrollment_scope_matches(s.level, s.track, b.level, b.track)
       )
    union
    -- Branch course: add its original parent.
    select p.id as course_id, s.id as student_id
      from selected_courses c
      join selected_students s on true
      join public.courses p
        on p.id = c.parent_course_id
       and p.archived = false
     where p_include_family
       and c.parent_course_id is not null
       and (
         not p_enforce_scope
         or public.enrollment_scope_matches(s.level, s.track, p.level, p.track)
       )
  )
  select course_id, student_id from direct_targets
  union
  select course_id, student_id from family_targets;

  select count(*), count(distinct student_id), count(distinct course_id)
    into v_target_count, v_student_count, v_course_count
    from _enrollment_targets;

  if v_target_count = 0 then
    drop table if exists _enrollment_targets;
    return jsonb_build_object('ok', false, 'error', 'no_matching_students');
  end if;

  for v_target in
    select course_id, student_id from _enrollment_targets
  loop
    select e.status into v_old_status
      from public.enrollments e
     where e.course_id = v_target.course_id
       and e.student_id = v_target.student_id
       and e.year_id = v_year_id
       and e.semester_id = v_semester_id;

    if not found then
      insert into public.enrollments (
        course_id, student_id, status, year_id, semester_id
      )
      values (
        v_target.course_id, v_target.student_id, 'active', v_year_id, v_semester_id
      );
      v_inserted := v_inserted + 1;
      v_touched := array_append(v_touched, v_target.student_id);
    elsif v_old_status = 'suspended' and p_reactivate then
      update public.enrollments
         set status = 'active'
       where course_id = v_target.course_id
         and student_id = v_target.student_id
         and year_id = v_year_id
         and semester_id = v_semester_id;
      v_reactivated := v_reactivated + 1;
      v_touched := array_append(v_touched, v_target.student_id);
    else
      v_skipped := v_skipped + 1;
    end if;
  end loop;

  if p_notify and cardinality(v_touched) > 0 then
    for v_student_id in
      select distinct unnest(v_touched)
    loop
      insert into public.notifications (
        audience, user_id, title, body, link, created_by, type
      )
      values (
        'user',
        v_student_id,
        'تم تسجيلك في مقرر جديد',
        'تم تسجيلك في: ' || v_course_names || '.',
        '/student/courses',
        v_uid,
        'system'
      );
    end loop;
  end if;

  if p_archive then
    insert into public.archived_records (
      table_name, record_id, label, data, archived_by
    )
    values (
      'enrollment',
      null,
      'تسجيل ' || v_inserted || ' طالباً في ' || v_course_count || ' مقرراً',
      jsonb_build_object(
        'course_ids', p_course_ids,
        'student_count', v_student_count,
        'inserted', v_inserted,
        'reactivated', v_reactivated,
        'skipped', v_skipped,
        'enforce_scope', p_enforce_scope,
        'include_family', p_include_family,
        'notify', p_notify,
        'by', v_uid
      ),
      v_uid
    );
  end if;

  insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
  values (
    v_uid,
    'management_bulk_enroll_students',
    'enrollments',
    null,
    jsonb_build_object(
      'course_ids', p_course_ids,
      'student_ids', p_student_ids,
      'all_matching', p_all_matching,
      'inserted', v_inserted,
      'reactivated', v_reactivated,
      'skipped', v_skipped,
      'enforce_scope', p_enforce_scope,
      'include_family', p_include_family,
      'notify', p_notify,
      'archive', p_archive
    )
  );

  drop table if exists _enrollment_targets;

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'inserted', v_inserted,
      'reactivated', v_reactivated,
      'skipped', v_skipped,
      'student_count', v_student_count,
      'course_count', v_course_count,
      'target_count', v_target_count
    )
  );
end;
$$;

-- Replace the old two-argument single enrollment with optional strict/family flags.
drop function if exists public.management_enroll_student(bigint, text);

create or replace function public.management_enroll_student(
  p_course_id bigint,
  p_identifier text,
  p_enforce_scope boolean default true,
  p_include_family boolean default true,
  p_notify boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student bigint;
  v_name text;
  v_result jsonb;
begin
  if public.current_user_id() is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select u.id, u.name into v_student, v_name
    from public.users u
   where u.role = 'student'
     and u.is_active = true
     and (
       lower(coalesce(u.email, '')) = lower(btrim(coalesce(p_identifier, '')))
       or lower(coalesce(u.university_id, '')) = lower(btrim(coalesce(p_identifier, '')))
       or lower(coalesce(u.platform_id, '')) = lower(btrim(coalesce(p_identifier, '')))
     )
   limit 1;

  if v_student is null then
    return jsonb_build_object('ok', false, 'error', 'student_not_found');
  end if;

  v_result := public.management_bulk_enroll_students(
    array[p_course_id],
    array[v_student],
    false,
    null,
    null,
    null,
    p_enforce_scope,
    p_include_family,
    true,
    p_notify,
    true
  );

  if (v_result->>'ok')::boolean is not true then
    return v_result;
  end if;

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'id', v_student,
      'name', v_name,
      'inserted', (v_result->'data'->>'inserted')::int,
      'skipped', (v_result->'data'->>'skipped')::int
    )
  );
end;
$$;

revoke all on function public.enrollment_scope_matches(smallint, text, smallint, text)
  from public, anon, authenticated;

revoke all on function public.management_bulk_enroll_students(
  bigint[], bigint[], boolean, text, smallint, text,
  boolean, boolean, boolean, boolean, boolean
) from public, anon;
grant execute on function public.management_bulk_enroll_students(
  bigint[], bigint[], boolean, text, smallint, text,
  boolean, boolean, boolean, boolean, boolean
) to authenticated;

revoke all on function public.management_enroll_student(
  bigint, text, boolean, boolean, boolean
) from public, anon;
grant execute on function public.management_enroll_student(
  bigint, text, boolean, boolean, boolean
) to authenticated;

notify pgrst, 'reload schema';

commit;
