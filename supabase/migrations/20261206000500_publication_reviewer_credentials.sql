-- Publication 3E-1: owner management of reviewer credentials.
-- Rollback: supabase/rollback/20261206000500_publication_reviewer_credentials.sql

begin;

create or replace function public.management_save_publication_reviewer_credentials(
  p_user_id bigint,
  p_academic_rank text,
  p_specialization text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_rank text := nullif(btrim(coalesce(p_academic_rank, '')), '');
  v_specialization text := nullif(btrim(coalesce(p_specialization, '')), '');
  v_name text;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;
  if p_user_id is null then
    return jsonb_build_object('ok', false, 'error', 'user_required');
  end if;
  if v_rank is null or v_specialization is null then
    return jsonb_build_object('ok', false, 'error', 'invalid_input');
  end if;

  select u.name into v_name
    from public.users u
   where u.id = p_user_id
     and u.role = 'teacher'
     and u.is_active = true;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'user_not_found');
  end if;

  insert into public.publication_reviewer_credentials (
    user_id, academic_rank, specialization, verified_by, verified_at
  )
  values (p_user_id, v_rank, v_specialization, v_uid, now())
  on conflict (user_id) do update
    set academic_rank = excluded.academic_rank,
        specialization = excluded.specialization,
        verified_by = excluded.verified_by,
        verified_at = now();

  insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
  values (
    v_uid,
    'management_save_reviewer_credentials',
    'publication_reviewer_credentials',
    p_user_id,
    jsonb_build_object(
      'user_id', p_user_id,
      'name', v_name,
      'academic_rank', v_rank,
      'specialization', v_specialization
    )
  );

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'user_id', p_user_id,
      'academic_rank', v_rank,
      'specialization', v_specialization
    )
  );
end;
$$;

create or replace function public.management_clear_publication_reviewer_credentials(
  p_user_id bigint
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_row public.publication_reviewer_credentials%rowtype;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;
  if p_user_id is null then
    return jsonb_build_object('ok', false, 'error', 'user_required');
  end if;

  delete from public.publication_reviewer_credentials
   where user_id = p_user_id
   returning * into v_row;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'credentials_not_found');
  end if;

  insert into public.audit_logs (actor_id, action, table_name, record_id, old_data)
  values (
    v_uid,
    'management_clear_reviewer_credentials',
    'publication_reviewer_credentials',
    p_user_id,
    jsonb_build_object(
      'academic_rank', v_row.academic_rank,
      'specialization', v_row.specialization,
      'verified_by', v_row.verified_by
    )
  );

  return jsonb_build_object('ok', true, 'data', jsonb_build_object('user_id', p_user_id));
end;
$$;

create or replace function public.management_publication_reviewer_candidates()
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
           'id', u.id,
           'name', u.name,
           'position', u.position,
           'academic_rank', c.academic_rank,
           'specialization', c.specialization,
           'verified_at', c.verified_at,
           'has_credentials', c.user_id is not null
         ) order by u.id), '[]'::jsonb)
    into v_data
    from public.users u
    left join public.publication_reviewer_credentials c on c.user_id = u.id
   where u.role = 'teacher' and u.is_active = true;

  return jsonb_build_object('ok', true, 'data', v_data);
end;
$$;

revoke all on function public.management_save_publication_reviewer_credentials(bigint, text, text)
  from public, anon;
grant execute on function public.management_save_publication_reviewer_credentials(bigint, text, text)
  to authenticated;

revoke all on function public.management_clear_publication_reviewer_credentials(bigint)
  from public, anon;
grant execute on function public.management_clear_publication_reviewer_credentials(bigint)
  to authenticated;

revoke all on function public.management_publication_reviewer_candidates()
  from public, anon;
grant execute on function public.management_publication_reviewer_candidates()
  to authenticated;

notify pgrst, 'reload schema';

commit;
