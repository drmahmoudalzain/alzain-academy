-- Rollback for Publication 3E.
begin;

drop function if exists public.management_assign_publication_reviewers_v2(bigint, bigint, bigint, integer);
drop function if exists public.management_clear_publication_conflict(bigint, bigint);
drop function if exists public.management_set_publication_conflict(bigint, bigint, text);
drop function if exists public.management_publication_conflicts(bigint);
drop function if exists public.management_clear_publication_reviewer_credentials(bigint);
drop function if exists public.management_publication_reviewer_credentials();
drop table if exists public.publication_review_conflicts;

notify pgrst, 'reload schema';
commit;
