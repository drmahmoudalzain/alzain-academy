-- Rollback avatars.
begin;

drop function if exists public.set_my_avatar(text);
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
  track text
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
    u.track
  from public.users u
  where u.id = public.current_user_id();
$$;

grant execute on function public.my_profile() to authenticated;

alter table public.users drop column if exists avatar_path;
delete from storage.buckets where id = 'avatars';

drop policy if exists avatar_files_read on storage.objects;
drop policy if exists avatar_files_insert on storage.objects;
drop policy if exists avatar_files_update on storage.objects;
drop policy if exists avatar_files_delete on storage.objects;

notify pgrst, 'reload schema';

commit;
