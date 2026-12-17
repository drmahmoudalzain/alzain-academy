-- Rollback for Publication 3G.
begin;

drop function if exists public.management_send_publication_review_reminders();
drop table if exists public.publication_review_reminder_log;

notify pgrst, 'reload schema';
commit;
