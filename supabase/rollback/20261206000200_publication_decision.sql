-- Rollback for publication 3B decision/publishing.
begin;

drop function if exists public.management_decide_publication(bigint, text, text);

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
           'anonymized_file', q.anonymized_file,
           'round', q.round,
           'assigned_at', q.assigned_at,
           'decision_deadline_at', q.decision_deadline_at,
           'revision_deadline_at', q.revision_deadline_at,
           'final_status', q.final_status
         ) order by q.id desc), '[]'::jsonb)
    into v_data
    from (
      select p.id, p.title, p.status, p.anonymized_file,
             a.round, a.assigned_at, a.decision_deadline_at,
             a.revision_deadline_at, a.final_status
        from public.publications p
        left join lateral (
          select x.round, x.assigned_at, x.decision_deadline_at,
                 x.revision_deadline_at, x.final_status
            from public.publication_review_assignments x
           where x.publication_id = p.id
           order by x.round desc
           limit 1
        ) a on true
    ) q;

  return jsonb_build_object('ok', true, 'data', v_data);
end;
$$;

revoke all on function public.management_publication_review_queue() from public, anon;
grant execute on function public.management_publication_review_queue() to authenticated;

notify pgrst, 'reload schema';

commit;
