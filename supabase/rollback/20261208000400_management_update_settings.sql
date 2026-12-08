-- Rollback batch settings update.
begin;

drop function if exists public.management_update_settings(jsonb);

notify pgrst, 'reload schema';

commit;
