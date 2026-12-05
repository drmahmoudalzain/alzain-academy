-- ASM-013: exam settings and attempt numbering.
-- Rollback: supabase/rollback/20261205000800_asm013_exam_settings.sql

begin;

-- 1) Exam settings with safe defaults that preserve current behavior.
alter table public.exams
  add column max_attempts integer not null default 1,
  add column show_score boolean not null default true,
  add column show_correct_answers boolean not null default true,
  add column shuffle_questions boolean not null default false,
  add column shuffle_options boolean not null default false,
  add column passing_score numeric;

alter table public.exams
  add constraint exams_max_attempts_check check (max_attempts between 1 and 20),
  add constraint exams_passing_score_check
    check (passing_score is null or passing_score >= 0),
  add constraint exams_assignment_attempts_check
    check (exam_kind <> 'assignment' or max_attempts = 1);

-- 2) Attempt numbering. Existing rows become attempt 1 per student/exam.
alter table public.exam_attempts add column attempt_number integer;

update public.exam_attempts a
set attempt_number = s.rn
from (
  select id,
         row_number() over (
           partition by exam_id, student_id
           order by started_at, id
         ) as rn
  from public.exam_attempts
) s
where a.id = s.id;

alter table public.exam_attempts
  alter column attempt_number set default 1,
  alter column attempt_number set not null;

alter table public.exam_attempts
  add constraint exam_attempts_attempt_number_check
    check (attempt_number >= 1);

-- 3) The old one-attempt-per-exam rule becomes per attempt number.
alter table public.exam_attempts
  drop constraint exam_attempts_exam_id_student_id_key;

create unique index exam_attempts_exam_student_attempt_uniq
  on public.exam_attempts (exam_id, student_id, attempt_number);

create index idx_exam_attempts_exam_student
  on public.exam_attempts (exam_id, student_id);

notify pgrst, 'reload schema';

commit;
