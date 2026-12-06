-- Publication 3C: public catalog of published research.
-- Rollback: supabase/rollback/20261206000300_publication_catalog.sql

begin;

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

revoke all on function public.publication_catalog(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.publication_catalog(text, integer, integer)
  to anon, authenticated;

notify pgrst, 'reload schema';

commit;
