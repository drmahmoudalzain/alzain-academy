-- Allow the publication notification category in user preferences.
-- Rollback: supabase/rollback/20261206001500_notification_publication_pref.sql

begin;

alter table public.user_notification_prefs
  drop constraint if exists user_notification_prefs_category_check;

alter table public.user_notification_prefs
  add constraint user_notification_prefs_category_check
  check (
    category in (
      'announcement', 'course', 'exam', 'assignment',
      'message', 'system', 'grade', 'publication'
    )
  );

notify pgrst, 'reload schema';

commit;
