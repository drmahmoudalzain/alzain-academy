-- Make the contact email optional in owner user updates.
-- Rollback: supabase/rollback/20261206000800_optional_user_email.sql

begin;

create or replace function public.management_update_user(
  p_user_id bigint,
  p_name text,
  p_email text,
  p_phone text default null,
  p_university_id text default null,
  p_platform_id text default null,
  p_role text default null,
  p_track text default null,
  p_level smallint default null,
  p_gender text default null,
  p_position text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid           bigint := public.current_user_id();
  v_old           public.users%rowtype;
  v_owner         bigint;
  v_owner_prefix  text;
  v_role          text;
  v_code          text;
  v_email         text := lower(btrim(coalesce(p_email, '')));
  v_track         text;
begin
  if v_uid is null or not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'not allowed');
  end if;
  select * into v_old from public.users where id = p_user_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'المستخدم غير موجود');
  end if;

  select min(id) into v_owner from public.users where role = 'teacher';
  if p_user_id = v_owner
     and p_role is not null
     and lower(btrim(p_role)) <> 'teacher' then
    return jsonb_build_object('ok', false, 'error', 'لا يمكن تغيير دور المالك');
  end if;

  if nullif(btrim(coalesce(p_name, '')), '') is null then
    return jsonb_build_object('ok', false, 'error', 'الاسم مطلوب');
  end if;

  v_code := case
    when nullif(btrim(coalesce(p_platform_id, '')), '') is null
      then v_old.platform_id
    else upper(btrim(p_platform_id))
  end;
  -- بادئة المالك محفوظة له وحده
  select left(platform_id, 2) into v_owner_prefix
  from public.users where id = v_owner;
  if p_user_id <> v_owner
     and v_owner_prefix is not null
     and upper(left(v_code, 2)) = v_owner_prefix then
    return jsonb_build_object('ok', false, 'error', 'بادئة رمز المالك غير مسموحة');
  end if;
  if exists (
    select 1 from public.users u
    where u.id <> p_user_id and lower(u.platform_id) = lower(v_code)
  ) then
    return jsonb_build_object('ok', false, 'error', 'رمز المنصة مستخدم بالفعل');
  end if;
  if v_email <> '' and exists (
    select 1 from public.users u
    where u.id <> p_user_id and lower(u.email) = v_email
  ) then
    return jsonb_build_object('ok', false, 'error', 'البريد مستخدم بالفعل');
  end if;
  if nullif(btrim(coalesce(p_university_id, '')), '') is not null
     and exists (
       select 1 from public.users u
       where u.id <> p_user_id
         and lower(u.university_id) = lower(btrim(p_university_id))
     ) then
    return jsonb_build_object('ok', false, 'error', 'الرقم الجامعي مستخدم بالفعل');
  end if;
  if p_gender is not null and p_gender not in ('M', 'F') then
    return jsonb_build_object('ok', false, 'error', 'النوع غير صالح');
  end if;

  v_role := case
    when p_role is null then v_old.role
    else lower(btrim(p_role))
  end;
  if v_role not in ('teacher', 'assistant', 'student') then
    return jsonb_build_object('ok', false, 'error', 'الدور غير صالح');
  end if;
  if v_role = 'student' then
    v_track := lower(btrim(coalesce(p_track, v_old.track, '')));
    if v_track not in ('bachelor_m', 'bachelor_f', 'equiv', 'external', 'grad') then
      return jsonb_build_object('ok', false, 'error', 'مسار الطالب غير صالح');
    end if;
    if coalesce(p_level, v_old.level) is not null
       and coalesce(p_level, v_old.level) not between 1 and 4 then
      return jsonb_build_object('ok', false, 'error', 'المستوى غير صالح');
    end if;
  else
    v_track := null;
  end if;

  update public.users u set
    name = btrim(p_name),
    email = nullif(v_email, ''),
    phone = nullif(btrim(coalesce(p_phone, '')), ''),
    university_id = case
      when v_role = 'student'
        then nullif(btrim(coalesce(p_university_id, '')), '')
      else u.university_id
    end,
    platform_id = v_code,
    role = v_role,
    track = v_track,
    level = case when v_role = 'student' then coalesce(p_level, v_old.level) end,
    gender = case when v_role = 'student' then coalesce(p_gender, v_old.gender) end,
    position = case
      when v_role in ('teacher', 'assistant')
        then nullif(btrim(coalesce(p_position, '')), '')
      else null
    end,
    is_staff = v_role in ('teacher', 'assistant')
  where u.id = p_user_id;

  insert into public.audit_logs (actor_id, action, table_name, record_id, old_data, new_data)
  values (
    v_uid, 'management_update_user', 'users', p_user_id,
    to_jsonb(v_old),
    jsonb_build_object('role', v_role, 'platform_id', v_code, 'track', v_track)
  );

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object('id', p_user_id, 'role', v_role, 'platform_id', v_code)
  );
end;
$$;

revoke all on function public.management_update_user(
  bigint, text, text, text, text, text, text, text, smallint, text, text
) from public, anon;
grant execute on function public.management_update_user(
  bigint, text, text, text, text, text, text, text, smallint, text, text
) to authenticated;

notify pgrst, 'reload schema';

commit;
