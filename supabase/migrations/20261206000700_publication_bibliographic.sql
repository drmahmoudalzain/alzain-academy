-- Publication 3F: DOI, bibliographic metadata, citation, and status timeline.
-- Rollback: supabase/rollback/20261206000700_publication_bibliographic.sql

begin;

-- 1) Bibliographic columns.
alter table public.publications
  add column if not exists doi text,
  add column if not exists volume text,
  add column if not exists issue text,
  add column if not exists pages text;

alter table public.publications
  drop constraint if exists publications_doi_check;

alter table public.publications
  add constraint publications_doi_check
  check (doi is null or doi ~ '^10\.[0-9]{4,9}/\S+$');

create unique index if not exists idx_publications_doi_unique
  on public.publications (lower(doi))
  where doi is not null;

-- 2) Owner updates DOI and bibliographic data.
create or replace function public.management_set_publication_bibliographic(
  p_publication_id bigint,
  p_doi text default null,
  p_volume text default null,
  p_issue text default null,
  p_pages text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_pub public.publications%rowtype;
  v_doi text := lower(btrim(coalesce(p_doi, '')));
  v_volume text := nullif(btrim(coalesce(p_volume, '')), '');
  v_issue text := nullif(btrim(coalesce(p_issue, '')), '');
  v_pages text := nullif(btrim(coalesce(p_pages, '')), '');
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select * into v_pub from public.publications where id = p_publication_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  if v_pub.status not in ('accepted', 'published') then
    return jsonb_build_object('ok', false, 'error', 'not_accepted');
  end if;

  v_doi := regexp_replace(v_doi, '^https?://(dx\.)?doi\.org/', '');
  v_doi := regexp_replace(v_doi, '^doi:\s*', '');
  v_doi := nullif(v_doi, '');

  if v_doi is not null and v_doi !~ '^10\.[0-9]{4,9}/\S+$' then
    return jsonb_build_object('ok', false, 'error', 'invalid_doi');
  end if;

  begin
    update public.publications
       set doi = v_doi,
           volume = v_volume,
           issue = v_issue,
           pages = v_pages,
           updated_at = now()
     where id = p_publication_id;
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'duplicate_doi');
  end;

  insert into public.audit_logs (actor_id, action, table_name, record_id, old_data, new_data)
  values (
    v_uid,
    'management_set_publication_bibliographic',
    'publications',
    p_publication_id,
    jsonb_build_object(
      'doi', v_pub.doi,
      'volume', v_pub.volume,
      'issue', v_pub.issue,
      'pages', v_pub.pages
    ),
    jsonb_build_object(
      'doi', v_doi,
      'volume', v_volume,
      'issue', v_issue,
      'pages', v_pages
    )
  );

  insert into public.notifications (
    audience, user_id, title, body, link, created_by, type
  )
  values (
    'user',
    v_pub.author_id,
    'تم تحديث بيانات نشر بحثك',
    v_pub.title || coalesce(' — DOI: ' || v_doi, ''),
    '/publications',
    v_uid,
    'publication'
  );

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'id', p_publication_id,
      'doi', v_doi,
      'volume', v_volume,
      'issue', v_issue,
      'pages', v_pages
    )
  );
end;
$$;

-- 3) Public catalog with DOI, bibliographic data, and citation.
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
       or coalesce(p.doi, '') ilike '%' || v_search || '%'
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
               'author_position', q.author_position,
               'doi', q.doi,
               'volume', q.volume,
               'issue', q.issue,
               'pages', q.pages,
               'citation', q.citation
             )
             order by q.published_at desc nulls last, q.id desc
           ),
           '[]'::jsonb
         )
    into v_data
    from (
      select p.id, p.title, p.abstract_ar, p.abstract_en, p.keywords,
             p.published_at, u.name as author_name, u.position as author_position,
             p.doi, p.volume, p.issue, p.pages,
             concat(
               u.name, '، ',
               coalesce(extract(year from p.published_at)::int::text, 'بدون سنة'),
               '، «', p.title, '»، مجلة أكاديمية آل الزين للعلوم القانونية والعدلية',
               case when p.volume is not null then '، المجلد ' || p.volume else '' end,
               case when p.issue is not null then '، العدد ' || p.issue else '' end,
               case when p.pages is not null then '، ص ' || p.pages else '' end,
               case when p.doi is not null
                 then '. https://doi.org/' || p.doi
                 else '.'
               end
             ) as citation
        from public.publications p
        join public.users u on u.id = p.author_id
       where p.status = 'published'
         and (
           v_search is null
           or p.title ilike '%' || v_search || '%'
           or coalesce(p.abstract_ar, '') ilike '%' || v_search || '%'
           or coalesce(p.abstract_en, '') ilike '%' || v_search || '%'
           or coalesce(p.keywords, '') ilike '%' || v_search || '%'
           or coalesce(p.doi, '') ilike '%' || v_search || '%'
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

-- 4) Publication timeline derived from the existing audit trail.
create or replace function public.publication_timeline(p_publication_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_author bigint;
  v_data jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select p.author_id into v_author
    from public.publications p
   where p.id = p_publication_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if not (
    public.is_owner()
    or public.is_assistant()
    or v_uid = v_author
  ) then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', e.id,
           'action', e.action,
           'label', case e.action
             when 'publication_submit' then 'تقديم البحث'
             when 'publication_submit_revision' then 'تقديم نسخة معدلة'
             when 'publication_reviewers_assigned' then 'إسناد محكّمين'
             when 'publication_review_decision_recorded' then 'تسجيل قرار محكّم'
             when 'publication_review_finalized' then 'اكتمال جولة التحكيم'
             when 'management_decide_publication' then 'قرار المحرر'
             when 'management_set_publication_anonymized_file' then 'تحديث ملف التحكيم'
             when 'management_set_publication_bibliographic' then 'تحديث البيانات الببليوغرافية'
             when 'reviewer_declare_publication_conflict' then 'إعلان تعارض مصالح'
             else e.action
           end,
           'status', coalesce(
             e.new_data ->> 'status',
             e.old_data ->> 'status',
             case e.action
               when 'publication_submit' then 'submitted'
               when 'publication_submit_revision' then 'submitted'
               else null
             end
           ),
           'note', e.new_data ->> 'note',
           'actor_name', u.name,
           'created_at', e.created_at
         ) order by e.created_at asc, e.id asc), '[]'::jsonb)
    into v_data
    from public.audit_logs e
    left join public.users u on u.id = e.actor_id
   where e.table_name = 'publications'
     and e.record_id = p_publication_id;

  return jsonb_build_object('ok', true, 'data', v_data);
end;
$$;

-- 5) Author list with bibliographic data.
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
    'doi', p.doi,
    'volume', p.volume,
    'issue', p.issue,
    'pages', p.pages,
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

-- 6) Owner queue with bibliographic data.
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

revoke all on function public.management_set_publication_bibliographic(bigint, text, text, text, text)
  from public, anon;
grant execute on function public.management_set_publication_bibliographic(bigint, text, text, text, text)
  to authenticated;

revoke all on function public.publication_timeline(bigint)
  from public, anon;
grant execute on function public.publication_timeline(bigint)
  to authenticated;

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
