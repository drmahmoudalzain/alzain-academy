-- Self-service contact email: trim, lowercase, and stricter validation.
-- Email remains optional and is not used for authentication.
-- Rollback: supabase/rollback/20261208000300_contact_email.sql

begin;

create or replace function public.update_my_profile(
  p_name text,
  p_email text,
  p_phone text
)
returns void
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid bigint := public.current_user_id();
  v_name text := btrim(coalesce(p_name, ''));
  v_email text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  v_phone text := nullif(btrim(coalesce(p_phone, '')), '');
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  if length(v_name) < 2 or length(v_name) > 120 then
    raise exception 'invalid name';
  end if;
  if v_email is not null and (
    length(v_email) > 200
    or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  ) then
    raise exception 'invalid email';
  end if;
  if v_phone is not null and length(v_phone) > 40 then
    raise exception 'invalid phone';
  end if;

  update public.users
     set name = v_name,
         email = v_email,
         phone = v_phone
   where id = v_uid;
end;
$$;

revoke all on function public.update_my_profile(text, text, text) from public, anon;
grant execute on function public.update_my_profile(text, text, text) to authenticated;

notify pgrst, 'reload schema';

commit;
