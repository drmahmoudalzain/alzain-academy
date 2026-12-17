-- Rollback for Publication 3F.
begin;

drop function if exists public.management_reassign_publication_reviewer(bigint, integer, bigint);
drop function if exists public.management_extend_publication_review_deadline(bigint, integer);
drop function if exists public.management_assign_publication_reviewers_v2(bigint, bigint, bigint, integer);

-- Restore the queue shape without reviewer columns.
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
             rev.revision_count, rev.last_revision_at, rev.last_revision_note
        from public.publications p
        left join public.users u on u.id = p.author_id
        left join lateral (
          select x.round, x.assigned_at, x.decision_deadline_at,
                 x.revision_deadline_at, x.final_status,
                 x.final_total_score, x.average_recommendation
            from public.publication_review_assignments x
           where x.publication_id = p.id
           order by x.round desc
           limit 1
        ) a on true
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

notify pgrst, 'reload schema';
commit;
