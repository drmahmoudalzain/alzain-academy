-- Rollback for publication 3C public catalog.
begin;

drop function if exists public.publication_catalog(text, integer, integer);

notify pgrst, 'reload schema';

commit;
