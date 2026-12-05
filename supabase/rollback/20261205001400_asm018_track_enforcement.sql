-- ASM-018 track enforcement is forward-only.
--
-- Reverting this migration would re-open cross-track assessment access, so no
-- automatic SQL rollback is provided. For a full environment rollback, restore
-- the pre-rollout database backup documented in:
--   docs/28-ASM-018-SECURITY-ROLLOUT.md
--
-- The exams_select policy is restored by:
--   supabase/rollback/20261205001300_asm018_security_hardening.sql

do $$
begin
  raise notice 'ASM-018 track enforcement is forward-only; restore a backup to revert fully.';
end;
$$;
