-- Rollback for ASM-010: drop the assignment answer save RPC.
begin;
drop function if exists public.student_assignment_save_answer(bigint, bigint, integer, jsonb, text);
notify pgrst, 'reload schema';
commit;
