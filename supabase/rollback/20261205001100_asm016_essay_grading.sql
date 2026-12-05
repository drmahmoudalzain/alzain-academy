-- Rollback for ASM-016: remove essay grading RPCs.
begin;

drop function if exists public.teacher_grade_essay(bigint, bigint, numeric, text);
drop function if exists public.teacher_grading_detail(bigint);
drop function if exists public.teacher_list_grading_queue(bigint);

notify pgrst, 'reload schema';

commit;
