-- Rollback for ASM-017: remove the owner assessment overview RPC.
begin;

drop function if exists public.owner_assessment_overview(text, integer);

notify pgrst, 'reload schema';

commit;
