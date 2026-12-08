-- Batch update for the allowed public settings keys.
-- Rollback: supabase/rollback/20261208000400_management_update_settings.sql

begin;

create or replace function public.management_update_settings(p_settings jsonb)
returns jsonb
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid bigint := public.current_user_id();
  v_key text;
  v_value text;
  v_allowed text[] := array[
    'platform_name',
    'platform_tagline',
    'watermark_text',
    'watermark_latin',
    'ai_provider',
    'ai_model'
  ];
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not allowed');
  end if;

  if p_settings is null or jsonb_typeof(p_settings) <> 'object' then
    return jsonb_build_object('ok', false, 'error', 'invalid payload');
  end if;

  for v_key, v_value in
    select key, value from jsonb_each_text(p_settings)
  loop
    if v_key <> all (v_allowed) then
      return jsonb_build_object('ok', false, 'error', 'key not allowed');
    end if;

    if v_value is null or length(v_value) > 4000 then
      return jsonb_build_object('ok', false, 'error', 'value invalid');
    end if;

    if v_key = 'platform_name' and length(btrim(v_value)) < 2 then
      return jsonb_build_object('ok', false, 'error', 'platform name invalid');
    end if;

    if v_key = 'platform_tagline' and length(v_value) > 300 then
      return jsonb_build_object('ok', false, 'error', 'tagline too long');
    end if;

    if v_key in ('watermark_text', 'watermark_latin') and length(v_value) > 200 then
      return jsonb_build_object('ok', false, 'error', 'watermark too long');
    end if;

    if v_key = 'ai_provider' and lower(btrim(v_value)) <> 'gemini' then
      return jsonb_build_object('ok', false, 'error', 'provider unsupported');
    end if;

    if v_key = 'ai_model' and length(btrim(v_value)) < 2 then
      return jsonb_build_object('ok', false, 'error', 'model invalid');
    end if;
  end loop;

  for v_key, v_value in
    select key, value from jsonb_each_text(p_settings)
  loop
    insert into public.settings (key, value)
    values (v_key, v_value)
    on conflict (key) do update set value = excluded.value;

    insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
    values (
      v_uid,
      'management_update_settings',
      'settings',
      0,
      jsonb_build_object('key', v_key, 'value', v_value)
    );
  end loop;

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object('updated', (select count(*) from jsonb_object_keys(p_settings)))
  );
end;
$$;

revoke all on function public.management_update_settings(jsonb) from public, anon;
grant execute on function public.management_update_settings(jsonb) to authenticated;

notify pgrst, 'reload schema';

commit;
