-- Publication 3F: configurable review deadlines, deadline extension, and reassignment.
-- Depends on 3E (reviewer credentials + conflicts) from 20261206000500/000600.
-- Rollback: supabase/rollback/20261210000100_publication_review_deadlines.sql

begin;

-- 1) Owner queue exposes the current reviewer pair (keeps bibliographic fields).
create or replace function public.management_publication_review_queue()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_data jsonb;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', q.id,
           'title', q.title,
           'status', q.status,
           'author_name', q.author_name,
           'manuscript_file', q.manuscript_file,
           'anonymized_file', q.anonymized_file,
           'decision_note', q.decision_note,
           'editor_note', q.editor_note,
           'published_at', q.published_at,
           'doi', q.doi,
           'volume', q.volume,
           'issue', q.issue,
           'pages', q.pages,
           'round', q.round,
           'assigned_at', q.assigned_at,
           'decision_deadline_at', q.decision_deadline_at,
           'revision_deadline_at', q.revision_deadline_at,
           'final_status', q.final_status,
           'final_total_score', q.final_total_score,
           'average_recommendation', q.average_recommendation,
           'reviewer1_id', q.reviewer1_id,
           'reviewer1_name', q.reviewer1_name,
           'reviewer2_id', q.reviewer2_id,
           'reviewer2_name', q.reviewer2_name,
           'revision_count', q.revision_count,
           'last_revision_at', q.last_revision_at,
           'last_revision_note', q.last_revision_note
         ) order by q.id desc), '[]'::jsonb)
    into v_data
    from (
      select p.id, p.title, p.status, p.manuscript_file, p.anonymized_file,
             p.decision_note, p.editor_note, p.published_at,
             p.doi, p.volume, p.issue, p.pages,
             u.name as author_name,
             a.round, a.assigned_at, a.decision_deadline_at,
             a.revision_deadline_at, a.final_status,
             a.final_total_score, a.average_recommendation,
             a.reviewer1_id, rv1.name as reviewer1_name,
             a.reviewer2_id, rv2.name as reviewer2_name,
             rev.revision_count, rev.last_revision_at, rev.last_revision_note
        from public.publications p
        left join public.users u on u.id = p.author_id
        left join lateral (
          select x.round, x.assigned_at, x.decision_deadline_at,
                 x.revision_deadline_at, x.final_status,
                 x.final_total_score, x.average_recommendation,
                 x.reviewer1_id, x.reviewer2_id
            from public.publication_review_assignments x
           where x.publication_id = p.id
           order by x.round desc
           limit 1
        ) a on true
        left join public.users rv1 on rv1.id = a.reviewer1_id
        left join public.users rv2 on rv2.id = a.reviewer2_id
        left join lateral (
          select count(*) as revision_count,
                 max(r.created_at) as last_revision_at,
                 (select r2.note
                    from public.publication_revisions r2
                   where r2.publication_id = p.id
                   order by r2.created_at desc, r2.id desc
                   limit 1) as last_revision_note
            from public.publication_revisions r
           where r.publication_id = p.id
        ) rev on true
    ) q;

  return jsonb_build_object('ok', true, 'data', v_data);
end;
$$;

revoke all on function public.management_publication_review_queue() from public, anon;
grant execute on function public.management_publication_review_queue() to authenticated;

-- 2) Assignment with a configurable deadline (default 30 days instead of 6 months).
create or replace function public.management_assign_publication_reviewers_v2(
  p_publication_id bigint,
  p_reviewer1 bigint,
  p_reviewer2 bigint,
  p_deadline_days integer default 30
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_author_id bigint;
  v_title text;
  v_abstract_ar text;
  v_abstract_en text;
  v_anonymized_file text;
  v_author_name text;
  v_author_email text;
  v_author_phone text;
  v_author_university_id text;
  v_author_name_key text;
  v_author_email_key text;
  v_author_phone_key text;
  v_author_university_key text;
  v_title_clean text;
  v_abstract_ar_clean text;
  v_abstract_en_clean text;
  v_rank1 text;
  v_specialization1 text;
  v_rank2 text;
  v_specialization2 text;
  v_round integer;
  v_packet jsonb;
  v_assignment_id bigint;
  v_deadline timestamptz;
  v_days integer := coalesce(p_deadline_days, 30);
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;
  if p_publication_id is null then
    return jsonb_build_object('ok', false, 'error', 'publication_required');
  end if;
  if p_reviewer1 is null or p_reviewer2 is null then
    return jsonb_build_object('ok', false, 'error', 'reviewers_required');
  end if;
  if p_reviewer1 = p_reviewer2 then
    return jsonb_build_object('ok', false, 'error', 'distinct_reviewers_required');
  end if;
  if v_days < 1 or v_days > 180 then
    return jsonb_build_object('ok', false, 'error', 'invalid_deadline');
  end if;

  perform pg_advisory_xact_lock(hashtext(p_publication_id::text));

  select p.author_id, p.title, p.abstract_ar, p.abstract_en, p.anonymized_file
    into v_author_id, v_title, v_abstract_ar, v_abstract_en, v_anonymized_file
    from public.publications p
   where p.id = p_publication_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'publication_not_found');
  end if;
  if p_reviewer1 = v_author_id or p_reviewer2 = v_author_id then
    return jsonb_build_object('ok', false, 'error', 'reviewer_cannot_be_author');
  end if;
  if v_anonymized_file is null or btrim(v_anonymized_file) = '' then
    return jsonb_build_object('ok', false, 'error', 'anonymized_file_required');
  end if;

  if exists (
    select 1 from public.publication_reviewer_conflicts c
     where c.publication_id = p_publication_id
       and c.reviewer_id in (p_reviewer1, p_reviewer2)
  ) then
    return jsonb_build_object('ok', false, 'error', 'reviewer_conflict');
  end if;

  select u.name, u.email, u.phone, u.university_id
    into v_author_name, v_author_email, v_author_phone, v_author_university_id
    from public.users u
   where u.id = v_author_id;

  select c.academic_rank, c.specialization
    into v_rank1, v_specialization1
    from public.publication_reviewer_credentials c
   where c.user_id = p_reviewer1;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'reviewer_credentials_required');
  end if;

  select c.academic_rank, c.specialization
    into v_rank2, v_specialization2
    from public.publication_reviewer_credentials c
   where c.user_id = p_reviewer2;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'reviewer_credentials_required');
  end if;

  if not exists (
    select 1 from public.users u
     where u.id = p_reviewer1 and u.role = 'teacher' and u.is_active = true
  ) or not exists (
    select 1 from public.users u
     where u.id = p_reviewer2 and u.role = 'teacher' and u.is_active = true
  ) then
    return jsonb_build_object('ok', false, 'error', 'reviewer_not_eligible');
  end if;

  v_author_name_key := coalesce(nullif(btrim(coalesce(v_author_name, '')), ''), chr(1));
  v_author_email_key := coalesce(nullif(btrim(coalesce(v_author_email, '')), ''), chr(1));
  v_author_phone_key := coalesce(nullif(btrim(coalesce(v_author_phone, '')), ''), chr(1));
  v_author_university_key := coalesce(nullif(btrim(coalesce(v_author_university_id, '')), ''), chr(1));

  v_title_clean := regexp_replace(
    replace(replace(replace(replace(coalesce(v_title, ''),
      v_author_name_key, ''), v_author_email_key, ''), v_author_phone_key, ''), v_author_university_key, ''),
    '\[[0-9]+\]|\([^)]*(19|20)[0-9]{2}[^)]*\)', '', 'g');
  v_abstract_ar_clean := regexp_replace(
    replace(replace(replace(replace(coalesce(v_abstract_ar, ''),
      v_author_name_key, ''), v_author_email_key, ''), v_author_phone_key, ''), v_author_university_key, ''),
    '\[[0-9]+\]|\([^)]*(19|20)[0-9]{2}[^)]*\)', '', 'g');
  v_abstract_en_clean := regexp_replace(
    replace(replace(replace(replace(coalesce(v_abstract_en, ''),
      v_author_name_key, ''), v_author_email_key, ''), v_author_phone_key, ''), v_author_university_key, ''),
    '\[[0-9]+\]|\([^)]*(19|20)[0-9]{2}[^)]*\)', '', 'g');

  select coalesce(max(a.round), 0) + 1
    into v_round
    from public.publication_review_assignments a
   where a.publication_id = p_publication_id;

  v_deadline := now() + (v_days || ' days')::interval;

  v_packet := jsonb_build_object(
    'title', v_title_clean,
    'abstract_ar', v_abstract_ar_clean,
    'abstract_en', v_abstract_en_clean,
    'file', btrim(v_anonymized_file),
    'axes', jsonb_build_array('originality','methodology','documentation','analysis','writing')
  );

  insert into public.publication_review_assignments (
    publication_id, round, reviewer1_id, reviewer2_id,
    reviewer1_rank, reviewer1_specialization, reviewer2_rank, reviewer2_specialization,
    assigned_by, assigned_at, decision_deadline_at, anonymized_packet
  )
  values (
    p_publication_id, v_round, p_reviewer1, p_reviewer2,
    v_rank1, v_specialization1, v_rank2, v_specialization2,
    v_uid, now(), v_deadline, v_packet
  )
  returning id into v_assignment_id;

  update public.publications
     set status = 'under_review', updated_at = now()
   where id = p_publication_id;

  insert into public.notifications (
    audience, user_id, title, body, link, created_by, type
  )
  values
    ('user', p_reviewer1, 'مهمة تحكيم جديدة',
     coalesce(v_title_clean, 'بحث') || ' — الجولة ' || v_round,
     '/publications', v_uid, 'publication'),
    ('user', p_reviewer2, 'مهمة تحكيم جديدة',
     coalesce(v_title_clean, 'بحث') || ' — الجولة ' || v_round,
     '/publications', v_uid, 'publication');

  insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
  values (
    v_uid, 'publication_reviewers_assigned', 'publications', p_publication_id,
    jsonb_build_object(
      'assignment_id', v_assignment_id, 'round', v_round,
      'reviewer1_rank', v_rank1, 'reviewer2_rank', v_rank2,
      'decision_deadline_days', v_days, 'anonymized', true
    )
  );

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'assignment_id', v_assignment_id,
      'round', v_round,
      'decision_deadline_at', v_deadline
    )
  );
end;
$$;

revoke all on function public.management_assign_publication_reviewers_v2(bigint, bigint, bigint, integer)
  from public, anon;
grant execute on function public.management_assign_publication_reviewers_v2(bigint, bigint, bigint, integer)
  to authenticated;

-- 3) Extend the latest review deadline.
create or replace function public.management_extend_publication_review_deadline(
  p_publication_id bigint,
  p_days integer default 7
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_assignment public.publication_review_assignments%rowtype;
  v_new_deadline timestamptz;
  v_days integer := coalesce(p_days, 7);
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;
  if v_days < 1 or v_days > 90 then
    return jsonb_build_object('ok', false, 'error', 'invalid_days');
  end if;

  select * into v_assignment
    from public.publication_review_assignments a
   where a.publication_id = p_publication_id
   order by a.round desc
   limit 1
   for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'assignment_not_found');
  end if;
  if v_assignment.final_status is not null then
    return jsonb_build_object('ok', false, 'error', 'review_finalized');
  end if;

  v_new_deadline := greatest(
    coalesce(v_assignment.decision_deadline_at, now()),
    now()
  ) + (v_days || ' days')::interval;

  update public.publication_review_assignments
     set decision_deadline_at = v_new_deadline
   where id = v_assignment.id;

  insert into public.notifications (
    audience, user_id, title, body, link, created_by, type
  )
  select
    'user',
    r.reviewer_id,
    'تمديد مهلة التحكيم',
    coalesce(p.title, 'بحث') || ' — حتى ' || to_char(v_new_deadline, 'YYYY-MM-DD'),
    '/publications',
    v_uid,
    'publication'
  from public.publications p
  cross join lateral (
    values (v_assignment.reviewer1_id), (v_assignment.reviewer2_id)
  ) as r(reviewer_id)
  where p.id = p_publication_id
    and not exists (
      select 1 from public.publication_review_decisions d
       where d.assignment_id = v_assignment.id
         and d.reviewer_id = r.reviewer_id
    );

  insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
  values (
    v_uid, 'publication_review_deadline_extended', 'publications', p_publication_id,
    jsonb_build_object(
      'assignment_id', v_assignment.id,
      'round', v_assignment.round,
      'days', v_days,
      'old_deadline', v_assignment.decision_deadline_at,
      'new_deadline', v_new_deadline
    )
  );

  return jsonb_build_object('ok', true, 'data', jsonb_build_object(
    'decision_deadline_at', v_new_deadline
  ));
end;
$$;

revoke all on function public.management_extend_publication_review_deadline(bigint, integer)
  from public, anon;
grant execute on function public.management_extend_publication_review_deadline(bigint, integer)
  to authenticated;

-- 4) Replace one reviewer in the current round before a decision is recorded.
create or replace function public.management_reassign_publication_reviewer(
  p_publication_id bigint,
  p_slot integer,
  p_reviewer bigint
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_assignment public.publication_review_assignments%rowtype;
  v_author_id bigint;
  v_title text;
  v_other bigint;
  v_old bigint;
  v_rank text;
  v_specialization text;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;
  if p_slot not in (1, 2) then
    return jsonb_build_object('ok', false, 'error', 'invalid_slot');
  end if;
  if p_reviewer is null then
    return jsonb_build_object('ok', false, 'error', 'reviewers_required');
  end if;

  select * into v_assignment
    from public.publication_review_assignments a
   where a.publication_id = p_publication_id
   order by a.round desc
   limit 1
   for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'assignment_not_found');
  end if;
  if v_assignment.final_status is not null then
    return jsonb_build_object('ok', false, 'error', 'review_finalized');
  end if;

  v_other := case when p_slot = 1 then v_assignment.reviewer2_id else v_assignment.reviewer1_id end;
  v_old := case when p_slot = 1 then v_assignment.reviewer1_id else v_assignment.reviewer2_id end;

  if p_reviewer = v_other then
    return jsonb_build_object('ok', false, 'error', 'distinct_reviewers_required');
  end if;
  if p_reviewer = v_old then
    return jsonb_build_object('ok', false, 'error', 'same_reviewer');
  end if;
  if exists (
    select 1 from public.publication_review_decisions d
     where d.assignment_id = v_assignment.id
       and d.reviewer_id = v_old
  ) then
    return jsonb_build_object('ok', false, 'error', 'reviewer_already_decided');
  end if;

  select p.author_id, p.title into v_author_id, v_title
    from public.publications p
   where p.id = p_publication_id;

  if p_reviewer = v_author_id then
    return jsonb_build_object('ok', false, 'error', 'reviewer_cannot_be_author');
  end if;
  if exists (
    select 1 from public.publication_reviewer_conflicts c
     where c.publication_id = p_publication_id
       and c.reviewer_id = p_reviewer
  ) then
    return jsonb_build_object('ok', false, 'error', 'reviewer_conflict');
  end if;

  select c.academic_rank, c.specialization
    into v_rank, v_specialization
    from public.publication_reviewer_credentials c
   where c.user_id = p_reviewer;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'reviewer_credentials_required');
  end if;

  if not exists (
    select 1 from public.users u
     where u.id = p_reviewer and u.role = 'teacher' and u.is_active = true
  ) then
    return jsonb_build_object('ok', false, 'error', 'reviewer_not_eligible');
  end if;

  if p_slot = 1 then
    update public.publication_review_assignments
       set reviewer1_id = p_reviewer,
           reviewer1_rank = v_rank,
           reviewer1_specialization = v_specialization
     where id = v_assignment.id;
  else
    update public.publication_review_assignments
       set reviewer2_id = p_reviewer,
           reviewer2_rank = v_rank,
           reviewer2_specialization = v_specialization
     where id = v_assignment.id;
  end if;

  insert into public.notifications (
    audience, user_id, title, body, link, created_by, type
  )
  values (
    'user', p_reviewer, 'مهمة تحكيم جديدة',
    coalesce(v_title, 'بحث') || ' — الجولة ' || v_assignment.round,
    '/publications', v_uid, 'publication'
  );

  insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
  values (
    v_uid, 'publication_reviewer_reassigned', 'publications', p_publication_id,
    jsonb_build_object(
      'assignment_id', v_assignment.id,
      'round', v_assignment.round,
      'slot', p_slot,
      'old_reviewer', v_old,
      'new_reviewer', p_reviewer
    )
  );

  return jsonb_build_object('ok', true, 'data', jsonb_build_object(
    'slot', p_slot,
    'reviewer_id', p_reviewer
  ));
end;
$$;

revoke all on function public.management_reassign_publication_reviewer(bigint, integer, bigint)
  from public, anon;
grant execute on function public.management_reassign_publication_reviewer(bigint, integer, bigint)
  to authenticated;

notify pgrst, 'reload schema';

commit;
