-- Guard lecture deletion when attendance or exams are attached.
-- Rollback: supabase/rollback/20261205001700_owner_delete_lecture_guard.sql

begin;

create or replace function public.management_preflight_delete_lecture(p_lecture_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_attendance integer := 0;
  v_exams integer := 0;
  v_blockers text[] := '{}'::text[];
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not allowed');
  end if;
  if not exists (select 1 from public.lectures where id = p_lecture_id) then
    return jsonb_build_object('ok', false, 'error', 'المحاضرة غير موجودة');
  end if;

  select count(*) into v_attendance
  from public.attendance where lecture_id = p_lecture_id;
  select count(*) into v_exams
  from public.exams where lecture_id = p_lecture_id;

  if v_attendance > 0 then
    v_blockers := array_append(v_blockers, 'توجد سجلات حضور مرتبطة بالمحاضرة');
  end if;
  if v_exams > 0 then
    v_blockers := array_append(v_blockers, 'توجد اختبارات مرتبطة بالمحاضرة');
  end if;

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object(
      'blockers', to_jsonb(v_blockers),
      'counts', jsonb_build_object(
        'attendance', v_attendance,
        'exams', v_exams
      )
    )
  );
end;
$$;

create or replace function public.management_delete_lecture(p_lecture_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_old public.lectures%rowtype;
  v_preflight jsonb;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not allowed');
  end if;
  select * into v_old from public.lectures where id = p_lecture_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'المحاضرة غير موجودة');
  end if;

  v_preflight := public.management_preflight_delete_lecture(p_lecture_id);
  if (v_preflight->>'ok')::boolean is not true then
    return v_preflight;
  end if;
  if jsonb_array_length(coalesce(v_preflight->'data'->'blockers', '[]'::jsonb)) > 0 then
    return jsonb_build_object(
      'ok', false,
      'error', 'لا يمكن حذف محاضرة مرتبطة بحضور أو اختبارات',
      'data', v_preflight->'data'
    );
  end if;

  insert into public.audit_logs (actor_id, action, table_name, record_id, old_data, new_data)
  values (v_uid, 'management_delete_lecture', 'lectures', p_lecture_id, to_jsonb(v_old), '{}'::jsonb);

  delete from public.lectures where id = p_lecture_id;

  return jsonb_build_object('ok', true, 'data', jsonb_build_object('id', p_lecture_id));
end;
$$;

revoke all on function public.management_preflight_delete_lecture(bigint) from public, anon;
grant execute on function public.management_preflight_delete_lecture(bigint) to authenticated;

revoke all on function public.management_delete_lecture(bigint) from public, anon;
grant execute on function public.management_delete_lecture(bigint) to authenticated;

notify pgrst, 'reload schema';

commit;
