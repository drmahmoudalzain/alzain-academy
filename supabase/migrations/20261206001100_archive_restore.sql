-- Archive snapshots and restore for force-deleted records.
-- Rollback: supabase/rollback/20261206001100_archive_restore.sql

begin;

alter table public.archived_records
  add column if not exists is_restorable boolean not null default false,
  add column if not exists restored_at timestamptz,
  add column if not exists restored_by bigint references public.users(id) on delete set null;

create index if not exists idx_archived_records_restorable
  on public.archived_records(is_restorable, restored_at);

-- Append rows to a JSON array key without duplicating identical rows.
create or replace function public.archive_append(
  p_object jsonb,
  p_key text,
  p_rows jsonb
)
returns jsonb
language sql
immutable
as $$
  select jsonb_set(
    p_object,
    array[p_key],
    (
      select coalesce(jsonb_agg(distinct value), '[]'::jsonb)
      from jsonb_array_elements(
        coalesce(p_object -> p_key, '[]'::jsonb) || coalesce(p_rows, '[]'::jsonb)
      )
    ),
    true
  );
$$;

-- Tables that belong to a course subtree.
create or replace function public.archive_course_tables(p_course_ids bigint[])
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'courses', (
      select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb)
      from public.courses c where c.id = any(p_course_ids)
    ),
    'lectures', (
      select coalesce(jsonb_agg(to_jsonb(l)), '[]'::jsonb)
      from public.lectures l where l.course_id = any(p_course_ids)
    ),
    'exams', (
      select coalesce(jsonb_agg(to_jsonb(e)), '[]'::jsonb)
      from public.exams e where e.course_id = any(p_course_ids)
    ),
    'exam_questions', (
      select coalesce(jsonb_agg(to_jsonb(q)), '[]'::jsonb)
      from public.exam_questions q
      where q.exam_id in (select e.id from public.exams e where e.course_id = any(p_course_ids))
    ),
    'exam_attempts', (
      select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
      from public.exam_attempts a
      where a.exam_id in (select e.id from public.exams e where e.course_id = any(p_course_ids))
    ),
    'exam_answers', (
      select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
      from public.exam_answers a
      where a.attempt_id in (
        select aa.id from public.exam_attempts aa
        where aa.exam_id in (select e.id from public.exams e where e.course_id = any(p_course_ids))
      )
    ),
    'assignments', (
      select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
      from public.assignments a where a.course_id = any(p_course_ids)
    ),
    'submissions', (
      select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb)
      from public.submissions s
      where s.assignment_id in (select a.id from public.assignments a where a.course_id = any(p_course_ids))
    ),
    'enrollments', (
      select coalesce(jsonb_agg(to_jsonb(e)), '[]'::jsonb)
      from public.enrollments e where e.course_id = any(p_course_ids)
    ),
    'attendance', (
      select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
      from public.attendance a
      where a.lecture_id in (select l.id from public.lectures l where l.course_id = any(p_course_ids))
    ),
    'points_ledger', (
      select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb)
      from public.points_ledger p where p.course_id = any(p_course_ids)
    ),
    'files', (
      select coalesce(jsonb_agg(to_jsonb(f)), '[]'::jsonb)
      from public.files f
      where f.course_id = any(p_course_ids)
         or f.lecture_id in (select l.id from public.lectures l where l.course_id = any(p_course_ids))
         or f.assignment_id in (select a.id from public.assignments a where a.course_id = any(p_course_ids))
    ),
    'lecture_presence', (
      select coalesce(jsonb_agg(to_jsonb(lp)), '[]'::jsonb)
      from public.lecture_presence lp
      where lp.lecture_id in (select l.id from public.lectures l where l.course_id = any(p_course_ids))
    ),
    'questions', (
      select coalesce(jsonb_agg(to_jsonb(q)), '[]'::jsonb)
      from public.questions q
      where q.lecture_id in (select l.id from public.lectures l where l.course_id = any(p_course_ids))
    ),
    'question_answers', (
      select coalesce(jsonb_agg(to_jsonb(qa)), '[]'::jsonb)
      from public.question_answers qa
      where qa.question_id in (
        select q.id from public.questions q
        where q.lecture_id in (select l.id from public.lectures l where l.course_id = any(p_course_ids))
      )
    ),
    'course_semester_results', (
      select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb)
      from public.course_semester_results r where r.course_id = any(p_course_ids)
    ),
    'notifications', (
      select coalesce(jsonb_agg(to_jsonb(n)), '[]'::jsonb)
      from public.notifications n where n.course_id = any(p_course_ids)
    ),
    'chat_rooms', (
      select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb)
      from public.chat_rooms r where r.course_id = any(p_course_ids)
    ),
    'chat_messages', (
      select coalesce(jsonb_agg(to_jsonb(m)), '[]'::jsonb)
      from public.chat_messages m
      where m.room_id in (select r.id from public.chat_rooms r where r.course_id = any(p_course_ids))
    ),
    'ai_generation_usage', (
      select coalesce(jsonb_agg(to_jsonb(u)), '[]'::jsonb)
      from public.ai_generation_usage u
      where u.exam_id in (select e.id from public.exams e where e.course_id = any(p_course_ids))
    )
  );
$$;

-- Tables that belong to a lecture subtree.
create or replace function public.archive_lecture_tables(p_lecture_ids bigint[])
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'lectures', (
      select coalesce(jsonb_agg(to_jsonb(l)), '[]'::jsonb)
      from public.lectures l where l.id = any(p_lecture_ids)
    ),
    'attendance', (
      select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
      from public.attendance a where a.lecture_id = any(p_lecture_ids)
    ),
    'exams', (
      select coalesce(jsonb_agg(to_jsonb(e)), '[]'::jsonb)
      from public.exams e where e.lecture_id = any(p_lecture_ids)
    ),
    'exam_questions', (
      select coalesce(jsonb_agg(to_jsonb(q)), '[]'::jsonb)
      from public.exam_questions q
      where q.exam_id in (select e.id from public.exams e where e.lecture_id = any(p_lecture_ids))
    ),
    'exam_attempts', (
      select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
      from public.exam_attempts a
      where a.exam_id in (select e.id from public.exams e where e.lecture_id = any(p_lecture_ids))
    ),
    'exam_answers', (
      select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
      from public.exam_answers a
      where a.attempt_id in (
        select aa.id from public.exam_attempts aa
        where aa.exam_id in (select e.id from public.exams e where e.lecture_id = any(p_lecture_ids))
      )
    ),
    'questions', (
      select coalesce(jsonb_agg(to_jsonb(q)), '[]'::jsonb)
      from public.questions q where q.lecture_id = any(p_lecture_ids)
    ),
    'question_answers', (
      select coalesce(jsonb_agg(to_jsonb(qa)), '[]'::jsonb)
      from public.question_answers qa
      where qa.question_id in (select q.id from public.questions q where q.lecture_id = any(p_lecture_ids))
    ),
    'files', (
      select coalesce(jsonb_agg(to_jsonb(f)), '[]'::jsonb)
      from public.files f where f.lecture_id = any(p_lecture_ids)
    ),
    'lecture_presence', (
      select coalesce(jsonb_agg(to_jsonb(lp)), '[]'::jsonb)
      from public.lecture_presence lp where lp.lecture_id = any(p_lecture_ids)
    ),
    'points_ledger', (
      select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb)
      from public.points_ledger p
      where (p.source_type = 'attendance' and p.source_id = any(p_lecture_ids))
         or (
           p.source_type = 'interaction'
           and p.source_id in (select q.id from public.questions q where q.lecture_id = any(p_lecture_ids))
         )
         or (
           p.source_type in ('exam', 'assignment')
           and p.source_id in (select e.id from public.exams e where e.lecture_id = any(p_lecture_ids))
         )
    ),
    'ai_generation_usage', (
      select coalesce(jsonb_agg(to_jsonb(u)), '[]'::jsonb)
      from public.ai_generation_usage u
      where u.exam_id in (select e.id from public.exams e where e.lecture_id = any(p_lecture_ids))
    )
  );
$$;

-- Tables that belong to an exam/assignment subtree.
create or replace function public.archive_exam_tables(p_exam_ids bigint[])
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'exams', (
      select coalesce(jsonb_agg(to_jsonb(e)), '[]'::jsonb)
      from public.exams e where e.id = any(p_exam_ids)
    ),
    'exam_questions', (
      select coalesce(jsonb_agg(to_jsonb(q)), '[]'::jsonb)
      from public.exam_questions q where q.exam_id = any(p_exam_ids)
    ),
    'exam_attempts', (
      select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
      from public.exam_attempts a where a.exam_id = any(p_exam_ids)
    ),
    'exam_answers', (
      select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
      from public.exam_answers a
      where a.attempt_id in (select aa.id from public.exam_attempts aa where aa.exam_id = any(p_exam_ids))
    ),
    'points_ledger', (
      select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb)
      from public.points_ledger p
      where p.source_type in ('exam', 'assignment') and p.source_id = any(p_exam_ids)
    ),
    'ai_generation_usage', (
      select coalesce(jsonb_agg(to_jsonb(u)), '[]'::jsonb)
      from public.ai_generation_usage u where u.exam_id = any(p_exam_ids)
    )
  );
$$;

-- Archive builders.
create or replace function public.management_archive_course(p_course_id bigint)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_title text;
  v_ids bigint[];
  v_tables jsonb;
  v_id bigint;
begin
  if public.current_user_id() is null then
    raise exception 'not_authenticated';
  end if;

  select title into v_title from public.courses where id = p_course_id;
  if not found then
    raise exception 'course_not_found';
  end if;

  with recursive tree as (
    select id from public.courses where id = p_course_id
    union all
    select c.id from public.courses c join tree t on c.parent_course_id = t.id
  )
  select array_agg(id) into v_ids from tree;

  v_tables := public.archive_course_tables(v_ids);

  insert into public.archived_records (
    table_name, record_id, label, data, archived_by, is_restorable
  )
  values (
    'course', p_course_id, 'مقرر: ' || v_title,
    jsonb_build_object('version', 1, 'entity', 'course', 'tables', v_tables),
    public.current_user_id(), true
  )
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.management_archive_lecture(p_lecture_id bigint)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_title text;
  v_tables jsonb;
  v_id bigint;
begin
  if public.current_user_id() is null then
    raise exception 'not_authenticated';
  end if;

  select title into v_title from public.lectures where id = p_lecture_id;
  if not found then
    raise exception 'lecture_not_found';
  end if;

  v_tables := public.archive_lecture_tables(array[p_lecture_id]);

  insert into public.archived_records (
    table_name, record_id, label, data, archived_by, is_restorable
  )
  values (
    'lecture', p_lecture_id, 'محاضرة: ' || v_title,
    jsonb_build_object('version', 1, 'entity', 'lecture', 'tables', v_tables),
    public.current_user_id(), true
  )
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.management_archive_exam(p_exam_id bigint)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_title text;
  v_audience text;
  v_tables jsonb;
  v_id bigint;
begin
  if public.current_user_id() is null then
    raise exception 'not_authenticated';
  end if;

  select title, audience into v_title, v_audience
  from public.exams where id = p_exam_id;
  if not found then
    raise exception 'not_found';
  end if;

  v_tables := public.archive_exam_tables(array[p_exam_id]);

  insert into public.archived_records (
    table_name, record_id, label, data, archived_by, is_restorable
  )
  values (
    'exam', p_exam_id,
    case when v_audience = 'bachelor' then 'اختبار: ' else 'واجب: ' end || v_title,
    jsonb_build_object('version', 1, 'entity', 'exam', 'tables', v_tables),
    public.current_user_id(), true
  )
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.management_archive_user(p_user_id bigint)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user public.users%rowtype;
  v_course_ids bigint[];
  v_pub_ids bigint[];
  v_tables jsonb;
  v_id bigint;
begin
  if public.current_user_id() is null then
    raise exception 'not_authenticated';
  end if;

  select * into v_user from public.users where id = p_user_id;
  if not found then
    raise exception 'user_not_found';
  end if;

  select coalesce(array_agg(id), '{}') into v_course_ids
  from public.courses where teacher_id = p_user_id;
  select coalesce(array_agg(id), '{}') into v_pub_ids
  from public.publications where author_id = p_user_id;

  v_tables := public.archive_course_tables(v_course_ids);

  v_tables := public.archive_append(
    v_tables, 'users',
    jsonb_build_array(jsonb_set(to_jsonb(v_user), '{auth_id}', 'null'::jsonb))
  );
  v_tables := public.archive_append(v_tables, 'enrollments', (
    select coalesce(jsonb_agg(to_jsonb(e)), '[]'::jsonb)
    from public.enrollments e where e.student_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'attendance', (
    select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
    from public.attendance a where a.student_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'submissions', (
    select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb)
    from public.submissions s where s.student_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'exam_attempts', (
    select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
    from public.exam_attempts a where a.student_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'exam_answers', (
    select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
    from public.exam_answers a
    where a.attempt_id in (select aa.id from public.exam_attempts aa where aa.student_id = p_user_id)
  ));
  v_tables := public.archive_append(v_tables, 'points_ledger', (
    select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb)
    from public.points_ledger p where p.user_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'notifications', (
    select coalesce(jsonb_agg(to_jsonb(n)), '[]'::jsonb)
    from public.notifications n where n.user_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'notification_reads', (
    select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb)
    from public.notification_reads r where r.user_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'question_answers', (
    select coalesce(jsonb_agg(to_jsonb(qa)), '[]'::jsonb)
    from public.question_answers qa where qa.student_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'lecture_presence', (
    select coalesce(jsonb_agg(to_jsonb(lp)), '[]'::jsonb)
    from public.lecture_presence lp where lp.student_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'library_favorites', (
    select coalesce(jsonb_agg(to_jsonb(f)), '[]'::jsonb)
    from public.library_favorites f where f.user_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'course_semester_results', (
    select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb)
    from public.course_semester_results r where r.student_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'graduation_approvals', (
    select coalesce(jsonb_agg(to_jsonb(g)), '[]'::jsonb)
    from public.graduation_approvals g where g.student_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'ai_conversations', (
    select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb)
    from public.ai_conversations c where c.user_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'ai_messages', (
    select coalesce(jsonb_agg(to_jsonb(m)), '[]'::jsonb)
    from public.ai_messages m where m.user_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'user_notification_prefs', (
    select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb)
    from public.user_notification_prefs p where p.user_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'sessions', (
    select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb)
    from public.sessions s where s.user_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'publications', (
    select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb)
    from public.publications p where p.author_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'publication_revisions', (
    select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb)
    from public.publication_revisions r where r.publication_id = any(v_pub_ids)
  ));
  v_tables := public.archive_append(v_tables, 'publication_reviews', (
    select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb)
    from public.publication_reviews r
    where r.publication_id = any(v_pub_ids) or r.reviewer_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'publication_review_assignments', (
    select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
    from public.publication_review_assignments a
    where a.publication_id = any(v_pub_ids)
       or a.reviewer1_id = p_user_id
       or a.reviewer2_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'publication_review_decisions', (
    select coalesce(jsonb_agg(to_jsonb(d)), '[]'::jsonb)
    from public.publication_review_decisions d
    where d.publication_id = any(v_pub_ids) or d.reviewer_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'publication_reviewer_conflicts', (
    select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb)
    from public.publication_reviewer_conflicts c
    where c.publication_id = any(v_pub_ids) or c.reviewer_id = p_user_id
  ));
  v_tables := public.archive_append(v_tables, 'publication_reviewer_credentials', (
    select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb)
    from public.publication_reviewer_credentials c where c.user_id = p_user_id
  ));

  insert into public.archived_records (
    table_name, record_id, label, data, archived_by, is_restorable
  )
  values (
    'user', p_user_id, 'مستخدم: ' || v_user.name,
    jsonb_build_object('version', 1, 'entity', 'user', 'tables', v_tables),
    public.current_user_id(), true
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- Restore all tables in dependency order.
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
       and jsonb_array_length(p_tables -> v_table) > 0 then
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

create or replace function public.management_restore_archive(p_archive_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_arch public.archived_records%rowtype;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select * into v_arch
  from public.archived_records
  where id = p_archive_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'archive_not_found');
  end if;
  if not v_arch.is_restorable then
    return jsonb_build_object('ok', false, 'error', 'not_restorable');
  end if;
  if v_arch.restored_at is not null then
    return jsonb_build_object('ok', false, 'error', 'already_restored');
  end if;

  perform public.restore_archive_tables(v_arch.data -> 'tables');

  update public.archived_records
     set restored_at = now(), restored_by = v_uid
   where id = p_archive_id;

  insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
  values (
    v_uid, 'management_restore_archive', 'archived_records', p_archive_id,
    jsonb_build_object('entity', v_arch.table_name, 'record_id', v_arch.record_id)
  );

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'archive_id', p_archive_id,
      'entity', v_arch.table_name,
      'record_id', v_arch.record_id
    )
  );
end;
$$;

revoke all on function public.restore_archive_tables(jsonb) from public, anon, authenticated;
revoke all on function public.management_restore_archive(bigint) from public, anon;
grant execute on function public.management_restore_archive(bigint) to authenticated;

revoke all on function public.management_archive_course(bigint) from public, anon, authenticated;
revoke all on function public.management_archive_lecture(bigint) from public, anon, authenticated;
revoke all on function public.management_archive_exam(bigint) from public, anon, authenticated;
revoke all on function public.management_archive_user(bigint) from public, anon, authenticated;

notify pgrst, 'reload schema';

commit;
