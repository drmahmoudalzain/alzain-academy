-- Rollback academic policy editing.
begin;

drop function if exists public.management_update_academic_policies(jsonb);

notify pgrst, 'reload schema';

commit;
