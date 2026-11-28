-- 0130_bachelor_lecture_points_30.sql
-- Applies confirmed bachelor lecture points rule:
-- first 10 lectures per course count; each counted lecture max 30 points:
-- 10 attendance + 10 interaction + 10 exam.
-- Attendance accrues by time: 1 point per 10 minutes, cap 10.
-- Applies to old and new data by recomputing lecture-source ledger rows.

begin;

insert into public.academic_policies (key, value, description) values
  ('lecture_count_cap', '10'::jsonb, 'أول محاضرات تُحتسب للطالب في المقرر'),
  ('lecture_attendance_points', '10'::jsonb, 'سقف نقاط حضور المحاضرة الواحدة'),
  ('lecture_interaction_points', '10'::jsonb, 'سقف نقاط تفاعل المحاضرة الواحدة'),
  ('lecture_exam_points', '10'::jsonb, 'سقف اختبار المحاضرة المباشرة أو الإلكترونية'),
  ('recorded_exam_points', '30'::jsonb, 'سقف اختبار المحاضرة المسجّلة'),
  ('attendance_minutes_per_point', '10'::jsonb, 'الدقائق المطلوبة لنقطة الحضور'),
  ('attendance_points_cap', '10'::jsonb, 'أقصى نقاط حضور للمحاضرة'),
  ('attendance_required_minutes', '0'::jsonb, 'لا يوجد حد أدنى قبل احتساب نقاط الحضور؛ نقطة لكل 10 دقائق')
on conflict (key) do update
   set value = excluded.value,
       description = excluded.description,
       updated_at = now();

create or replace function public.lecture_points_award(
  p_lecture_id bigint,
  p_student_id bigint,
  p_course_id bigint
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cap      integer;
  v_count    integer;
  v_already  boolean;
begin
  select (p.value #>> '{}')::integer into v_cap
  from public.academic_policies p
  where p.key = 'lecture_count_cap';
  if v_cap is null then
    return jsonb_build_object('ok', false, 'error', 'سياسات النقاط غير مكتملة');
  end if;

  with awarded_lectures as (
    select pl.source_id as lecture_id
    from public.points_ledger pl
    where pl.user_id = p_student_id
      and pl.course_id = p_course_id
      and pl.source_type = 'attendance'
      and pl.source_id is not null
    union
    select q.lecture_id as lecture_id
    from public.points_ledger pl
    join public.questions q on q.id = pl.source_id
    where pl.user_id = p_student_id
      and pl.course_id = p_course_id
      and pl.source_type = 'interaction'
      and q.lecture_id is not null
    union
    select e.lecture_id as lecture_id
    from public.points_ledger pl
    join public.exams e on e.id = pl.source_id
    where pl.user_id = p_student_id
      and pl.course_id = p_course_id
      and pl.source_type = 'exam'
      and e.lecture_id is not null
  )
  select count(*), bool_or(lecture_id = p_lecture_id)
    into v_count, v_already
  from awarded_lectures;

  return jsonb_build_object(
    'ok', v_already or v_count < v_cap,
    'count', v_count,
    'cap', v_cap,
    'lecture_id', p_lecture_id
  );
end;
$$;

create or replace function public.student_lecture_presence_heartbeat(
  p_lecture_id bigint,
  p_seconds integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid          bigint := public.current_user_id();
  v_effective_course_id bigint;
  v_total_seconds integer;
  v_lecture_type text;
  v_minutes_per_point integer;
  v_cap integer;
  v_points integer;
  v_award jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not authenticated');
  end if;

  select coalesce(public.course_for_student_lecture(l.id, v_uid), l.course_id), l.lecture_type
    into v_effective_course_id, v_lecture_type
  from public.lectures l
  where l.id = p_lecture_id;

  if v_effective_course_id is null
     or not exists (
       select 1 from public.enrollments e
       where e.course_id = v_effective_course_id
         and e.student_id = v_uid
         and e.status = 'active'
     ) then
    return jsonb_build_object('ok', false, 'error', 'lecture_not_found');
  end if;

  insert into public.lecture_presence (lecture_id, student_id, total_seconds, last_heartbeat_at)
  values (
    p_lecture_id, v_uid,
    least(7200, least(greatest(0, coalesce(p_seconds, 0)), 60)),
    now()
  )
  on conflict (lecture_id, student_id) do update
     set total_seconds = least(7200,
           public.lecture_presence.total_seconds
           + least(
               greatest(0, coalesce(p_seconds, 0)),
               greatest(0, extract(epoch from now() - public.lecture_presence.last_heartbeat_at)::int),
               60
             )),
         last_heartbeat_at = now()
  returning total_seconds into v_total_seconds;

  if v_lecture_type <> 'recorded' then
    select (p.value #>> '{}')::integer into v_minutes_per_point
    from public.academic_policies p where p.key = 'attendance_minutes_per_point';
    select (p.value #>> '{}')::integer into v_cap
    from public.academic_policies p where p.key = 'attendance_points_cap';
    if v_minutes_per_point is not null and v_minutes_per_point > 0 and v_cap is not null then
      v_points := least(v_cap, floor(v_total_seconds::numeric / 60 / v_minutes_per_point)::integer);
      if v_points > 0 then
        select public.lecture_points_award(p_lecture_id, v_uid, v_effective_course_id) into v_award;
        if (v_award ->> 'ok')::boolean is true then
          insert into public.points_ledger (user_id, course_id, source_type, source_id, source_detail, points, created_at)
          values (v_uid, v_effective_course_id, 'attendance', p_lecture_id, 'حضور محاضرة', v_points, now())
          on conflict on constraint points_ledger_user_course_source_uniq do update
            set points = greatest(public.points_ledger.points, excluded.points),
                source_detail = excluded.source_detail;
        end if;
      end if;
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'lecture_id', p_lecture_id,
      'total_seconds', v_total_seconds,
      'attendance_points', coalesce((
        select pl.points from public.points_ledger pl
        where pl.user_id = v_uid and pl.course_id = v_effective_course_id
          and pl.source_type = 'attendance' and pl.source_id = p_lecture_id
      ), 0)
    )
  );
end;
$$;

create or replace function public.student_lecture_attendance(
  p_lecture_id bigint,
  p_code text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_row record;
  v_effective_course_id bigint;
  v_total_seconds integer;
  v_minutes_per_point integer;
  v_cap integer;
  v_points integer;
  v_award jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not authenticated');
  end if;

  select l.*, coalesce(public.course_for_student_lecture(l.id, v_uid), l.course_id) as effective_course_id
  into v_row
  from lectures l
  where l.id = p_lecture_id
    and exists (
      select 1 from enrollments e
      where e.course_id = coalesce(public.course_for_student_lecture(l.id, v_uid), l.course_id)
        and e.student_id = v_uid and e.status = 'active'
    )
  limit 1;

  if v_row.id is null then
    return jsonb_build_object('ok', false, 'error', 'lecture_not_found');
  end if;
  v_effective_course_id := v_row.effective_course_id;
  if not v_row.attendance_open then
    return jsonb_build_object('ok', false, 'error', 'attendance_not_open');
  end if;
  if v_row.attendance_code is null or btrim(coalesce(p_code, '')) = '' then
    return jsonb_build_object('ok', false, 'error', 'code_required');
  end if;
  if btrim(p_code) <> btrim(v_row.attendance_code) then
    return jsonb_build_object('ok', false, 'error', 'wrong_code');
  end if;

  insert into public.attendance (lecture_id, student_id, method, code_used, created_at)
  values (p_lecture_id, v_uid, 'code', btrim(p_code), now())
  on conflict (lecture_id, student_id) do nothing;

  select (p.value #>> '{}')::integer into v_minutes_per_point
  from public.academic_policies p where p.key = 'attendance_minutes_per_point';
  select (p.value #>> '{}')::integer into v_cap
  from public.academic_policies p where p.key = 'attendance_points_cap';
  if v_minutes_per_point is null or v_cap is null or v_minutes_per_point <= 0 then
    return jsonb_build_object('ok', false, 'error', 'سياسات النقاط غير مكتملة');
  end if;

  select coalesce(lp.total_seconds, 0) into v_total_seconds
  from public.lecture_presence lp
  where lp.lecture_id = p_lecture_id and lp.student_id = v_uid;

  if v_row.lecture_type <> 'recorded' then
    v_points := least(v_cap, floor(v_total_seconds::numeric / 60 / v_minutes_per_point)::integer);
    if v_points > 0 then
      select public.lecture_points_award(p_lecture_id, v_uid, v_effective_course_id) into v_award;
      if (v_award ->> 'ok')::boolean is true then
        insert into points_ledger (user_id, course_id, source_type, source_id, source_detail, points, created_at)
        values (v_uid, v_effective_course_id, 'attendance', p_lecture_id, 'حضور محاضرة', v_points, now())
        on conflict on constraint points_ledger_user_course_source_uniq do update
          set points = greatest(public.points_ledger.points, excluded.points),
              source_detail = excluded.source_detail;
      end if;
    end if;
  end if;

  return jsonb_build_object('ok', true, 'data', jsonb_build_object(
    'attended', true,
    'total_seconds', coalesce(v_total_seconds, 0),
    'attendance_points', coalesce((
      select pl.points from public.points_ledger pl
      where pl.user_id = v_uid and pl.course_id = v_effective_course_id
        and pl.source_type = 'attendance' and pl.source_id = p_lecture_id
    ), 0)
  ));
end;
$$;

-- Recompute attendance ledger rows from presence for existing data (old+new effect).
with cfg as (
  select
    (select (value #>> '{}')::int from public.academic_policies where key='attendance_minutes_per_point') as mpp,
    (select (value #>> '{}')::int from public.academic_policies where key='attendance_points_cap') as cap,
    (select (value #>> '{}')::int from public.academic_policies where key='lecture_count_cap') as lec_cap
), presence_rows as (
  select lp.student_id, lp.lecture_id, l.course_id, l.lecture_type,
         least(cfg.cap, floor(lp.total_seconds::numeric / 60 / nullif(cfg.mpp,0))::int) as pts
  from public.lecture_presence lp
  join public.lectures l on l.id = lp.lecture_id
  cross join cfg
  where lp.total_seconds > 0 and l.lecture_type <> 'recorded'
), ranked as (
  select pr.*, row_number() over (
    partition by pr.student_id, pr.course_id
    order by pr.lecture_id
  ) as rn, cfg.lec_cap
  from presence_rows pr cross join cfg
), eligible as (
  select * from ranked where rn <= lec_cap and pts > 0
)
insert into public.points_ledger (user_id, course_id, source_type, source_id, source_detail, points, created_at)
select e.student_id, e.course_id, 'attendance', e.lecture_id, 'حضور محاضرة', e.pts, now()
from eligible e
on conflict on constraint points_ledger_user_course_source_uniq do update
  set points = greatest(public.points_ledger.points, excluded.points),
      source_detail = excluded.source_detail;

commit;
