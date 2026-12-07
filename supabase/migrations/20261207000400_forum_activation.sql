-- Activate the public forum with safe posting and moderation.
-- Posting stays RPC-only; direct table inserts remain blocked by RLS.
-- Rollback: supabase/rollback/20261207000400_forum_activation.sql

begin;

create index if not exists idx_chat_messages_room_created
  on public.chat_messages (room_id, created_at desc);

create index if not exists idx_chat_messages_user_created
  on public.chat_messages (user_id, created_at desc);

insert into public.chat_rooms (name, kind)
select 'الساحة العامة', 'general'
where not exists (
  select 1 from public.chat_rooms where kind = 'general'
);

create or replace function public.forum_can_access_room(p_room_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.chat_rooms r
    where r.id = p_room_id
      and (
        r.kind = 'general'
        or public.is_owner()
        or public.is_assistant()
        or exists (
          select 1 from public.courses c
          where c.id = r.course_id
            and c.teacher_id = public.current_user_id()
        )
        or exists (
          select 1 from public.enrollments e
          where e.course_id = r.course_id
            and e.student_id = public.current_user_id()
            and e.status = 'active'
        )
      )
  );
$$;

create or replace function public.forum_post_message(p_room_id bigint, p_body text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_body text := btrim(coalesce(p_body, ''));
  v_name text;
  v_recent integer := 0;
  v_daily integer := 0;
  v_message public.chat_messages;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;
  if v_body = '' then
    return jsonb_build_object('ok', false, 'error', 'empty');
  end if;
  if length(v_body) > 2000 then
    return jsonb_build_object('ok', false, 'error', 'too_long');
  end if;
  if not public.forum_can_access_room(p_room_id) then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  select count(*) into v_recent
  from public.chat_messages
  where user_id = v_uid
    and created_at >= now() - interval '1 minute';

  if v_recent >= 5 then
    return jsonb_build_object('ok', false, 'error', 'rate_limited');
  end if;

  select count(*) into v_daily
  from public.chat_messages
  where user_id = v_uid
    and created_at >= now() - interval '1 day';

  if v_daily >= 100 then
    return jsonb_build_object('ok', false, 'error', 'daily_limit');
  end if;

  select nullif(btrim(name), '') into v_name
  from public.users
  where id = v_uid;

  insert into public.chat_messages (room_id, user_id, author_name, body)
  values (p_room_id, v_uid, coalesce(v_name, 'عضو'), v_body)
  returning * into v_message;

  return jsonb_build_object(
    'ok', true,
    'message', jsonb_build_object(
      'id', v_message.id,
      'room_id', v_message.room_id,
      'user_id', v_message.user_id,
      'author_name', v_message.author_name,
      'body', v_message.body,
      'created_at', v_message.created_at
    )
  );
end;
$$;

create or replace function public.forum_delete_message(p_message_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid bigint := public.current_user_id();
  v_message public.chat_messages;
  v_room public.chat_rooms;
  v_can_moderate boolean := false;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select * into v_message
  from public.chat_messages
  where id = p_message_id;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  select * into v_room from public.chat_rooms where id = v_message.room_id;

  v_can_moderate := public.is_owner()
    or public.is_assistant()
    or (
      v_room.course_id is not null
      and exists (
        select 1 from public.courses c
        where c.id = v_room.course_id
          and c.teacher_id = v_uid
      )
    );

  if v_message.user_id <> v_uid and not v_can_moderate then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  delete from public.chat_messages where id = p_message_id;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.forum_can_access_room(bigint) from public, anon;
revoke all on function public.forum_post_message(bigint, text) from public, anon;
revoke all on function public.forum_delete_message(bigint) from public, anon;

grant execute on function public.forum_can_access_room(bigint) to authenticated;
grant execute on function public.forum_post_message(bigint, text) to authenticated;
grant execute on function public.forum_delete_message(bigint) to authenticated;

notify pgrst, 'reload schema';

commit;
