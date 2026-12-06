-- Rollback for publication 3F DOI and bibliographic metadata.
begin;

drop function if exists public.management_set_publication_bibliographic(bigint, text, text, text, text);
drop function if exists public.publication_timeline(bigint);

create or replace function public.publication_catalog(
  p_search text default null,
  p_limit integer default 24,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_search text := nullif(btrim(coalesce(p_search, '')), '');
  v_limit integer := least(greatest(coalesce(p_limit, 24), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_total bigint;
  v_data jsonb;
begin
  select count(*)
    into v_total
    from public.publications p
    join public.users u on u.id = p.author_id
   where p.status = 'published'
     and (
       v_search is null
       or p.title ilike '%' || v_search || '%'
       or coalesce(p.abstract_ar, '') ilike '%' || v_search || '%'
       or coalesce(p.abstract_en, '') ilike '%' || v_search || '%'
       or coalesce(p.keywords, '') ilike '%' || v_search || '%'
       or u.name ilike '%' || v_search || '%'
     );

  select coalesce(
           jsonb_agg(
             jsonb_build_object(
               'id', q.id,
               'title', q.title,
               'abstract_ar', q.abstract_ar,
               'abstract_en', q.abstract_en,
               'keywords', q.keywords,
               'published_at', q.published_at,
               'author_name', q.author_name,
               'author_position', q.author_position
             )
             order by q.published_at desc nulls last, q.id desc
           ),
           '[]'::jsonb
         )
    into v_data
    from (
      select p.id, p.title, p.abstract_ar, p.abstract_en, p.keywords,
             p.published_at, u.name as author_name, u.position as author_position
        from public.publications p
        join public.users u on u.id = p.author_id
       where p.status = 'published'
         and (
           v_search is null
           or p.title ilike '%' || v_search || '%'
           or coalesce(p.abstract_ar, '') ilike '%' || v_search || '%'
           or coalesce(p.abstract_en, '') ilike '%' || v_search || '%'
           or coalesce(p.keywords, '') ilike '%' || v_search || '%'
           or u.name ilike '%' || v_search || '%'
         )
       order by p.published_at desc nulls last, p.id desc
       limit v_limit
      offset v_offset
    ) q;

  return jsonb_build_object(
    'ok', true,
    'data', v_data,
    'total', v_total,
    'limit', v_limit,
    'offset', v_offset
  );
end;
$$;

create or replace function public.publication_my_submissions()
returns jsonb
language plpgsql
stable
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
    'id', p.id,
    'title', p.title,
    'abstract_ar', p.abstract_ar,
    'abstract_en', p.abstract_en,
    'keywords', p.keywords,
    'status', p.status,
    'manuscript_file', p.manuscript_file,
    'editor_note', p.editor_note,
    'decision_note', p.decision_note,
    'created_at', p.created_at,
    'updated_at', p.updated_at,
    'published_at', p.published_at,
    'revision_count', rev.revision_count,
    'last_revision_at', rev.last_revision_at,
    'last_revision_note', rev.last_revision_note
  ) order by p.created_at desc, p.id desc), '[]'::jsonb)
  into v_data
  from public.publications p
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
  where p.author_id = v_uid;

  return jsonb_build_object('ok', true, 'data', v_data);
end;
$$;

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
           'average_recommendation', q.average_recommendation,
           'revision_count', q.revision_count,
           'last_revision_at', q.last_revision_at,
           'last_revision_note', q.last_revision_note
         ) order by q.id desc), '[]'::jsonb)
    into v_data
    from (
      select p.id, p.title, p.status, p.manuscript_file, p.anonymized_file,
             p.decision_note, p.editor_note, p.published_at,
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

alter table public.publications
  drop column if exists doi,
  drop column if exists volume,
  drop column if exists issue,
  drop column if exists pages;

revoke all on function public.publication_catalog(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.publication_catalog(text, integer, integer)
  to anon, authenticated;

revoke all on function public.publication_my_submissions() from public, anon;
grant execute on function public.publication_my_submissions() to authenticated;

revoke all on function public.management_publication_review_queue() from public, anon;
grant execute on function public.management_publication_review_queue() to authenticated;

notify pgrst, 'reload schema';

commit;
