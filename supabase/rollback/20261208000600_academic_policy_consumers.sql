-- Rollback the assignment-count policy addition.
-- Policy-aware consumer functions remain in place and fall back to 10/300
-- when a policy row is missing, so this rollback is data-safe.
begin;

delete from public.academic_policies where key = 'assignment_count_cap';

notify pgrst, 'reload schema';

commit;
