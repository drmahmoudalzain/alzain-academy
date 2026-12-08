-- Owner editing for the core academic policies.
-- Rollback: supabase/rollback/20261208000500_management_update_academic_policies.sql

begin;

create or replace function public.management_update_academic_policies(p_policies jsonb)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid bigint := public.current_user_id();
  v_key text;
  v_value jsonb;
  v_number numeric;
  v_allowed text[] := array[
    'course_target_points',
    'course_pass_points',
    'lecture_count_cap',
    'point_sources'
  ];
  v_sources text[] := array['attendance', 'interaction', 'assignment', 'exam'];
  v_target numeric;
  v_pass numeric;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not allowed');
  end if;

  if p_policies is null or jsonb_typeof(p_policies) <> 'object' then
    return jsonb_build_object('ok', false, 'error', 'invalid payload');
  end if;

  for v_key, v_value in
    select key, value from jsonb_each(p_policies)
  loop
    if v_key <> all (v_allowed) then
      return jsonb_build_object('ok', false, 'error', 'key not allowed');
    end if;
  end loop;

  select coalesce((p_policies ->> 'course_target_points')::numeric, (
    select (value #>> '{}')::numeric from public.academic_policies where key = 'course_target_points'
  )) into v_target;
  select coalesce((p_policies ->> 'course_pass_points')::numeric, (
    select (value #>> '{}')::numeric from public.academic_policies where key = 'course_pass_points'
  )) into v_pass;

  if v_target is null or v_target <= 0 then
    return jsonb_build_object('ok', false, 'error', 'target invalid');
  end if;
  if v_pass is null or v_pass <= 0 then
    return jsonb_build_object('ok', false, 'error', 'pass invalid');
  end if;
  if v_pass >= v_target then
    return jsonb_build_object('ok', false, 'error', 'pass must be below target');
  end if;

  if p_policies ? 'lecture_count_cap' then
    if jsonb_typeof(p_policies -> 'lecture_count_cap') <> 'number' then
      return jsonb_build_object('ok', false, 'error', 'lecture cap invalid');
    end if;
    v_number := (p_policies ->> 'lecture_count_cap')::numeric;
    if v_number <> floor(v_number) or v_number < 1 or v_number > 50 then
      return jsonb_build_object('ok', false, 'error', 'lecture cap invalid');
    end if;
  end if;

  if p_policies ? 'point_sources' then
    if jsonb_typeof(p_policies -> 'point_sources') <> 'array'
      or jsonb_array_length(p_policies -> 'point_sources') = 0
    then
      return jsonb_build_object('ok', false, 'error', 'point sources invalid');
    end if;
    if exists (
      select 1
      from jsonb_array_elements_text(p_policies -> 'point_sources') source
      where source <> all (v_sources)
    ) then
      return jsonb_build_object('ok', false, 'error', 'point sources invalid');
    end if;
  end if;

  for v_key, v_value in
    select key, value from jsonb_each(p_policies)
  loop
    insert into public.academic_policies (key, value)
    values (v_key, v_value)
    on conflict (key) do update
      set value = excluded.value,
          updated_at = now();

    insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
    values (
      v_uid,
      'management_update_academic_policies',
      'academic_policies',
      0,
      jsonb_build_object('key', v_key, 'value', v_value)
    );
  end loop;

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object('updated', (select count(*) from jsonb_object_keys(p_policies)))
  );
end;
$$;

revoke all on function public.management_update_academic_policies(jsonb) from public, anon;
grant execute on function public.management_update_academic_policies(jsonb) to authenticated;

notify pgrst, 'reload schema';

commit;
