-- Rollback for ASM-019: remove AI generation quotas.
begin;

drop function if exists public.ai_record_generation(bigint, integer);
drop function if exists public.ai_generation_quota(bigint);
drop table if exists public.ai_generation_usage;

notify pgrst, 'reload schema';

commit;
