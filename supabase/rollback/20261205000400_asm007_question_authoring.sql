-- Rollback for ASM-007: drop question authoring RPCs.
-- Apply only if 20261205000400_asm007_question_authoring.sql must be reverted.

begin;

drop function if exists public.assessment_reorder_questions(bigint, bigint[]);
drop function if exists public.assessment_delete_question(bigint);
drop function if exists public.assessment_save_question(bigint, text, bigint, text, jsonb, integer, jsonb, numeric, integer);

notify pgrst, 'reload schema';

commit;
