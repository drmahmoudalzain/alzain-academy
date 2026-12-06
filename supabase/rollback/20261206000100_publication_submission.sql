-- Rollback for publication 3A submission.
begin;

drop function if exists public.publication_my_submissions();
drop function if exists public.publication_submit(text, text, text, text, text);

drop policy if exists publications_select on public.publications;
create policy publications_select on public.publications
for select
to authenticated
using (public.is_owner() or public.is_assistant());

revoke select on public.publications from authenticated;

drop policy if exists publication_files_insert on storage.objects;
drop policy if exists publication_files_read on storage.objects;
drop policy if exists publication_files_delete on storage.objects;
drop policy if exists publication_files_update on storage.objects;

notify pgrst, 'reload schema';

commit;
