-- Publication 3B: owner editorial decision and publishing.
-- Rollback: supabase/rollback/20261206000200_publication_decision.sql

begin;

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
           'round', q.round,
           'assigned_at', q.assigned_at,
           'decision_deadline_at', q.decision_deadline_at,
           'revision_deadline_at', q.revision_deadline_at,
           'final_status', q.final_status,
           'final_total_score', q.final_total_score,
           'average_recommendation', q.average_recommendation
         ) order by q.id desc), '[]'::jsonb)
    into v_data
    from (
      select p.id, p.title, p.status, p.manuscript_file, p.anonymized_file,
             p.decision_note, p.editor_note, p.published_at,
             u.name as author_name,
             a.round, a.assigned_at, a.decision_deadline_at,
             a.revision_deadline_at, a.final_status,
             a.final_total_score, a.average_recommendation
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
    ) q;

  return jsonb_build_object('ok', true, 'data', v_data);
end;
$$;

create or replace function public.management_decide_publication(
  p_publication_id bigint,
  p_status text,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_old public.publications%rowtype;
  v_status text := lower(btrim(coalesce(p_status, '')));
  v_published_at timestamptz;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select * into v_old from public.publications where id = p_publication_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if v_status not in ('accepted', 'rejected', 'revisions', 'published') then
    return jsonb_build_object('ok', false, 'error', 'invalid_status');
  end if;
  if v_status = 'published'
     and v_old.status not in ('accepted', 'published') then
    return jsonb_build_object('ok', false, 'error', 'must_accept_first');
  end if;

  v_published_at := case
    when v_status = 'published' then coalesce(v_old.published_at, now())
    else v_old.published_at
  end;

  update public.publications
     set status = v_status,
         decision_note = nullif(btrim(coalesce(p_note, '')), ''),
         published_at = v_published_at,
         updated_at = now()
   where id = p_publication_id;

  insert into public.audit_logs (actor_id, action, table_name, record_id, old_data, new_data)
  values (
    v_uid,
    'management_decide_publication',
    'publications',
    p_publication_id,
    jsonb_build_object('status', v_old.status, 'published_at', v_old.published_at),
    jsonb_build_object('status', v_status, 'published_at', v_published_at, 'note', p_note)
  );

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'id', p_publication_id,
      'status', v_status,
      'published_at', v_published_at
    )
  );
end;
$$;

revoke all on function public.management_publication_review_queue() from public, anon;
grant execute on function public.management_publication_review_queue() to authenticated;

revoke all on function public.management_decide_publication(bigint, text, text) from public, anon;
grant execute on function public.management_decide_publication(bigint, text, text) to authenticated;

notify pgrst, 'reload schema';

commit;
