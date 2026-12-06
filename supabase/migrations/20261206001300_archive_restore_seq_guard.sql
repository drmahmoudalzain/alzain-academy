-- Guard sequence reset for tables without an id column (e.g. enrollments).
-- Rollback: supabase/rollback/20261206001300_archive_restore_seq_guard.sql

begin;

create or replace function public.restore_archive_tables(p_tables jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_table text;
  v_seq text;
  v_order text[] := array[
    'users',
    'courses', 'lectures', 'exams', 'exam_questions', 'exam_attempts', 'exam_answers',
    'assignments', 'submissions', 'enrollments', 'attendance', 'points_ledger',
    'files', 'lecture_presence', 'questions', 'question_answers',
    'course_semester_results', 'notifications', 'chat_rooms', 'chat_messages',
    'ai_generation_usage',
    'publications', 'publication_revisions', 'publication_reviews',
    'publication_review_assignments', 'publication_review_decisions',
    'publication_reviewer_conflicts', 'publication_reviewer_credentials',
    'notification_reads', 'library_favorites', 'ai_conversations', 'ai_messages',
    'user_notification_prefs', 'sessions', 'graduation_approvals'
  ];
begin
  foreach v_table in array v_order loop
    if p_tables ? v_table
       and jsonb_typeof(p_tables -> v_table) = 'array'
       and jsonb_array_length(p_tables -> v_table) > 0 then
      execute format(
        'insert into public.%I select * from jsonb_populate_recordset(null::public.%I, $1)',
        v_table, v_table
      ) using p_tables -> v_table;
    end if;
  end loop;

  foreach v_table in array v_order loop
    if p_tables ? v_table
       and jsonb_typeof(p_tables -> v_table) = 'array'
       and jsonb_array_length(p_tables -> v_table) > 0
       and exists (
         select 1 from information_schema.columns c
         where c.table_schema = 'public'
           and c.table_name = v_table
           and c.column_name = 'id'
       ) then
      v_seq := pg_get_serial_sequence('public.' || v_table, 'id');
      if v_seq is not null then
        execute format(
          'select setval(%L, coalesce((select max(id) from public.%I), 1), true)',
          v_seq, v_table
        );
      end if;
    end if;
  end loop;
end;
$$;

revoke all on function public.restore_archive_tables(jsonb) from public, anon, authenticated;

notify pgrst, 'reload schema';

commit;
