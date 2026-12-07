-- Optional semester enrollment: scope/family/notification controls.
-- Rollback: supabase/rollback/20261207000100_semester_enrollment_optional.sql

begin;

drop function if exists public.academic_owner_enroll_in_semester(
  bigint, bigint, bigint, text, smallint
);

create or replace function public.academic_owner_enroll_in_semester(
  p_semester_id bigint,
  p_student_id bigint,
  p_course_id bigint default null,
  p_track text default null,
  p_level smallint default null,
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
  v_uid bigint := public.current_user_id();
  v_semester public.semesters%rowtype;
  v_student public.users%rowtype;
  v_course public.courses%rowtype;
  v_track text := lower(btrim(coalesce(p_track, '')));
  v_level smallint;
  v_added integer := 0;
  v_target_ids bigint[] := '{}'::bigint[];
  v_course_names text;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not allowed');
  end if;
  if (p_course_id is null) = (v_track = '') then
    return jsonb_build_object('ok', false, 'error', 'اختر مقرراً أو مساراً واحداً');
  end if;

  select * into v_semester
  from public.semesters s
  where s.id = p_semester_id
    and s.status = 'open'
    and exists (
      select 1 from public.academic_years y
      where y.id = s.year_id and y.status = 'open'
    );
  if not found then
    return jsonb_build_object('ok', false, 'error', 'الفصل غير مفتوح للتسجيل');
  end if;

  select * into v_student
  from public.users
  where id = p_student_id and role = 'student' and is_active = true;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'الطالب غير موجود');
  end if;
  if v_student.track not in ('bachelor_m', 'bachelor_f') then
    return jsonb_build_object('ok', false, 'error', 'الفصول تُستخدم لطلاب البكالوريوس فقط');
  end if;

  if p_course_id is not null then
    select * into v_course
    from public.courses c
    where c.id = p_course_id and c.archived = false;
    if not found then
      return jsonb_build_object('ok', false, 'error', 'المقرر غير موجود أو مؤرشف');
    end if;
    if p_enforce_scope
       and not public.enrollment_scope_matches(
         v_student.level, v_student.track, v_course.level, v_course.track
       ) then
      return jsonb_build_object('ok', false, 'error', 'course_scope_mismatch');
    end if;

    with targets as (
      select v_course.id as course_id
      union
      select b.id
      from public.courses b
      where p_include_family
        and v_course.parent_course_id is null
        and v_course.track = 'bachelor'
        and b.parent_course_id = v_course.id
        and b.track = v_student.track
        and b.archived = false
        and (
          not p_enforce_scope
          or public.enrollment_scope_matches(
            v_student.level, v_student.track, b.level, b.track
          )
        )
      union
      select p.id
      from public.courses p
      where p_include_family
        and v_course.parent_course_id is not null
        and p.id = v_course.parent_course_id
        and p.archived = false
        and (
          not p_enforce_scope
          or public.enrollment_scope_matches(
            v_student.level, v_student.track, p.level, p.track
          )
        )
    )
    select array_agg(course_id) into v_target_ids from targets;

    insert into public.enrollments (course_id, student_id, status, year_id, semester_id)
    select t.course_id, p_student_id, 'active', v_semester.year_id, v_semester.id
    from unnest(v_target_ids) as t(course_id)
    on conflict (course_id, student_id, year_id, semester_id)
      do update set status = 'active';
    get diagnostics v_added = row_count;

    select string_agg(c.title, '، ' order by c.id)
      into v_course_names
      from public.courses c
     where c.id = any(v_target_ids);
  else
    if v_track not in ('bachelor_m', 'bachelor_f') or v_track <> v_student.track then
      return jsonb_build_object('ok', false, 'error', 'مسار الطالب غير صالح');
    end if;
    v_level := coalesce(p_level, v_student.level);
    if v_level is not null and v_level not between 1 and 4 then
      return jsonb_build_object('ok', false, 'error', 'المستوى غير صالح');
    end if;

    insert into public.enrollments (course_id, student_id, status, year_id, semester_id)
    select c.id, p_student_id, 'active', v_semester.year_id, v_semester.id
    from public.courses c
    where c.archived = false
      and (v_level is null or c.level is null or c.level = v_level)
      and (
        c.track = v_track
        or (
          c.track = 'bachelor'
          and exists (
            select 1 from public.courses b
            where b.parent_course_id = c.id
              and b.track = v_track
              and b.archived = false
          )
        )
      )
    on conflict (course_id, student_id, year_id, semester_id)
      do update set status = 'active';
    get diagnostics v_added = row_count;

    if v_added = 0 then
      return jsonb_build_object('ok', false, 'error', 'لا توجد مقررات مطابقة للمسار والمستوى');
    end if;

    select string_agg(c.title, '، ' order by c.id)
      into v_course_names
      from public.courses c
     where c.archived = false
       and (v_level is null or c.level is null or c.level = v_level)
       and (
         c.track = v_track
         or (
           c.track = 'bachelor'
           and exists (
             select 1 from public.courses b
             where b.parent_course_id = c.id
               and b.track = v_track
               and b.archived = false
           )
         )
       );
  end if;

  if p_notify and v_added > 0 then
    insert into public.notifications (
      audience, user_id, title, body, link, created_by, type
    )
    values (
      'user',
      p_student_id,
      'تم تسجيلك في الفصل الدراسي',
      'تم تسجيلك في: ' || coalesce(v_course_names, 'المقررات المحددة') || '.',
      '/student/courses',
      v_uid,
      'system'
    );
  end if;

  insert into public.audit_logs (
    actor_id, action, table_name, record_id, new_data
  )
  values (
    v_uid,
    'academic_owner_enroll_in_semester',
    'enrollments',
    p_student_id,
    jsonb_build_object(
      'student_id', p_student_id,
      'course_id', p_course_id,
      'track', v_track,
      'level', v_level,
      'year_id', v_semester.year_id,
      'semester_id', v_semester.id,
      'added', v_added,
      'enforce_scope', p_enforce_scope,
      'include_family', p_include_family,
      'notify', p_notify
    )
  );

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'student_id', p_student_id,
      'semester_id', v_semester.id,
      'year_id', v_semester.year_id,
      'added', v_added
    )
  );
end;
$$;

revoke all on function public.academic_owner_enroll_in_semester(
  bigint, bigint, bigint, text, smallint, boolean, boolean, boolean
) from public, anon;
grant execute on function public.academic_owner_enroll_in_semester(
  bigint, bigint, bigint, text, smallint, boolean, boolean, boolean
) to authenticated;

notify pgrst, 'reload schema';

commit;
