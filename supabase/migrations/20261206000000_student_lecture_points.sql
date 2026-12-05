-- Lecture-level points breakdown for the student points page.
-- Rollback: supabase/rollback/20261206000000_student_lecture_points.sql

begin;

create or replace function public.student_lecture_points()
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
  if v_track not in ('bachelor', 'bachelor_m', 'bachelor_f') then
    return jsonb_build_object(
      'ok', true,
      'data', jsonb_build_object('lectures', '[]'::jsonb)
    );
  end if;

  with lecture_points as (
    select l.id as lecture_id,
           l.title,
           l.scheduled_at,
           c.title as course_title,
           c.code as course_code,
           c.id as course_id,
           coalesce((
             select sum(pl.points)
             from public.points_ledger pl
             where pl.user_id = v_uid
               and pl.source_type = 'attendance'
               and pl.source_id = l.id
           ), 0) as attendance_points,
           coalesce((
             select sum(pl.points)
             from public.points_ledger pl
             join public.questions q on q.id = pl.source_id
             where pl.user_id = v_uid
               and pl.source_type = 'interaction'
               and q.lecture_id = l.id
           ), 0) as interaction_points,
           coalesce((
             select sum(pl.points)
             from public.points_ledger pl
             join public.exams e on e.id = pl.source_id
             where pl.user_id = v_uid
               and pl.source_type = 'exam'
               and e.lecture_id = l.id
           ), 0) as exam_points
    from public.lectures l
    join lateral (
      select coalesce(public.course_for_student_lecture(l.id, v_uid), l.course_id) as course_id
    ) ec on true
    join public.courses c on c.id = ec.course_id
    join public.enrollments en on en.course_id = ec.course_id
      and en.student_id = v_uid and en.status = 'active'
    where exists (
      select 1
      from public.points_ledger pl
      where pl.user_id = v_uid
        and (
          (pl.source_type = 'attendance' and pl.source_id = l.id)
          or (
            pl.source_type = 'interaction'
            and exists (
              select 1 from public.questions q
              where q.id = pl.source_id and q.lecture_id = l.id
            )
          )
          or (
            pl.source_type = 'exam'
            and exists (
              select 1 from public.exams e
              where e.id = pl.source_id and e.lecture_id = l.id
            )
          )
        )
    )
  )
  select jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'lectures', coalesce((
        select jsonb_agg(jsonb_build_object(
          'lecture_id', lp.lecture_id,
          'title', lp.title,
          'course_id', lp.course_id,
          'course_title', lp.course_title,
          'course_code', lp.course_code,
          'scheduled_at', lp.scheduled_at,
          'attendance_points', lp.attendance_points,
          'interaction_points', lp.interaction_points,
          'exam_points', lp.exam_points,
          'total_points', lp.attendance_points + lp.interaction_points + lp.exam_points
        ) order by lp.scheduled_at desc nulls last, lp.lecture_id desc)
        from lecture_points lp
      ), '[]'::jsonb)
    )
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.student_lecture_points() from public, anon;
grant execute on function public.student_lecture_points() to authenticated;

notify pgrst, 'reload schema';

commit;
