-- Rollback for ASM-013.
-- NOTE: restoring the one-attempt constraint fails if multiple attempts exist;
-- remove duplicates first, or restore from backup.
begin;

drop index if exists public.exam_attempts_exam_student_attempt_uniq;
drop index if exists public.idx_exam_attempts_exam_student;

alter table public.exam_attempts
  drop constraint if exists exam_attempts_attempt_number_check;

alter table public.exam_attempts
  add constraint exam_attempts_exam_id_student_id_key
    unique (exam_id, student_id);

alter table public.exam_attempts drop column if exists attempt_number;

alter table public.exams
  drop constraint if exists exams_assignment_attempts_check,
  drop constraint if exists exams_passing_score_check,
  drop constraint if exists exams_max_attempts_check;

alter table public.exams
  drop column if exists max_attempts,
  drop column if exists show_score,
  drop column if exists show_correct_answers,
  drop column if exists shuffle_questions,
  drop column if exists shuffle_options,
  drop column if exists passing_score;

notify pgrst, 'reload schema';

commit;
