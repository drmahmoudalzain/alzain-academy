-- ASM-012: actual assignment points (0-30), per-course 300 cap, and
-- track-scoped leaderboard for other-track students.
-- Bachelor output stays identical through student_points_bachelor().
-- Rollback: supabase/rollback/20261205000700_asm012_points_tracks.sql

begin;

-- 1) Defense in depth: an assignment ledger row can never exceed 30.
create or replace function public.points_ledger_cap_assignment()
returns trigger
language plpgsql
as $$
begin
  if new.source_type = 'assignment' then
    new.points := least(30, greatest(0, new.points));
  end if;
  return new;
end;
$$;

drop trigger if exists trg_points_ledger_cap_assignment on public.points_ledger;
create trigger trg_points_ledger_cap_assignment
before insert or update of points, source_type on public.points_ledger
for each row execute function public.points_ledger_cap_assignment();

-- 2) Assignment submission awards the real score, capped at the 30-point max.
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
  where c.id = v_exam.course_id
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

  -- Only objective-only assignments are final at submit time.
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

revoke all on function public.student_assignment_quiz_submit(bigint) from public, anon;
grant execute on function public.student_assignment_quiz_submit(bigint) to authenticated;

-- 3) Keep the bachelor calculation untouched.
alter function public.student_points() rename to student_points_bachelor;

revoke all on function public.student_points_bachelor() from public, anon, authenticated;
grant execute on function public.student_points_bachelor() to service_role;

-- 4) Track-aware reader: other tracks rank within their own track, total the
--    best 10 assignment rows per course, and cap each course at 300.
create or replace function public.student_points()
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
    return public.student_points_bachelor();
  end if;

  with track_users as (
    select u.id
      from public.users u
     where u.track = v_track
       and u.role = 'student'
       and u.is_active = true
  ),
  course_points as (
    select en.student_id,
           c.id as course_id,
           c.title as course_title,
           c.code as course_code,
           c.color,
           least(300, greatest(0, coalesce((
             select sum(p.points)
               from (
                 select pl.points
                   from public.points_ledger pl
                  where pl.user_id = en.student_id
                    and pl.course_id = en.course_id
                    and pl.source_type = 'assignment'
                  order by pl.points desc
                  limit 10
               ) p
           ), 0))) as points
      from public.enrollments en
      join public.courses c on c.id = en.course_id
      join track_users tu on tu.id = en.student_id
     where en.status = 'active'
       and coalesce(c.archived, false) = false
       and c.track in ('equiv', 'external', 'grad')
  ),
  totals as (
    select student_id, sum(points)::numeric as total
      from course_points
     group by student_id
  ),
  ranked as (
    select student_id, total, rank() over (order by total desc) as rnk
      from totals
  )
  select jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'total', coalesce((select total from totals where student_id = v_uid), 0),
      'week', coalesce((
        select sum(points) from public.points_ledger
        where user_id = v_uid
          and source_type = 'assignment'
          and created_at >= now() - interval '7 days'
      ), 0),
      'breakdown', jsonb_build_object(
        'attendance', 0,
        'interaction', 0,
        'assignment', coalesce((select total from totals where student_id = v_uid), 0),
        'exam', 0
      ),
      'rank', coalesce((select rnk from ranked where student_id = v_uid), 0),
      'students_count', (select count(*) from track_users),
      'by_course', coalesce((
        select jsonb_agg(jsonb_build_object(
          'course_id', cp.course_id,
          'course_title', cp.course_title,
          'course_code', cp.course_code,
          'color', cp.color,
          'points', cp.points
        ) order by cp.points desc, cp.course_code)
        from course_points cp
        where cp.student_id = v_uid
      ), '[]'::jsonb),
      'leaderboard', coalesce((
        select jsonb_agg(jsonb_build_object(
          'user_id', lb.student_id,
          'name', u.name,
          'points', lb.total,
          'is_me', lb.student_id = v_uid
        ) order by lb.total desc, u.name)
        from (
          select student_id, total
            from totals
           order by total desc
           limit 10
        ) lb
        join public.users u on u.id = lb.student_id
      ), '[]'::jsonb),
      'ledger', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', pl.id,
          'source_type', pl.source_type,
          'source_detail', pl.source_detail,
          'points', pl.points,
          'created_at', pl.created_at,
          'course_title', c.title
        ) order by pl.created_at desc, pl.id desc)
        from (
          select * from public.points_ledger
          where user_id = v_uid
          order by created_at desc
          limit 60
        ) pl
        left join public.courses c on c.id = pl.course_id
      ), '[]'::jsonb)
    )
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.student_points() from public, anon;
grant execute on function public.student_points() to authenticated;

notify pgrst, 'reload schema';

commit;
