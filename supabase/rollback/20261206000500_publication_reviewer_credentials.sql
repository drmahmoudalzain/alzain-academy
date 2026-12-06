-- Rollback for publication 3E-1 reviewer credentials.
begin;

drop function if exists public.management_save_publication_reviewer_credentials(bigint, text, text);
drop function if exists public.management_clear_publication_reviewer_credentials(bigint);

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
           'specialization', c.specialization
         ) order by u.id), '[]'::jsonb)
    into v_data
    from public.users u
    left join public.publication_reviewer_credentials c on c.user_id = u.id
   where u.role = 'teacher' and u.is_active = true;

  return jsonb_build_object('ok', true, 'data', v_data);
end;
$$;

revoke all on function public.management_publication_reviewer_candidates()
  from public, anon;
grant execute on function public.management_publication_reviewer_candidates()
  to authenticated;

notify pgrst, 'reload schema';

commit;
