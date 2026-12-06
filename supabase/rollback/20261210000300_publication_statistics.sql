-- Rollback for Publication 3H.
begin;

drop function if exists public.management_publication_statistics();

notify pgrst, 'reload schema';
commit;
