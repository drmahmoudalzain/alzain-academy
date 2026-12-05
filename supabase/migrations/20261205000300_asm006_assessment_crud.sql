-- ASM-006: assessment CRUD RPCs for the course teacher or owner.
-- Audience and kind are derived from the course track:
--   bachelor/bachelor_m/bachelor_f -> exam (target_points null)
--   equiv/external/grad             -> assignment (target_points 30)
-- Rollback: supabase/rollback/20261205000300_asm006_assessment_crud.sql

begin;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.assessment_course_track(p_course_id bigint)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select c.track from public.courses c where c.id = p_course_id;
$$;

revoke all on function public.assessment_course_track(bigint) from public, anon, authenticated;

create or replace function public.can_manage_course(p_course_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    public.is_owner()
    or exists (
      select 1 from public.courses c
      where c.id = p_course_id
        and c.teacher_id = public.current_user_id()
    ),
    false
  );
$$;

revoke all on function public.can_manage_course(bigint) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Create
-- ---------------------------------------------------------------------------
create or replace function public.assessment_create(
  p_course_id bigint,
  p_title text,
  p_description text default null,
  p_starts_at timestamptz default null,
  p_ends_at timestamptz default null,
  p_duration_min integer default null,
  p_lecture_id bigint default null,
  p_audience text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_track text;
  v_audience text;
  v_kind text;
  v_target numeric(6,2);
  v_lecture_course bigint;
  v_id bigint;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;
  if not public.can_manage_course(p_course_id) then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;
  if nullif(btrim(coalesce(p_title, '')), '') is null then
    return jsonb_build_object('ok', false, 'error', 'title_required');
  end if;
  if p_starts_at is not null and p_ends_at is not null and p_starts_at >= p_ends_at then
    return jsonb_build_object('ok', false, 'error', 'invalid_window');
  end if;
  if p_duration_min is not null and p_duration_min <= 0 then
    return jsonb_build_object('ok', false, 'error', 'invalid_duration');
  end if;

  select c.track into v_track from public.courses c where c.id = p_course_id;
  if v_track is null then
    return jsonb_build_object('ok', false, 'error', 'course_not_found');
  end if;

  if v_track in ('bachelor', 'bachelor_m', 'bachelor_f') then
    v_audience := 'bachelor';
    v_kind := 'exam';
    v_target := null;
  elsif v_track in ('equiv', 'external', 'grad') then
    v_audience := 'other';
    v_kind := 'assignment';
    v_target := 30;
  else
    return jsonb_build_object('ok', false, 'error', 'unsupported_track');
  end if;

  if p_audience is not null and p_audience <> v_audience then
    return jsonb_build_object('ok', false, 'error', 'audience_mismatch');
  end if;

  if p_lecture_id is not null then
    select l.course_id into v_lecture_course from public.lectures l where l.id = p_lecture_id;
    if v_lecture_course is null then
      return jsonb_build_object('ok', false, 'error', 'lecture_not_found');
    end if;
    if v_lecture_course <> p_course_id then
      return jsonb_build_object('ok', false, 'error', 'lecture_course_mismatch');
    end if;
  end if;

  insert into public.exams (
    course_id, title, description, starts_at, ends_at, duration_min,
    is_published, exam_kind, lecture_id, audience, target_points
  )
  values (
    p_course_id, btrim(p_title), nullif(btrim(coalesce(p_description, '')), ''),
    p_starts_at, p_ends_at, p_duration_min, false, v_kind, p_lecture_id,
    v_audience, v_target
  )
  returning id into v_id;

  insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
  values (
    v_uid, 'assessment_create', 'exams', v_id,
    jsonb_build_object(
      'course_id', p_course_id,
      'audience', v_audience,
      'kind', v_kind,
      'target_points', v_target
    )
  );

  return jsonb_build_object('ok', true, 'data', jsonb_build_object('id', v_id));
end;
$$;

-- ---------------------------------------------------------------------------
-- List
-- ---------------------------------------------------------------------------
create or replace function public.assessment_list(p_course_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_data jsonb;
begin
  if public.current_user_id() is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;
  if not public.can_manage_course(p_course_id) then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', e.id,
    'course_id', e.course_id,
    'title', e.title,
    'description', e.description,
    'audience', e.audience,
    'exam_kind', e.exam_kind,
    'target_points', e.target_points,
    'starts_at', e.starts_at,
    'ends_at', e.ends_at,
    'duration_min', e.duration_min,
    'is_published', e.is_published,
    'lecture_id', e.lecture_id,
    'lecture_title', l.title,
    'created_at', e.created_at,
    'question_count', (select count(*) from public.exam_questions q where q.exam_id = e.id),
    'total_points', (select coalesce(sum(q.points), 0) from public.exam_questions q where q.exam_id = e.id),
    'attempt_count', (select count(*) from public.exam_attempts a where a.exam_id = e.id)
  ) order by e.created_at desc, e.id desc), '[]'::jsonb)
  into v_data
  from public.exams e
  left join public.lectures l on l.id = e.lecture_id
  where e.course_id = p_course_id;

  return jsonb_build_object('ok', true, 'assessments', v_data);
end;
$$;

-- ---------------------------------------------------------------------------
-- Detail (includes questions for the authoring screen)
-- ---------------------------------------------------------------------------
create or replace function public.assessment_detail(p_exam_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_exam public.exams;
  v_course_id bigint;
  v_data jsonb;
begin
  if public.current_user_id() is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select * into v_exam from public.exams where id = p_exam_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  v_course_id := v_exam.course_id;
  if not public.can_manage_course(v_course_id) then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select jsonb_build_object(
    'id', v_exam.id,
    'course_id', v_exam.course_id,
    'title', v_exam.title,
    'description', v_exam.description,
    'audience', v_exam.audience,
    'exam_kind', v_exam.exam_kind,
    'target_points', v_exam.target_points,
    'starts_at', v_exam.starts_at,
    'ends_at', v_exam.ends_at,
    'duration_min', v_exam.duration_min,
    'is_published', v_exam.is_published,
    'lecture_id', v_exam.lecture_id,
    'lecture_title', (select l.title from public.lectures l where l.id = v_exam.lecture_id),
    'created_at', v_exam.created_at,
    'question_count', (select count(*) from public.exam_questions q where q.exam_id = v_exam.id),
    'total_points', (select coalesce(sum(q.points), 0) from public.exam_questions q where q.exam_id = v_exam.id),
    'attempt_count', (select count(*) from public.exam_attempts a where a.exam_id = v_exam.id),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', q.id,
        'type', q.type,
        'text', q.text,
        'options', q.options,
        'correct_index', q.correct_index,
        'correct_indices', q.correct_indices,
        'points', q.points,
        'position', q.position
      ) order by q.position, q.id)
      from public.exam_questions q where q.exam_id = v_exam.id
    ), '[]'::jsonb)
  ) into v_data;

  return jsonb_build_object('ok', true, 'assessment', v_data);
end;
$$;

-- ---------------------------------------------------------------------------
-- Update metadata
-- ---------------------------------------------------------------------------
create or replace function public.assessment_update(
  p_exam_id bigint,
  p_title text,
  p_description text default null,
  p_starts_at timestamptz default null,
  p_ends_at timestamptz default null,
  p_duration_min integer default null,
  p_lecture_id bigint default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_exam public.exams;
  v_lecture_course bigint;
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
  if nullif(btrim(coalesce(p_title, '')), '') is null then
    return jsonb_build_object('ok', false, 'error', 'title_required');
  end if;
  if p_starts_at is not null and p_ends_at is not null and p_starts_at >= p_ends_at then
    return jsonb_build_object('ok', false, 'error', 'invalid_window');
  end if;
  if p_duration_min is not null and p_duration_min <= 0 then
    return jsonb_build_object('ok', false, 'error', 'invalid_duration');
  end if;

  if p_lecture_id is not null then
    select l.course_id into v_lecture_course from public.lectures l where l.id = p_lecture_id;
    if v_lecture_course is null then
      return jsonb_build_object('ok', false, 'error', 'lecture_not_found');
    end if;
    if v_lecture_course <> v_exam.course_id then
      return jsonb_build_object('ok', false, 'error', 'lecture_course_mismatch');
    end if;
  end if;

  update public.exams
     set title = btrim(p_title),
         description = nullif(btrim(coalesce(p_description, '')), ''),
         starts_at = p_starts_at,
         ends_at = p_ends_at,
         duration_min = p_duration_min,
         lecture_id = p_lecture_id
   where id = p_exam_id;

  insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
  values (
    v_uid, 'assessment_update', 'exams', p_exam_id,
    jsonb_build_object('title', btrim(p_title))
  );

  return jsonb_build_object('ok', true);
end;
$$;

-- ---------------------------------------------------------------------------
-- Publish / unpublish
-- ---------------------------------------------------------------------------
create or replace function public.assessment_set_published(
  p_exam_id bigint,
  p_published boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_exam public.exams;
  v_questions bigint := 0;
  v_points numeric(6,2) := 0;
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

  if p_published then
    select count(*), coalesce(sum(q.points), 0)
      into v_questions, v_points
      from public.exam_questions q
     where q.exam_id = p_exam_id;

    if v_questions = 0 then
      return jsonb_build_object('ok', false, 'error', 'no_questions');
    end if;
    if v_exam.audience = 'other' and v_points <> 30 then
      return jsonb_build_object('ok', false, 'error', 'target_points_mismatch');
    end if;
  end if;

  update public.exams set is_published = p_published where id = p_exam_id;

  insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
  values (
    v_uid,
    case when p_published then 'assessment_publish' else 'assessment_unpublish' end,
    'exams', p_exam_id,
    jsonb_build_object('is_published', p_published, 'questions', v_questions)
  );

  return jsonb_build_object('ok', true, 'is_published', p_published);
end;
$$;

-- ---------------------------------------------------------------------------
-- Delete (blocked when attempts exist)
-- ---------------------------------------------------------------------------
create or replace function public.assessment_delete(p_exam_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_exam public.exams;
  v_attempts bigint;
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

  select count(*) into v_attempts from public.exam_attempts a where a.exam_id = p_exam_id;
  if v_attempts > 0 then
    return jsonb_build_object('ok', false, 'error', 'has_attempts');
  end if;

  delete from public.exams where id = p_exam_id;

  insert into public.audit_logs (actor_id, action, table_name, record_id, old_data)
  values (
    v_uid, 'assessment_delete', 'exams', p_exam_id,
    jsonb_build_object('title', v_exam.title, 'audience', v_exam.audience)
  );

  return jsonb_build_object('ok', true);
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array[
    'public.assessment_create(bigint,text,text,timestamptz,timestamptz,integer,bigint,text)',
    'public.assessment_list(bigint)',
    'public.assessment_detail(bigint)',
    'public.assessment_update(bigint,text,text,timestamptz,timestamptz,integer,bigint)',
    'public.assessment_set_published(bigint,boolean)',
    'public.assessment_delete(bigint)'
  ]
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

notify pgrst, 'reload schema';

commit;
