-- Consume academic policies in points and compliance calculations.
-- Adds assignment_count_cap (default 10) and removes hardcoded 300/10 where
-- the policy is the intended source of truth.
-- Rollback: supabase/rollback/20261208000600_academic_policy_consumers.sql

begin;

insert into public.academic_policies (key, value, description)
values ('assignment_count_cap', '10'::jsonb, 'عدد الواجبات المحتسبة لكل مقرر')
on conflict (key) do nothing;

create or replace function public.academic_policy_numeric(p_key text)
returns numeric
language sql
stable
security definer
set search_path = 'public'
as $$
  select (p.value #>> '{}')::numeric
  from public.academic_policies p
  where p.key = p_key;
$$;

revoke all on function public.academic_policy_numeric(text) from public, anon;
grant execute on function public.academic_policy_numeric(text) to authenticated;

create or replace function public.management_update_academic_policies(p_policies jsonb)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid bigint := public.current_user_id();
  v_key text;
  v_value jsonb;
  v_number numeric;
  v_allowed text[] := array[
    'course_target_points',
    'course_pass_points',
    'lecture_count_cap',
    'assignment_count_cap',
    'point_sources'
  ];
  v_sources text[] := array['attendance', 'interaction', 'assignment', 'exam'];
  v_target numeric;
  v_pass numeric;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not allowed');
  end if;

  if p_policies is null or jsonb_typeof(p_policies) <> 'object' then
    return jsonb_build_object('ok', false, 'error', 'invalid payload');
  end if;

  for v_key, v_value in
    select key, value from jsonb_each(p_policies)
  loop
    if v_key <> all (v_allowed) then
      return jsonb_build_object('ok', false, 'error', 'key not allowed');
    end if;
  end loop;

  select coalesce(
    (p_policies ->> 'course_target_points')::numeric,
    public.academic_policy_numeric('course_target_points')
  ) into v_target;
  select coalesce(
    (p_policies ->> 'course_pass_points')::numeric,
    public.academic_policy_numeric('course_pass_points')
  ) into v_pass;

  if v_target is null or v_target <= 0 then
    return jsonb_build_object('ok', false, 'error', 'target invalid');
  end if;
  if v_pass is null or v_pass <= 0 then
    return jsonb_build_object('ok', false, 'error', 'pass invalid');
  end if;
  if v_pass >= v_target then
    return jsonb_build_object('ok', false, 'error', 'pass must be below target');
  end if;

  if p_policies ? 'lecture_count_cap' then
    if jsonb_typeof(p_policies -> 'lecture_count_cap') <> 'number' then
      return jsonb_build_object('ok', false, 'error', 'lecture cap invalid');
    end if;
    v_number := (p_policies ->> 'lecture_count_cap')::numeric;
    if v_number <> floor(v_number) or v_number < 1 or v_number > 50 then
      return jsonb_build_object('ok', false, 'error', 'lecture cap invalid');
    end if;
  end if;

  if p_policies ? 'assignment_count_cap' then
    if jsonb_typeof(p_policies -> 'assignment_count_cap') <> 'number' then
      return jsonb_build_object('ok', false, 'error', 'assignment cap invalid');
    end if;
    v_number := (p_policies ->> 'assignment_count_cap')::numeric;
    if v_number <> floor(v_number) or v_number < 1 or v_number > 50 then
      return jsonb_build_object('ok', false, 'error', 'assignment cap invalid');
    end if;
  end if;

  if p_policies ? 'point_sources' then
    if jsonb_typeof(p_policies -> 'point_sources') <> 'array'
      or jsonb_array_length(p_policies -> 'point_sources') = 0
    then
      return jsonb_build_object('ok', false, 'error', 'point sources invalid');
    end if;
    if exists (
      select 1
      from jsonb_array_elements_text(p_policies -> 'point_sources') source
      where source <> all (v_sources)
    ) then
      return jsonb_build_object('ok', false, 'error', 'point sources invalid');
    end if;
  end if;

  for v_key, v_value in
    select key, value from jsonb_each(p_policies)
  loop
    insert into public.academic_policies (key, value)
    values (v_key, v_value)
    on conflict (key) do update
      set value = excluded.value,
          updated_at = now();

    insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
    values (
      v_uid,
      'management_update_academic_policies',
      'academic_policies',
      0,
      jsonb_build_object('key', v_key, 'value', v_value)
    );
  end loop;

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object('updated', (select count(*) from jsonb_object_keys(p_policies)))
  );
end;
$$;

create or replace function public.student_points()
returns jsonb
language plpgsql
stable
security definer
set search_path = 'public'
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
           least(
             coalesce(public.academic_policy_numeric('course_target_points'), 300),
             greatest(0, coalesce((
               select sum(p.points)
                 from (
                   select pl.points
                     from public.points_ledger pl
                    where pl.user_id = en.student_id
                      and pl.course_id = en.course_id
                      and pl.source_type = 'assignment'
                    order by pl.points desc
                    limit coalesce(public.academic_policy_numeric('assignment_count_cap')::int, 10)
                 ) p
             ), 0))
           ) as points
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

create or replace function public.management_student_points()
returns table(
  student_id bigint,
  total_points numeric,
  attendance_points numeric,
  interaction_points numeric,
  assignment_points numeric,
  exam_points numeric
)
language sql
stable
security definer
set search_path = public
as $$
  with accessible as (
    select u.id, u.track
    from public.users u
    where u.role = 'student'
      and (
        public.is_owner()
        or public.is_assistant()
        or exists (
          select 1
          from public.enrollments e
          join public.courses c on c.id = e.course_id
          where e.student_id = u.id
            and c.teacher_id = public.current_user_id()
        )
      )
  ),
  ledger as (
    select
      pl.user_id,
      sum(case when pl.source_type = 'attendance' then pl.points else 0 end)::numeric as attendance,
      sum(case when pl.source_type = 'interaction' then pl.points else 0 end)::numeric as interaction,
      sum(case when pl.source_type = 'exam' then pl.points else 0 end)::numeric as exam
    from public.points_ledger pl
    join accessible a on a.id = pl.user_id
    group by pl.user_id
  ),
  other_course as (
    select
      e.student_id,
      e.course_id,
      least(
        coalesce(public.academic_policy_numeric('course_target_points'), 300),
        greatest(0, coalesce((
          select sum(top.points)
          from (
            select pl.points
            from public.points_ledger pl
            where pl.user_id = e.student_id
              and pl.course_id = e.course_id
              and pl.source_type = 'assignment'
            order by pl.points desc
            limit coalesce(public.academic_policy_numeric('assignment_count_cap')::int, 10)
          ) top
        ), 0))
      )::numeric as points
    from public.enrollments e
    join public.courses c on c.id = e.course_id
    join accessible a on a.id = e.student_id
    where e.status = 'active'
      and coalesce(c.archived, false) = false
      and c.track in ('equiv', 'external', 'grad')
  ),
  other_total as (
    select student_id, sum(points)::numeric as total
    from other_course
    group by student_id
  )
  select
    a.id as student_id,
    case
      when a.track in ('equiv', 'external', 'grad') then coalesce(o.total, 0)
      else coalesce(l.attendance, 0)
        + coalesce(l.interaction, 0)
        + coalesce(l.exam, 0)
    end as total_points,
    case
      when a.track in ('equiv', 'external', 'grad') then 0
      else coalesce(l.attendance, 0)
    end as attendance_points,
    case
      when a.track in ('equiv', 'external', 'grad') then 0
      else coalesce(l.interaction, 0)
    end as interaction_points,
    case
      when a.track in ('equiv', 'external', 'grad') then coalesce(o.total, 0)
      else 0
    end as assignment_points,
    case
      when a.track in ('equiv', 'external', 'grad') then 0
      else coalesce(l.exam, 0)
    end as exam_points
  from accessible a
  left join ledger l on l.user_id = a.id
  left join other_total o on o.student_id = a.id
  order by a.id;
$$;

create or replace function public.owner_assessment_overview(
  p_track text default null,
  p_level integer default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = 'public'
as $$
declare
  v_result jsonb;
begin
  if public.current_user_id() is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;
  if not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  with courses as (
    select c.id, c.title, c.code, c.track, c.level, c.archived,
           u.name as teacher_name
      from public.courses c
      left join public.users u on u.id = c.teacher_id
     where coalesce(c.archived, false) = false
       and (p_track is null or c.track = p_track)
       and (p_level is null or c.level = p_level)
  ),
  assessment_rows as (
    select e.course_id,
           e.id,
           e.title,
           e.audience,
           e.exam_kind,
           e.is_published,
           e.target_points,
           e.created_at,
           (select count(*) from public.exam_questions q where q.exam_id = e.id) as question_count,
           (select coalesce(sum(q.points), 0) from public.exam_questions q where q.exam_id = e.id) as total_points,
           (select count(*) from public.exam_attempts a
             where a.exam_id = e.id and a.submitted_at is not null) as attempts_count,
           (select count(*) from public.exam_answers aa
              join public.exam_questions q on q.id = aa.question_id
              join public.exam_attempts a on a.id = aa.attempt_id
             where a.exam_id = e.id
               and a.submitted_at is not null
               and q.type = 'essay'
               and aa.points is null) as pending_essays,
           (select max(a.submitted_at) from public.exam_attempts a
             where a.exam_id = e.id and a.submitted_at is not null) as last_submission_at
      from public.exams e
      join courses c on c.id = e.course_id
  ),
  course_stats as (
    select c.*,
           (select count(*) from assessment_rows r
             where r.course_id = c.id and r.audience = 'bachelor') as exams_total,
           (select count(*) from assessment_rows r
             where r.course_id = c.id and r.audience = 'bachelor' and r.is_published) as exams_published,
           (select count(*) from assessment_rows r
             where r.course_id = c.id and r.audience = 'other') as assignments_total,
           (select count(*) from assessment_rows r
             where r.course_id = c.id and r.audience = 'other' and r.is_published) as assignments_published,
           (select coalesce(sum(r.total_points), 0) from assessment_rows r
             where r.course_id = c.id and r.audience = 'other' and r.is_published) as assignment_points,
           (select coalesce(sum(r.attempts_count), 0) from assessment_rows r
             where r.course_id = c.id) as attempts_total,
           (select coalesce(sum(r.pending_essays), 0) from assessment_rows r
             where r.course_id = c.id) as pending_essays,
           (select count(distinct a.id)
              from public.exam_attempts a
              join public.exams e on e.id = a.exam_id
              join public.exam_answers aa on aa.attempt_id = a.id
              join public.exam_questions q on q.id = aa.question_id
             where e.course_id = c.id
               and a.submitted_at is not null
               and q.type = 'essay'
               and aa.points is null) as pending_attempts,
           (select max(r.last_submission_at) from assessment_rows r
             where r.course_id = c.id) as last_submission_at,
           case
             when c.track in ('equiv', 'external', 'grad') then
               (select count(*) from assessment_rows r
                 where r.course_id = c.id and r.audience = 'other' and r.is_published)
                 >= coalesce(public.academic_policy_numeric('assignment_count_cap'), 10)
               and (select coalesce(sum(r.total_points), 0) from assessment_rows r
                 where r.course_id = c.id and r.audience = 'other' and r.is_published)
                 >= coalesce(public.academic_policy_numeric('course_target_points'), 300)
             else null
           end as compliant
      from courses c
  )
  select jsonb_build_object(
    'stats', jsonb_build_object(
      'courses', (select count(*) from course_stats),
      'exams_total', (select coalesce(sum(exams_total), 0) from course_stats),
      'exams_published', (select coalesce(sum(exams_published), 0) from course_stats),
      'assignments_total', (select coalesce(sum(assignments_total), 0) from course_stats),
      'assignments_published', (select coalesce(sum(assignments_published), 0) from course_stats),
      'compliant_courses', (select count(*) from course_stats where compliant is true),
      'attempts', (select coalesce(sum(attempts_total), 0) from course_stats),
      'pending_essays', (select coalesce(sum(pending_essays), 0) from course_stats),
      'pending_attempts', (select coalesce(sum(pending_attempts), 0) from course_stats),
      'last_submission_at', (select max(last_submission_at) from course_stats)
    ),
    'courses', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id,
        'title', c.title,
        'code', c.code,
        'track', c.track,
        'level', c.level,
        'archived', c.archived,
        'teacher_name', c.teacher_name,
        'exams_total', c.exams_total,
        'exams_published', c.exams_published,
        'assignments_total', c.assignments_total,
        'assignments_published', c.assignments_published,
        'assignment_points', c.assignment_points,
        'attempts_total', c.attempts_total,
        'pending_essays', c.pending_essays,
        'pending_attempts', c.pending_attempts,
        'last_submission_at', c.last_submission_at,
        'compliant', c.compliant,
        'assessments', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', r.id,
            'title', r.title,
            'audience', r.audience,
            'exam_kind', r.exam_kind,
            'is_published', r.is_published,
            'target_points', r.target_points,
            'question_count', r.question_count,
            'total_points', r.total_points,
            'attempts_count', r.attempts_count,
            'pending_essays', r.pending_essays,
            'last_submission_at', r.last_submission_at
          ) order by r.created_at desc, r.id desc)
          from assessment_rows r
          where r.course_id = c.id
        ), '[]'::jsonb)
      ) order by c.code)
      from course_stats c
    ), '[]'::jsonb)
  ) into v_result;

  return jsonb_build_object('ok', true, 'data', v_result);
end;
$$;

notify pgrst, 'reload schema';

commit;
