-- Rollback for ASM-003: remove audience/target_points and the trigger.
-- Apply only if 20261205000100_asm003_assessment_scope.sql must be reverted.

begin;

drop trigger if exists trg_exams_audience_course on public.exams;
drop function if exists public.enforce_exam_audience_course();

alter table public.exams drop constraint if exists exams_other_kind_check;
alter table public.exams drop constraint if exists exams_other_target_check;
alter table public.exams drop constraint if exists exams_target_points_check;
alter table public.exams drop constraint if exists exams_audience_check;

drop index if exists public.idx_exams_audience_published;
drop index if exists public.idx_exams_audience;

alter table public.exams drop column if exists target_points;
alter table public.exams drop column if exists audience;

notify pgrst, 'reload schema';

commit;
