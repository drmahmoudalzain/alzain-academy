-- ASM publication 3A: author submission, manuscript storage, and author RLS.
-- Rollback: supabase/rollback/20261206000100_publication_submission.sql

begin;

-- 1) Authors can read their own publications; owner/assistant keep full access.
drop policy if exists publications_select on public.publications;

create policy publications_select on public.publications
for select
to authenticated
using (
  public.is_owner()
  or public.is_assistant()
  or author_id = public.current_user_id()
);

grant select on public.publications to authenticated;

-- 2) Submission and author list RPCs.
create or replace function public.publication_submit(
  p_title text,
  p_abstract_ar text default null,
  p_abstract_en text default null,
  p_keywords text default null,
  p_manuscript_file text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_role text;
  v_id bigint;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select u.role into v_role from public.users u where u.id = v_uid;
  if v_role <> 'teacher' then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;

  if nullif(btrim(coalesce(p_title, '')), '') is null then
    return jsonb_build_object('ok', false, 'error', 'title_required');
  end if;
  if nullif(btrim(coalesce(p_manuscript_file, '')), '') is null
     or p_manuscript_file not like 'submissions/%' then
    return jsonb_build_object('ok', false, 'error', 'manuscript_required');
  end if;

  insert into public.publications (
    author_id, title, abstract_ar, abstract_en, keywords, manuscript_file, status
  )
  values (
    v_uid,
    btrim(p_title),
    nullif(btrim(coalesce(p_abstract_ar, '')), ''),
    nullif(btrim(coalesce(p_abstract_en, '')), ''),
    nullif(btrim(coalesce(p_keywords, '')), ''),
    btrim(p_manuscript_file),
    'submitted'
  )
  returning id into v_id;

  insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
  values (
    v_uid, 'publication_submit', 'publications', v_id,
    jsonb_build_object('title', btrim(p_title), 'file', btrim(p_manuscript_file))
  );

  return jsonb_build_object('ok', true, 'data', jsonb_build_object('id', v_id));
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
    'published_at', p.published_at
  ) order by p.created_at desc, p.id desc), '[]'::jsonb)
  into v_data
  from public.publications p
  where p.author_id = v_uid;

  return jsonb_build_object('ok', true, 'data', v_data);
end;
$$;

revoke all on function public.publication_submit(text, text, text, text, text) from public, anon;
grant execute on function public.publication_submit(text, text, text, text, text) to authenticated;

revoke all on function public.publication_my_submissions() from public, anon;
grant execute on function public.publication_my_submissions() to authenticated;

-- 3) Dedicated private bucket for manuscripts and anonymized review copies.
insert into storage.buckets (id, name, public)
values ('publications', 'publications', false)
on conflict (id) do nothing;

drop policy if exists publication_files_insert on storage.objects;
create policy publication_files_insert on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'publications'
  and (
    public.is_owner()
    or public.is_assistant()
    or public.is_teacher()
  )
);

drop policy if exists publication_files_read on storage.objects;
create policy publication_files_read on storage.objects
for select
to authenticated
using (
  bucket_id = 'publications'
  and (
    public.is_owner()
    or public.is_assistant()
    or exists (
      select 1
      from public.publications p
      where p.manuscript_file = storage.objects.name
        and p.author_id = public.current_user_id()
    )
    or exists (
      select 1
      from public.publication_review_assignments a
      join public.publications p on p.id = a.publication_id
      where p.anonymized_file = storage.objects.name
        and public.current_user_id() in (a.reviewer1_id, a.reviewer2_id)
    )
  )
);

drop policy if exists publication_files_delete on storage.objects;
create policy publication_files_delete on storage.objects
for delete
to authenticated
using (
  bucket_id = 'publications'
  and (public.is_owner() or public.is_assistant())
);

drop policy if exists publication_files_update on storage.objects;
create policy publication_files_update on storage.objects
for update
to authenticated
using (
  bucket_id = 'publications'
  and (public.is_owner() or public.is_assistant())
)
with check (
  bucket_id = 'publications'
  and (public.is_owner() or public.is_assistant())
);

notify pgrst, 'reload schema';

commit;
