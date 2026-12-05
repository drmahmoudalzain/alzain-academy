-- ASM-014: exam settings in teacher authoring RPCs.
-- Rollback: supabase/rollback/20261205000900_asm014_exam_authoring.sql

begin;

drop function if exists public.assessment_create(
  bigint, text, text, timestamptz, timestamptz, integer, bigint, text
);
drop function if exists public.assessment_update(
  bigint, text, text, timestamptz, timestamptz, integer, bigint
);

create or replace function public.assessment_create(
  p_course_id bigint,
  p_title text,
  p_description text default null,
  p_starts_at timestamptz default null,
  p_ends_at timestamptz default null,
  p_duration_min integer default null,
  p_lecture_id bigint default null,
  p_audience text default null,
  p_max_attempts integer default 1,
  p_show_score boolean default true,
  p_show_correct_answers boolean default true,
  p_shuffle_questions boolean default false,
  p_shuffle_options boolean default false,
  p_passing_score numeric default null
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
  v_max_attempts integer;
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
  if p_max_attempts is null or p_max_attempts not between 1 and 20 then
    return jsonb_build_object('ok', false, 'error', 'invalid_max_attempts');
  end if;
  if p_passing_score is not null and p_passing_score < 0 then
    return jsonb_build_object('ok', false, 'error', 'invalid_passing_score');
  end if;

  select c.track into v_track from public.courses c where c.id = p_course_id;
  if v_track is null then
    return jsonb_build_object('ok', false, 'error', 'course_not_found');
  end if;

  if v_track in ('bachelor', 'bachelor_m', 'bachelor_f') then
    v_audience := 'bachelor';
    v_kind := 'exam';
    v_target := null;
    v_max_attempts := p_max_attempts;
  elsif v_track in ('equiv', 'external', 'grad') then
    v_audience := 'other';
    v_kind := 'assignment';
    v_target := 30;
    v_max_attempts := 1;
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
    is_published, exam_kind, lecture_id, audience, target_points,
    max_attempts, show_score, show_correct_answers,
    shuffle_questions, shuffle_options, passing_score
  )
  values (
    p_course_id, btrim(p_title), nullif(btrim(coalesce(p_description, '')), ''),
    p_starts_at, p_ends_at, p_duration_min, false, v_kind, p_lecture_id,
    v_audience, v_target,
    v_max_attempts,
    coalesce(p_show_score, true),
    coalesce(p_show_correct_answers, true),
    coalesce(p_shuffle_questions, false),
    coalesce(p_shuffle_options, false),
    p_passing_score
  )
  returning id into v_id;

  insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
  values (
    v_uid, 'assessment_create', 'exams', v_id,
    jsonb_build_object(
      'course_id', p_course_id,
      'audience', v_audience,
      'kind', v_kind,
      'target_points', v_target,
      'max_attempts', v_max_attempts
    )
  );

  return jsonb_build_object('ok', true, 'data', jsonb_build_object('id', v_id));
end;
$$;

create or replace function public.assessment_update(
  p_exam_id bigint,
  p_title text,
  p_description text default null,
  p_starts_at timestamptz default null,
  p_ends_at timestamptz default null,
  p_duration_min integer default null,
  p_lecture_id bigint default null,
  p_max_attempts integer default 1,
  p_show_score boolean default true,
  p_show_correct_answers boolean default true,
  p_shuffle_questions boolean default false,
  p_shuffle_options boolean default false,
  p_passing_score numeric default null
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
  v_max_attempts integer;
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
  if p_max_attempts is null or p_max_attempts not between 1 and 20 then
    return jsonb_build_object('ok', false, 'error', 'invalid_max_attempts');
  end if;
  if p_passing_score is not null and p_passing_score < 0 then
    return jsonb_build_object('ok', false, 'error', 'invalid_passing_score');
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

  v_max_attempts := case
    when v_exam.audience = 'other' then 1
    else p_max_attempts
  end;

  update public.exams
     set title = btrim(p_title),
         description = nullif(btrim(coalesce(p_description, '')), ''),
         starts_at = p_starts_at,
         ends_at = p_ends_at,
         duration_min = p_duration_min,
         lecture_id = p_lecture_id,
         max_attempts = v_max_attempts,
         show_score = coalesce(p_show_score, true),
         show_correct_answers = coalesce(p_show_correct_answers, true),
         shuffle_questions = coalesce(p_shuffle_questions, false),
         shuffle_options = coalesce(p_shuffle_options, false),
         passing_score = p_passing_score
   where id = p_exam_id;

  insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
  values (
    v_uid, 'assessment_update', 'exams', p_exam_id,
    jsonb_build_object(
      'title', btrim(p_title),
      'max_attempts', v_max_attempts
    )
  );

  return jsonb_build_object('ok', true);
end;
$$;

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
    'max_attempts', e.max_attempts,
    'show_score', e.show_score,
    'show_correct_answers', e.show_correct_answers,
    'shuffle_questions', e.shuffle_questions,
    'shuffle_options', e.shuffle_options,
    'passing_score', e.passing_score,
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
    'max_attempts', v_exam.max_attempts,
    'show_score', v_exam.show_score,
    'show_correct_answers', v_exam.show_correct_answers,
    'shuffle_questions', v_exam.shuffle_questions,
    'shuffle_options', v_exam.shuffle_options,
    'passing_score', v_exam.passing_score,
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

revoke all on function public.assessment_create(
  bigint, text, text, timestamptz, timestamptz, integer, bigint, text,
  integer, boolean, boolean, boolean, boolean, numeric
) from public, anon;
grant execute on function public.assessment_create(
  bigint, text, text, timestamptz, timestamptz, integer, bigint, text,
  integer, boolean, boolean, boolean, boolean, numeric
) to authenticated;

revoke all on function public.assessment_update(
  bigint, text, text, timestamptz, timestamptz, integer, bigint,
  integer, boolean, boolean, boolean, boolean, numeric
) from public, anon;
grant execute on function public.assessment_update(
  bigint, text, text, timestamptz, timestamptz, integer, bigint,
  integer, boolean, boolean, boolean, boolean, numeric
) to authenticated;

revoke all on function public.assessment_list(bigint) from public, anon;
grant execute on function public.assessment_list(bigint) to authenticated;

revoke all on function public.assessment_detail(bigint) from public, anon;
grant execute on function public.assessment_detail(bigint) to authenticated;

notify pgrst, 'reload schema';

commit;
