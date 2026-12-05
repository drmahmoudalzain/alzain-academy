-- Enforce course delete blockers in management_delete_course.
-- Rollback: supabase/rollback/20261205001900_owner_delete_course_blockers.sql

begin;

create or replace function public.management_delete_course(p_course_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_old public.courses%rowtype;
  v_result jsonb;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not allowed');
  end if;
  select * into v_old from public.courses where id = p_course_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'المقرر غير موجود');
  end if;

  v_result := public.management_preflight_delete_course(p_course_id);
  if coalesce(v_result ->> 'ok', 'false') <> 'true' then
    return v_result;
  end if;
  if jsonb_array_length(coalesce(v_result->'data'->'blockers', '[]'::jsonb)) > 0 then
    return jsonb_build_object(
      'ok', false,
      'error', 'لا يمكن حذف مقرر مرتبط ببيانات',
      'data', v_result->'data'
    );
  end if;

  insert into public.audit_logs (actor_id, action, table_name, record_id, old_data)
  values (
    v_uid, 'management_delete_course', 'courses', p_course_id, to_jsonb(v_old)
  );

  delete from public.courses where id = p_course_id;

  return jsonb_build_object('ok', true, 'data', jsonb_build_object('id', p_course_id));
end;
$$;

revoke all on function public.management_delete_course(bigint) from public, anon;
grant execute on function public.management_delete_course(bigint) to authenticated;

notify pgrst, 'reload schema';

commit;
