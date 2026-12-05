-- ASM-018: enforce the student's own track on assessment lists and starts.
-- Rollback: supabase/rollback/20261205001400_asm018_track_enforcement.sql

begin;

-- 1) Bachelor exams: own track plus the shared 'bachelor' track.
create or replace function public.student_exam_take(p_exam_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_track text;
  v_level smallint;
  v_exam record;
  v_attempt_id bigint;
  v_started_at timestamptz;
  v_submitted_at timestamptz;
  v_attempt_number integer;
  v_count integer := 0;
  v_result jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not authenticated');
  end if;

  select u.track, u.level into v_track, v_level
  from public.users u where u.id = v_uid;

  if v_track not in ('bachelor', 'bachelor_m', 'bachelor_f')
     or v_level not between 1 and 4 then
    return jsonb_build_object('ok', false, 'error', 'exam_not_found');
  end if;

  select e.*, c.title as course_title, c.code as course_code,
         (select count(*) from public.exam_questions q where q.exam_id = e.id) as questions_count,
         (select coalesce(sum(q.points), 0) from public.exam_questions q where q.exam_id = e.id) as total_points
  into v_exam
  from public.exams e
  join public.courses c on c.id = e.course_id
  join public.enrollments en on en.course_id = c.id and en.student_id = v_uid and en.status = 'active'
  where e.id = p_exam_id
    and e.is_published = true
    and e.audience = 'bachelor'
    and c.track in ('bachelor', 'bachelor_m', 'bachelor_f')
    and (v_track = 'bachelor' or c.track in ('bachelor', v_track))
    and c.level = v_level
  limit 1;

  if v_exam.id is null then
    return jsonb_build_object('ok', false, 'error', 'exam_not_found');
  end if;

  if v_exam.starts_at is not null and now() < v_exam.starts_at then
    return jsonb_build_object('ok', false, 'error', 'exam_not_started');
  end if;
  if v_exam.ends_at is not null and now() > v_exam.ends_at then
    return jsonb_build_object('ok', false, 'error', 'exam_closed');
  end if;

  select count(*) into v_count
  from public.exam_attempts
  where exam_id = p_exam_id and student_id = v_uid;

  select id, started_at, submitted_at, attempt_number
    into v_attempt_id, v_started_at, v_submitted_at, v_attempt_number
  from public.exam_attempts
  where exam_id = p_exam_id and student_id = v_uid
  order by attempt_number desc
  limit 1;

  if v_attempt_id is not null then
    if v_submitted_at is not null then
      v_attempt_id := null;
    elsif v_exam.duration_min is not null
          and now() > v_started_at + (v_exam.duration_min || ' minutes')::interval then
      if v_count >= v_exam.max_attempts then
        return jsonb_build_object('ok', false, 'error', 'attempt_expired');
      end if;
      v_attempt_id := null;
    end if;
  end if;

  if v_attempt_id is null then
    if v_count >= v_exam.max_attempts then
      return jsonb_build_object('ok', false, 'error', 'max_attempts_reached');
    end if;

    insert into public.exam_attempts (
      exam_id, student_id, attempt_number, started_at, status
    )
    values (
      p_exam_id, v_uid, v_count + 1, now(), 'in_progress'
    )
    returning id, started_at, attempt_number
      into v_attempt_id, v_started_at, v_attempt_number;
  end if;

  select jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'attempt_id', v_attempt_id,
      'attempt_started_at', v_started_at,
      'attempt_number', v_attempt_number,
      'max_attempts', v_exam.max_attempts,
      'exam', jsonb_build_object(
        'id', v_exam.id,
        'title', v_exam.title,
        'description', v_exam.description,
        'course_title', v_exam.course_title,
        'course_code', v_exam.course_code,
        'duration_min', v_exam.duration_min,
        'show_score', v_exam.show_score,
        'show_correct_answers', v_exam.show_correct_answers,
        'questions_count', v_exam.questions_count,
        'total_points', v_exam.total_points,
        'starts_at', v_exam.starts_at,
        'ends_at', v_exam.ends_at
      ),
      'questions', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', q.id,
          'type', q.type,
          'text', q.text,
          'options', q.options,
          'points', q.points,
          'position', q.position,
          'my_answer', (
            select jsonb_build_object(
              'choice_index', aa.choice_index,
              'choice_indices', aa.choice_indices,
              'text', aa.text
            )
            from public.exam_answers aa
            where aa.attempt_id = v_attempt_id and aa.question_id = q.id
            limit 1
          )
        ) order by q.position, q.id)
        from public.exam_questions q where q.exam_id = p_exam_id
      ), '[]'::jsonb)
    )
  ) into v_result;

  return v_result;
end;
$$;

create or replace function public.student_exams()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_track text;
  v_level smallint;
  v_result jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not authenticated');
  end if;

  select u.track, u.level into v_track, v_level
  from public.users u where u.id = v_uid;

  if v_track not in ('bachelor', 'bachelor_m', 'bachelor_f')
     or v_level not between 1 and 4 then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  with latest_attempts as (
    select distinct on (exam_id)
           exam_id, id, attempt_number, status, score, submitted_at, started_at
      from public.exam_attempts
     where student_id = v_uid
     order by exam_id, attempt_number desc
  ),
  attempt_stats as (
    select exam_id,
           count(*) as attempts_count,
           count(*) filter (where submitted_at is not null) as submitted_count,
           max(score) filter (where submitted_at is not null) as best_score
      from public.exam_attempts
     where student_id = v_uid
     group by exam_id
  ),
  rows as (
    select e.id, e.course_id, e.title, e.description, e.starts_at, e.ends_at,
           e.duration_min, e.exam_kind, e.max_attempts,
           c.title as course_title, c.code as course_code, c.color as course_color,
           la.id as attempt_id, la.status as attempt_status, la.score as attempt_score,
           la.submitted_at, la.attempt_number,
           coalesce(ast.attempts_count, 0) as attempts_count,
           coalesce(ast.submitted_count, 0) as submitted_count,
           ast.best_score,
           (select count(*) from public.exam_questions q where q.exam_id = e.id) as questions_count,
           (select coalesce(sum(q.points), 0) from public.exam_questions q where q.exam_id = e.id) as total_points,
           case
             when e.ends_at is not null and now() > e.ends_at then
               case when la.submitted_at is not null then 'completed' else 'missed' end
             when la.id is not null and la.submitted_at is null then
               case
                 when e.duration_min is not null
                      and now() > la.started_at + (e.duration_min || ' minutes')::interval + interval '2 minutes'
                   then 'missed'
                 else 'open'
               end
             when e.starts_at is not null and now() < e.starts_at then 'upcoming'
             when coalesce(ast.attempts_count, 0) >= e.max_attempts then
               case when la.submitted_at is not null then 'completed' else 'missed' end
             else 'open'
           end as computed_status
      from public.exams e
      join public.courses c on c.id = e.course_id
      join public.enrollments en on en.course_id = c.id and en.student_id = v_uid and en.status = 'active'
      left join latest_attempts la on la.exam_id = e.id
      left join attempt_stats ast on ast.exam_id = e.id
     where e.is_published = true
       and e.audience = 'bachelor'
       and c.track in ('bachelor', 'bachelor_m', 'bachelor_f')
       and (v_track = 'bachelor' or c.track in ('bachelor', v_track))
       and c.level = v_level
  )
  select jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'stats', jsonb_build_object(
        'total', (select count(*) from rows),
        'completed', (select count(*) from rows where submitted_count > 0),
        'upcoming', (select count(*) from rows where computed_status = 'upcoming'),
        'open', (select count(*) from rows where computed_status = 'open'),
        'average', coalesce((
          select round(avg(case when total_points > 0 then (best_score * 100 / total_points) end))
          from rows where best_score is not null and total_points > 0
        ), 0)
      ),
      'courses', coalesce((
        select jsonb_agg(jsonb_build_object('id', c.id, 'title', c.title, 'code', c.code, 'color', c.color) order by c.code)
        from public.courses c
        join public.enrollments en on en.course_id = c.id and en.student_id = v_uid and en.status = 'active'
        where c.track in ('bachelor', 'bachelor_m', 'bachelor_f')
          and (v_track = 'bachelor' or c.track in ('bachelor', v_track))
          and c.level = v_level
      ), '[]'::jsonb),
      'exams', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', r.id, 'course_id', r.course_id,
          'course_title', r.course_title, 'course_code', r.course_code, 'course_color', r.course_color,
          'title', r.title, 'description', r.description,
          'starts_at', r.starts_at, 'ends_at', r.ends_at, 'duration_min', r.duration_min,
          'exam_kind', r.exam_kind, 'questions_count', r.questions_count,
          'total_points', r.total_points, 'status', r.computed_status,
          'attempt_id', r.attempt_id, 'attempt_status', r.attempt_status,
          'attempt_number', r.attempt_number,
          'attempts_count', r.attempts_count,
          'attempts_left', greatest(0, r.max_attempts - r.attempts_count),
          'max_attempts', r.max_attempts,
          'score', r.best_score, 'submitted_at', r.submitted_at
        ) order by r.starts_at desc nulls last, r.id desc)
        from rows r
      ), '[]'::jsonb)
    )
  ) into v_result;

  return v_result;
end;
$$;

-- 2) Other-track assignments: exact track only.
create or replace function public.student_assignment_take(p_exam_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_track text;
  v_exam record;
  v_attempt_id bigint;
  v_started_at timestamptz;
  v_submitted_at timestamptz;
  v_result jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not authenticated');
  end if;

  select u.track into v_track from public.users u where u.id = v_uid;
  if v_track not in ('equiv', 'external', 'grad') then
    return jsonb_build_object('ok', false, 'error', 'exam_not_found');
  end if;

  select e.*, c.title as course_title, c.code as course_code,
         (select count(*) from public.exam_questions q where q.exam_id = e.id) as questions_count,
         (select coalesce(sum(q.points), 0) from public.exam_questions q where q.exam_id = e.id) as total_points
  into v_exam
  from public.exams e
  join public.courses c on c.id = e.course_id
  join public.enrollments en on en.course_id = c.id and en.student_id = v_uid and en.status = 'active'
  where e.id = p_exam_id
    and e.is_published = true
    and e.audience = 'other'
    and c.track = v_track
  limit 1;

  if v_exam.id is null then
    return jsonb_build_object('ok', false, 'error', 'exam_not_found');
  end if;

  select id, started_at, submitted_at into v_attempt_id, v_started_at, v_submitted_at
  from public.exam_attempts
  where exam_id = p_exam_id and student_id = v_uid
  limit 1;

  if v_attempt_id is not null and v_submitted_at is not null then
    return jsonb_build_object('ok', false, 'error', 'already_submitted');
  end if;

  if v_attempt_id is null then
    insert into public.exam_attempts (exam_id, student_id, started_at, status)
    values (p_exam_id, v_uid, now(), 'in_progress')
    returning id, started_at into v_attempt_id, v_started_at;
  end if;

  select jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'attempt_id', v_attempt_id,
      'attempt_started_at', v_started_at,
      'exam', jsonb_build_object(
        'id', v_exam.id,
        'title', v_exam.title,
        'description', v_exam.description,
        'course_title', v_exam.course_title,
        'course_code', v_exam.course_code,
        'target_points', v_exam.target_points,
        'questions_count', v_exam.questions_count,
        'total_points', v_exam.total_points
      ),
      'questions', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', q.id,
          'type', q.type,
          'text', q.text,
          'options', q.options,
          'points', q.points,
          'position', q.position,
          'my_answer', (
            select jsonb_build_object(
              'choice_index', aa.choice_index,
              'choice_indices', aa.choice_indices,
              'text', aa.text
            )
            from public.exam_answers aa
            where aa.attempt_id = v_attempt_id and aa.question_id = q.id
            limit 1
          )
        ) order by q.position, q.id)
        from public.exam_questions q where q.exam_id = p_exam_id
      ), '[]'::jsonb)
    )
  ) into v_result;

  return v_result;
end;
$$;

create or replace function public.student_assignment_quizzes()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_track text;
  v_result jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not authenticated');
  end if;

  select u.track into v_track from public.users u where u.id = v_uid;

  if v_track not in ('equiv', 'external', 'grad') then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  with rows as (
    select e.id, e.course_id, e.title, e.description, e.target_points, e.exam_kind,
           c.title as course_title, c.code as course_code, c.color as course_color,
           a.id as attempt_id, a.status as attempt_status, a.score as attempt_score,
           a.submitted_at,
           (select count(*) from public.exam_questions q where q.exam_id = e.id) as question_count,
           (select coalesce(sum(q.points), 0) from public.exam_questions q where q.exam_id = e.id) as total_points,
           (
             select count(*)
             from public.exams e2
             join public.courses c2 on c2.id = e2.course_id
             where c2.id = e.course_id and e2.audience = 'other' and e2.is_published = true
               and c2.track = v_track
           ) as course_quiz_count
    from public.exams e
    join public.courses c on c.id = e.course_id
    join public.enrollments en on en.course_id = c.id and en.student_id = v_uid and en.status = 'active'
    left join public.exam_attempts a on a.exam_id = e.id and a.student_id = v_uid
    where e.is_published = true
      and e.audience = 'other'
      and c.track = v_track
  )
  select jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'stats', jsonb_build_object(
        'total', (select count(*) from rows),
        'completed', (select count(*) from rows where attempt_id is not null and submitted_at is not null),
        'pending', (select count(*) from rows where attempt_id is null or submitted_at is null)
      ),
      'assignments', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', r.id, 'course_id', r.course_id,
          'course_title', r.course_title, 'course_code', r.course_code, 'course_color', r.course_color,
          'title', r.title, 'description', r.description,
          'target_points', r.target_points, 'exam_kind', r.exam_kind,
          'question_count', r.question_count, 'total_points', r.total_points,
          'course_quiz_count', r.course_quiz_count,
          'attempt_id', r.attempt_id, 'attempt_status', r.attempt_status,
          'score', r.attempt_score, 'submitted_at', r.submitted_at
        ) order by r.course_code, r.id desc)
        from rows r
      ), '[]'::jsonb)
    )
  ) into v_result;

  return v_result;
end;
$$;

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
  join public.courses c on c.id = e.course_id
  where a.id = p_attempt_id
    and a.student_id = v_uid
    and a.submitted_at is null
    and q.id = p_question_id
    and e.audience = 'other'
    and c.track = v_track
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
  where c.id = v_exam.course_id and c.track = v_track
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
      least(30, greatest(0, round(v_earned)))::integer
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

revoke all on function public.student_exam_take(bigint) from public, anon;
grant execute on function public.student_exam_take(bigint) to authenticated;

revoke all on function public.student_exams() from public, anon;
grant execute on function public.student_exams() to authenticated;

revoke all on function public.student_assignment_take(bigint) from public, anon;
grant execute on function public.student_assignment_take(bigint) to authenticated;

revoke all on function public.student_assignment_quizzes() from public, anon;
grant execute on function public.student_assignment_quizzes() to authenticated;

revoke all on function public.student_assignment_save_answer(bigint, bigint, integer, jsonb, text) from public, anon;
grant execute on function public.student_assignment_save_answer(bigint, bigint, integer, jsonb, text) to authenticated;

revoke all on function public.student_assignment_quiz_submit(bigint) from public, anon;
grant execute on function public.student_assignment_quiz_submit(bigint) to authenticated;

notify pgrst, 'reload schema';

commit;
