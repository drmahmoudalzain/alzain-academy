-- Rollback for ASM-002: restore the previous my_profile signature (without track).
-- Apply only if 20261205000000_asm002_profile_scope.sql must be reverted.

begin;

drop function if exists public.my_profile();

create or replace function public.my_profile()
returns table (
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
  must_change_password boolean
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
    u.must_change_password
  from public.users u
  where u.id = public.current_user_id();
$$;

revoke all on function public.my_profile() from public, anon;
grant execute on function public.my_profile() to authenticated;

notify pgrst, 'reload schema';

commit;
