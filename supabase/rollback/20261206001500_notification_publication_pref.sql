-- Rollback publication notification preference category.
begin;

delete from public.user_notification_prefs where category = 'publication';

alter table public.user_notification_prefs
  drop constraint if exists user_notification_prefs_category_check;

alter table public.user_notification_prefs
  add constraint user_notification_prefs_category_check
  check (
    category in (
      'announcement', 'course', 'exam', 'assignment',
      'message', 'system', 'grade'
    )
  );

notify pgrst, 'reload schema';

commit;
