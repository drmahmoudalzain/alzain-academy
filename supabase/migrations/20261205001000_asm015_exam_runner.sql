-- ASM-015: exam runner timer, attempt limits, and review gating.
-- Rollback: supabase/rollback/20261205001000_asm015_exam_runner.sql

begin;

-- 1) Start/resume an attempt, respecting max_attempts and the exam window.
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

-- 2) Reject saves after the deadline (2-minute grace for network latency).
create or replace function public.student_exam_save_answer(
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
  v_ok boolean;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not authenticated');
  end if;

  select true into v_ok
  from public.exam_attempts a
  join public.exams e on e.id = a.exam_id
  join public.exam_questions q on q.exam_id = a.exam_id
  where a.id = p_attempt_id
    and a.student_id = v_uid
    and a.submitted_at is null
    and q.id = p_question_id
    and (
      e.duration_min is null
      or now() <= a.started_at + (e.duration_min || ' minutes')::interval + interval '2 minutes'
    )
    and (e.ends_at is null or now() <= e.ends_at + interval '2 minutes')
  limit 1;

  if v_ok is not true then
    if exists (
      select 1 from public.exam_attempts a
      where a.id = p_attempt_id and a.student_id = v_uid and a.submitted_at is null
    ) then
      return jsonb_build_object('ok', false, 'error', 'time_up');
    end if;
    return jsonb_build_object('ok', false, 'error', 'attempt_closed');
  end if;

  insert into public.exam_answers (attempt_id, question_id, choice_index, choice_indices, text)
  values (p_attempt_id, p_question_id, p_choice_index, p_choice_indices, p_text)
  on conflict (attempt_id, question_id) do update
    set choice_index = excluded.choice_index,
        choice_indices = excluded.choice_indices,
        text = excluded.text;

  return jsonb_build_object('ok', true, 'data', jsonb_build_object('saved', true));
end;
$$;

-- 3) Reject submissions after the deadline.
create or replace function public.student_exam_submit(p_attempt_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_exam_id bigint;
  v_started_at timestamptz;
  v_duration_min integer;
  v_ends_at timestamptz;
  v_has_essay boolean;
  v_score numeric(6,2);
  v_lecture_id bigint;
  v_course_id bigint;
  v_effective_course_id bigint;
  v_lecture_type text;
  v_cap integer;
  v_points integer;
  v_award jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not authenticated');
  end if;

  select a.exam_id, a.started_at, e.duration_min, e.ends_at
    into v_exam_id, v_started_at, v_duration_min, v_ends_at
  from public.exam_attempts a
  join public.exams e on e.id = a.exam_id
  where a.id = p_attempt_id and a.student_id = v_uid and a.submitted_at is null;

  if v_exam_id is null then
    return jsonb_build_object('ok', false, 'error', 'attempt_closed');
  end if;

  if (v_duration_min is not null
      and now() > v_started_at + (v_duration_min || ' minutes')::interval + interval '2 minutes')
     or (v_ends_at is not null and now() > v_ends_at + interval '2 minutes') then
    return jsonb_build_object('ok', false, 'error', 'time_up');
  end if;

  select exists(select 1 from public.exam_questions where exam_id = v_exam_id and type = 'essay') into v_has_essay;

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
  where q.exam_id = v_exam_id
    and not exists (select 1 from public.exam_answers aa where aa.attempt_id = p_attempt_id and aa.question_id = q.id)
    and q.type <> 'essay'
  on conflict (attempt_id, question_id) do nothing;

  select coalesce(sum(points), 0) into v_score from public.exam_answers where attempt_id = p_attempt_id;

  update public.exam_attempts
     set submitted_at = now(),
         score = v_score,
         status = case when v_has_essay then 'submitted' else 'graded' end,
         graded_at = case when v_has_essay then null else now() end
   where id = p_attempt_id;

  select e.lecture_id, e.course_id into v_lecture_id, v_course_id
  from public.exams e where e.id = v_exam_id;

  v_effective_course_id := v_course_id;

  if v_lecture_id is not null then
    select coalesce(public.course_for_student_lecture(v_lecture_id, v_uid), exams.course_id)
      into v_effective_course_id
    from public.exams exams
    where exams.id = v_exam_id;

    select l.lecture_type into v_lecture_type
    from public.lectures l where l.id = v_lecture_id;

    select (p.value #>> '{}')::integer into v_cap
    from public.academic_policies p
    where p.key = case when v_lecture_type = 'recorded' then 'recorded_exam_points' else 'lecture_exam_points' end;

    if v_cap is not null then
      v_points := least(v_score, v_cap)::integer;

      select public.lecture_points_award(v_lecture_id, v_uid, v_effective_course_id) into v_award;

      if (v_award ->> 'ok')::boolean is true then
        insert into public.points_ledger (user_id, course_id, source_type, source_id, source_detail, points, created_at)
        values (v_uid, v_effective_course_id, 'exam', v_exam_id,
                jsonb_build_object('lecture_id', v_lecture_id)::text, v_points, now())
        on conflict on constraint points_ledger_user_course_source_uniq do nothing;
      end if;
    end if;
  end if;

  return jsonb_build_object('ok', true, 'data', jsonb_build_object('attempt_id', p_attempt_id, 'score', v_score));
end;
$$;

-- 4) Review gating: hide score and correct answers when configured.
create or replace function public.student_exam_result(p_attempt_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_result jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not authenticated');
  end if;

  select jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'attempt', jsonb_build_object(
        'id', a.id,
        'attempt_number', a.attempt_number,
        'started_at', a.started_at,
        'submitted_at', a.submitted_at,
        'score', case when e.show_score then a.score else null end,
        'status', a.status,
        'duration_used_min', extract(epoch from (a.submitted_at - a.started_at)) / 60
      ),
      'exam', jsonb_build_object(
        'id', e.id, 'title', e.title, 'course_title', c.title,
        'course_code', c.code, 'teacher', u.name,
        'duration_min', e.duration_min,
        'max_attempts', e.max_attempts,
        'show_score', e.show_score,
        'show_correct_answers', e.show_correct_answers,
        'passing_score', e.passing_score,
        'total_points', (select coalesce(sum(q.points), 0) from public.exam_questions q where q.exam_id = e.id)
      ),
      'stats', jsonb_build_object(
        'correct', case when e.show_score then (
          select count(*) from public.exam_answers aa
          join public.exam_questions q on q.id = aa.question_id
          where aa.attempt_id = a.id and coalesce(aa.points, 0) > 0
        ) else null end,
        'wrong', case when e.show_score then (
          select count(*) from public.exam_answers aa
          join public.exam_questions q on q.id = aa.question_id
          where aa.attempt_id = a.id and coalesce(aa.points, 0) = 0 and q.type <> 'essay'
        ) else null end,
        'unanswered', (select count(*) from public.exam_questions q
                       where q.exam_id = e.id
                         and not exists (select 1 from public.exam_answers aa where aa.attempt_id = a.id and aa.question_id = q.id)),
        'essay_pending', (select count(*) from public.exam_answers aa
                          join public.exam_questions q on q.id = aa.question_id
                          where aa.attempt_id = a.id and q.type = 'essay' and aa.points is null)
      ),
      'review', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', q.id,
          'type', q.type,
          'text', q.text,
          'options', q.options,
          'points', q.points,
          'correct_index', case when e.show_correct_answers then q.correct_index else null end,
          'correct_indices', case when e.show_correct_answers then q.correct_indices else null end,
          'my_choice_index', aa.choice_index,
          'my_choice_indices', aa.choice_indices,
          'my_text', aa.text,
          'earned', case when e.show_score then aa.points else null end,
          'feedback', aa.feedback
        ) order by q.position, q.id)
        from public.exam_questions q
        left join public.exam_answers aa on aa.question_id = q.id and aa.attempt_id = a.id
        where q.exam_id = e.id
      ), '[]'::jsonb)
    )
  )
  into v_result
  from public.exam_attempts a
  join public.exams e on e.id = a.exam_id
  join public.courses c on c.id = e.course_id
  left join public.users u on u.id = c.teacher_id
  where a.id = p_attempt_id and a.student_id = v_uid and a.submitted_at is not null;

  if v_result is null then
    return jsonb_build_object('ok', false, 'error', 'result_not_found');
  end if;
  return v_result;
end;
$$;

-- 5) Student list: latest attempt, attempts left, and retake status.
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
             when la.id is not null and la.submitted_at is null then
               case
                 when e.duration_min is not null
                      and now() > la.started_at + (e.duration_min || ' minutes')::interval + interval '2 minutes'
                   then 'missed'
                 else 'open'
               end
             when e.starts_at is not null and now() < e.starts_at then 'upcoming'
             when e.ends_at is not null and now() > e.ends_at then
               case when la.submitted_at is not null then 'completed' else 'missed' end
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

revoke all on function public.student_exam_take(bigint) from public, anon;
grant execute on function public.student_exam_take(bigint) to authenticated;

revoke all on function public.student_exam_save_answer(bigint, bigint, integer, jsonb, text) from public, anon;
grant execute on function public.student_exam_save_answer(bigint, bigint, integer, jsonb, text) to authenticated;

revoke all on function public.student_exam_submit(bigint) from public, anon;
grant execute on function public.student_exam_submit(bigint) to authenticated;

revoke all on function public.student_exam_result(bigint) from public, anon;
grant execute on function public.student_exam_result(bigint) to authenticated;

revoke all on function public.student_exams() from public, anon;
grant execute on function public.student_exams() to authenticated;

notify pgrst, 'reload schema';

commit;
