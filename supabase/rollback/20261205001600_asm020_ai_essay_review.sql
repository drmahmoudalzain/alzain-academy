-- Rollback for ASM-020: remove AI essay review RPCs and columns.
begin;

drop function if exists public.ai_essay_review_record(bigint, bigint);
drop function if exists public.ai_essay_review_quota(bigint, bigint);
drop function if exists public.ai_essay_review_context(bigint, bigint);

alter table public.ai_generation_usage
  drop column if exists question_id,
  drop column if exists kind;

notify pgrst, 'reload schema';

commit;
