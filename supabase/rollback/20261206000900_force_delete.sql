-- Rollback for force delete RPCs.
begin;

drop function if exists public.assessment_force_delete(bigint);
drop function if exists public.management_force_delete_lecture(bigint);
drop function if exists public.management_force_delete_course(bigint);
drop function if exists public.management_force_delete_user_cleanup(bigint);

notify pgrst, 'reload schema';

commit;
