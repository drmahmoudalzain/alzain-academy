-- ASM-003: add assessment audience and target points to exams.
-- Existing exams on bachelor courses become audience='bachelor'.
-- Existing exams on equiv/external/grad courses become audience='other',
-- exam_kind='assignment', target_points=30.
-- Apply only after a database backup and owner approval.
-- Rollback: supabase/rollback/20261205000100_asm003_assessment_scope.sql

begin;

alter table public.exams
  add column if not exists audience text,
  add column if not exists target_points numeric(6, 2);

-- Backfill audience from the course track.
update public.exams e
   set audience = case
     when c.track in ('bachelor', 'bachelor_m', 'bachelor_f') then 'bachelor'
     when c.track in ('equiv', 'external', 'grad') then 'other'
     else 'bachelor'
   end
  from public.courses c
 where c.id = e.course_id
   and e.audience is null;

-- Normalize other-track assessments to assignments worth 30 points.
update public.exams
   set exam_kind = 'assignment'
 where audience = 'other'
   and exam_kind <> 'assignment';

update public.exams
   set target_points = 30
 where audience = 'other'
   and target_points is null;

alter table public.exams
  alter column audience set default 'bachelor';

alter table public.exams
  alter column audience set not null;

alter table public.exams
  drop constraint if exists exams_audience_check;

alter table public.exams
  add constraint exams_audience_check
  check (audience in ('bachelor', 'other'));

alter table public.exams
  drop constraint if exists exams_target_points_check;

alter table public.exams
  add constraint exams_target_points_check
  check (target_points is null or target_points > 0);

alter table public.exams
  drop constraint if exists exams_other_target_check;

alter table public.exams
  add constraint exams_other_target_check
  check (audience <> 'other' or target_points = 30);

alter table public.exams
  drop constraint if exists exams_other_kind_check;

alter table public.exams
  add constraint exams_other_kind_check
  check (audience <> 'other' or exam_kind = 'assignment');

create index if not exists idx_exams_audience
  on public.exams(audience);

create index if not exists idx_exams_audience_published
  on public.exams(audience, is_published);

-- A future insert/update cannot attach an assessment to the wrong course track.
create or replace function public.enforce_exam_audience_course()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_track text;
begin
  select c.track into v_track
    from public.courses c
   where c.id = new.course_id;

  if v_track is null then
    raise exception 'course_not_found';
  end if;

  if new.audience = 'bachelor'
     and v_track not in ('bachelor', 'bachelor_m', 'bachelor_f') then
    raise exception 'exam_audience_mismatch';
  end if;

  if new.audience = 'other'
     and v_track not in ('equiv', 'external', 'grad') then
    raise exception 'assignment_audience_mismatch';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_exam_audience_course() from public, anon, authenticated;

drop trigger if exists trg_exams_audience_course on public.exams;

create trigger trg_exams_audience_course
before insert or update of audience, course_id on public.exams
for each row execute function public.enforce_exam_audience_course();

notify pgrst, 'reload schema';

commit;
