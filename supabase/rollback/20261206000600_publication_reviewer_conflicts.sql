-- Rollback for publication 3E-2 reviewer conflicts of interest.
begin;

drop function if exists public.reviewer_record_publication_decision(bigint, jsonb, text, text);
alter function public.reviewer_record_publication_decision_impl(bigint, jsonb, text, text)
  rename to reviewer_record_publication_decision;

drop function if exists public.management_assign_publication_reviewers(bigint, bigint, bigint);
alter function public.management_assign_publication_reviewers_impl(bigint, bigint, bigint)
  rename to management_assign_publication_reviewers;

create or replace function public.reviewer_publication_assignments()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_data jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'publication_id', a.publication_id,
           'round', a.round,
           'decision_deadline_at', a.decision_deadline_at,
           'decided', exists (
             select 1 from public.publication_review_decisions d
              where d.assignment_id = a.id and d.reviewer_id = v_uid
           )
         ) order by a.decision_deadline_at), '[]'::jsonb)
    into v_data
    from public.publication_review_assignments a
   where a.round = (
            select max(x.round)
              from public.publication_review_assignments x
             where x.publication_id = a.publication_id
          )
     and (a.reviewer1_id = v_uid or a.reviewer2_id = v_uid);

  return jsonb_build_object('ok', true, 'data', v_data);
end;
$$;

create or replace function public.reviewer_publication_blob(p_publication_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_packet jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select a.anonymized_packet
    into v_packet
    from public.publication_review_assignments a
   where a.publication_id = p_publication_id
     and a.round = (
       select max(x.round)
         from public.publication_review_assignments x
        where x.publication_id = p_publication_id
     )
     and (v_uid = a.reviewer1_id or v_uid = a.reviewer2_id)
   limit 1;

  if v_packet is null then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  return jsonb_build_object('ok', true, 'data', jsonb_build_object(
    'title', v_packet -> 'title',
    'abstract_ar', v_packet -> 'abstract_ar',
    'abstract_en', v_packet -> 'abstract_en',
    'file', v_packet -> 'file',
    'axes', v_packet -> 'axes'
  ));
end;
$$;

drop function if exists public.reviewer_declare_publication_conflict(bigint, text);
drop function if exists public.management_publication_reviewer_conflicts(bigint);
drop table if exists public.publication_reviewer_conflicts;

revoke all on function public.management_assign_publication_reviewers(bigint, bigint, bigint)
  from public, anon;
grant execute on function public.management_assign_publication_reviewers(bigint, bigint, bigint)
  to authenticated;

revoke all on function public.reviewer_record_publication_decision(bigint, jsonb, text, text)
  from public, anon;
grant execute on function public.reviewer_record_publication_decision(bigint, jsonb, text, text)
  to authenticated;

revoke all on function public.reviewer_publication_assignments()
  from public, anon;
grant execute on function public.reviewer_publication_assignments()
  to authenticated;

revoke all on function public.reviewer_publication_blob(bigint)
  from public, anon;
grant execute on function public.reviewer_publication_blob(bigint)
  to authenticated;

notify pgrst, 'reload schema';

commit;
