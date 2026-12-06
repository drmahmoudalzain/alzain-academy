-- Publication 3H: owner publication statistics and reviewer performance.
-- Rollback: supabase/rollback/20261206000800_publication_statistics.sql

begin;

create or replace function public.management_publication_statistics()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_data jsonb;
  v_reviewers jsonb;
  v_monthly jsonb;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select jsonb_build_object(
    'total', count(*),
    'submitted', count(*) filter (where status = 'submitted'),
    'under_review', count(*) filter (where status in ('screening', 'under_review')),
    'revisions', count(*) filter (where status = 'revisions'),
    'accepted', count(*) filter (where status = 'accepted'),
    'published', count(*) filter (where status = 'published'),
    'rejected', count(*) filter (where status = 'rejected'),
    'overdue', (
      select count(*)
        from public.publication_review_assignments a
       where a.final_status is null
         and a.decision_deadline_at < now()
    ),
    'due_soon', (
      select count(*)
        from public.publication_review_assignments a
       where a.final_status is null
         and a.decision_deadline_at >= now()
         and a.decision_deadline_at <= now() + interval '7 days'
    ),
    'avg_review_days', coalesce((
      select round(avg(extract(epoch from (a.finalized_at - a.assigned_at)) / 86400)::numeric, 1)
        from public.publication_review_assignments a
       where a.finalized_at is not null
    ), 0),
    'avg_publish_days', coalesce((
      select round(avg(extract(epoch from (p.published_at - p.created_at)) / 86400)::numeric, 1)
        from public.publications p
       where p.published_at is not null
    ), 0),
    'acceptance_rate', (
      select case
        when count(*) = 0 then 0
        else round(100.0 * count(*) filter (
          where status in ('accepted', 'published')
        ) / count(*), 1)
      end
        from public.publications
       where status in ('accepted', 'published', 'rejected')
    )
  )
  into v_data
  from public.publications;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', q.id,
           'name', q.name,
           'assignments', q.assignments,
           'completed', q.completed,
           'avg_score', q.avg_score,
           'on_time', q.on_time,
           'overdue', q.overdue
         ) order by q.name), '[]'::jsonb)
    into v_reviewers
    from (
      select
        u.id,
        u.name,
        count(a.id) as assignments,
        count(d.id) as completed,
        coalesce(round(avg(d.total_score), 1), 0) as avg_score,
        count(d.id) filter (
          where d.decided_at <= a.decision_deadline_at
        ) as on_time,
        count(a.id) filter (
          where d.id is null
            and a.final_status is null
            and a.decision_deadline_at < now()
        ) as overdue
      from public.users u
      join public.publication_reviewer_credentials c on c.user_id = u.id
      left join public.publication_review_assignments a
        on u.id in (a.reviewer1_id, a.reviewer2_id)
      left join public.publication_review_decisions d
        on d.assignment_id = a.id and d.reviewer_id = u.id
      group by u.id, u.name
    ) q;

  select coalesce(jsonb_agg(jsonb_build_object(
           'month', m.month,
           'submitted', m.submitted,
           'published', m.published
         ) order by m.month), '[]'::jsonb)
    into v_monthly
    from (
      select
        to_char(date_trunc('month', gs), 'YYYY-MM') as month,
        (
          select count(*) from public.publications p
           where date_trunc('month', p.created_at) = gs
        ) as submitted,
        (
          select count(*) from public.publications p
           where p.published_at is not null
             and date_trunc('month', p.published_at) = gs
        ) as published
      from generate_series(
        date_trunc('month', now()) - interval '5 months',
        date_trunc('month', now()),
        interval '1 month'
      ) as gs
    ) m;

  return jsonb_build_object('ok', true, 'data',
    v_data
    || jsonb_build_object('reviewers', coalesce(v_reviewers, '[]'::jsonb))
    || jsonb_build_object('monthly', coalesce(v_monthly, '[]'::jsonb))
  );
end;
$$;

revoke all on function public.management_publication_statistics()
  from public, anon;
grant execute on function public.management_publication_statistics()
  to authenticated;

notify pgrst, 'reload schema';

commit;
