-- Optional profile avatars.
-- Rollback: supabase/rollback/20261207000200_avatars.sql

begin;

alter table public.users
  add column if not exists avatar_path text;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = true;

drop policy if exists avatar_files_read on storage.objects;
create policy avatar_files_read on storage.objects
for select
to authenticated
using (bucket_id = 'avatars');

drop policy if exists avatar_files_insert on storage.objects;
create policy avatar_files_insert on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists avatar_files_update on storage.objects;
create policy avatar_files_update on storage.objects
for update
to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists avatar_files_delete on storage.objects;
create policy avatar_files_delete on storage.objects
for delete
to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create or replace function public.set_my_avatar(p_path text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_auth text := auth.uid()::text;
  v_path text := nullif(btrim(coalesce(p_path, '')), '');
begin
  if v_uid is null or v_auth is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;
  if v_path is not null and v_path not like v_auth || '/%' then
    return jsonb_build_object('ok', false, 'error', 'invalid_path');
  end if;

  update public.users
     set avatar_path = v_path
   where id = v_uid;

  return jsonb_build_object(
    'ok', true,
    'data', jsonb_build_object('avatar_path', v_path)
  );
end;
$$;

drop function if exists public.my_profile();

create or replace function public.my_profile()
returns table(
  id bigint,
  role text,
  name text,
  email text,
  phone text,
  platform_id text,
  university_id text,
  level text,
  job_position text,
  is_staff boolean,
  must_change_password boolean,
  track text,
  avatar_path text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    u.id,
    u.role,
    u.name,
    u.email,
    u.phone,
    u.platform_id,
    u.university_id,
    u.level,
    u.position as job_position,
    u.is_staff,
    u.must_change_password,
    u.track,
    u.avatar_path
  from public.users u
  where u.id = public.current_user_id();
$$;

revoke all on function public.set_my_avatar(text) from public, anon;
grant execute on function public.set_my_avatar(text) to authenticated;

grant execute on function public.my_profile() to authenticated;

notify pgrst, 'reload schema';

commit;
