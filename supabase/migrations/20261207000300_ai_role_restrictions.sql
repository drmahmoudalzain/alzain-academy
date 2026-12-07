-- Restrict general AI chat to owner and administrative assistant.
-- Teacher keeps AI question generation and essay grading suggestions through
-- their own course-scoped functions. Students lose all general chat access.
-- Rollback: supabase/rollback/20261207000300_ai_role_restrictions.sql

begin;

create or replace function public.can_use_ai_chat()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_owner() or public.is_assistant();
$$;

revoke all on function public.can_use_ai_chat() from public, anon;
grant execute on function public.can_use_ai_chat() to authenticated;

create or replace function public.ai_public_settings()
returns table(provider text, model text, enabled boolean)
language sql
stable
security definer
set search_path = 'public'
as $$
  select
    coalesce((select value from public.settings where key = 'ai_provider'), 'gemini'),
    coalesce((select value from public.settings where key = 'ai_model'), 'gemini-2.5-flash'),
    coalesce(length(coalesce((select value from public.settings where key = 'ai_api_key'), '')) > 0, false)
  where public.can_use_ai_chat();
$$;

create or replace function public.ai_conversations()
returns table(id bigint, title text, created_at timestamp with time zone, updated_at timestamp with time zone, last_message text, message_count bigint)
language sql
stable
security definer
set search_path = 'public'
as $$
  select
    c.id,
    c.title,
    c.created_at,
    c.updated_at,
    coalesce((
      select m.content from public.ai_messages m
      where m.conversation_id = c.id
      order by m.created_at desc, m.id desc
      limit 1
    ), '') as last_message,
    (select count(*) from public.ai_messages m where m.conversation_id = c.id) as message_count
  from public.ai_conversations c
  where c.user_id = public.current_user_id()
    and public.can_use_ai_chat()
  order by c.updated_at desc;
$$;

create or replace function public.ai_conversation_messages(p_conversation_id bigint)
returns table(id bigint, role text, content text, created_at timestamp with time zone)
language sql
stable
security definer
set search_path = 'public'
as $$
  select m.id, m.role, m.content, m.created_at
  from public.ai_messages m
  join public.ai_conversations c on c.id = m.conversation_id
  where m.conversation_id = p_conversation_id
    and c.user_id = public.current_user_id()
    and public.can_use_ai_chat()
  order by m.created_at, m.id;
$$;

create or replace function public.ai_create_conversation(p_title text)
returns bigint
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid bigint := public.current_user_id();
  v_title text := btrim(coalesce(p_title, ''));
  v_id bigint;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  if not public.can_use_ai_chat() then
    raise exception 'not allowed';
  end if;
  if v_title = '' then
    v_title := 'محادثة جديدة';
  end if;
  insert into public.ai_conversations (user_id, title)
  values (v_uid, left(v_title, 80))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.ai_append_user_message(p_conversation_id bigint, p_content text)
returns table(id bigint, role text, content text, created_at timestamp with time zone)
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid bigint := public.current_user_id();
  v_body text := btrim(coalesce(p_content, ''));
  v_id bigint;
  v_role text;
  v_content text;
  v_created timestamptz;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  if not public.can_use_ai_chat() then
    raise exception 'not allowed';
  end if;
  if v_body = '' or length(v_body) > 8000 then
    raise exception 'invalid message';
  end if;
  if not exists (
    select 1 from public.ai_conversations c
    where c.id = p_conversation_id and c.user_id = v_uid
  ) then
    raise exception 'conversation not found';
  end if;

  insert into public.ai_messages (user_id, conversation_id, role, content)
  values (v_uid, p_conversation_id, 'user', v_body)
  returning ai_messages.id, ai_messages.role, ai_messages.content, ai_messages.created_at
    into v_id, v_role, v_content, v_created;

  update public.ai_conversations
     set updated_at = now()
   where ai_conversations.id = p_conversation_id;

  return query select v_id, v_role, v_content, v_created;
end;
$$;

create or replace function public.ai_clear_history()
returns void
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid bigint := public.current_user_id();
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  if not public.can_use_ai_chat() then
    raise exception 'not allowed';
  end if;
  delete from public.ai_conversations where user_id = v_uid;
end;
$$;

create or replace function public.ai_delete_conversation(p_conversation_id bigint)
returns void
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid bigint := public.current_user_id();
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  if not public.can_use_ai_chat() then
    raise exception 'not allowed';
  end if;
  delete from public.ai_conversations
  where id = p_conversation_id and user_id = v_uid;
end;
$$;

create or replace function public.ai_delete_last_assistant_message(p_conversation_id bigint)
returns void
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_uid bigint := public.current_user_id();
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  if not public.can_use_ai_chat() then
    raise exception 'not allowed';
  end if;
  if not exists (
    select 1 from public.ai_conversations c
    where c.id = p_conversation_id and c.user_id = v_uid
  ) then
    raise exception 'conversation not found';
  end if;

  delete from public.ai_messages m
  where m.id = (
    select m2.id from public.ai_messages m2
    where m2.conversation_id = p_conversation_id and m2.role = 'assistant'
    order by m2.created_at desc, m2.id desc
    limit 1
  );
end;
$$;

revoke all on function public.ai_public_settings() from public, anon;
revoke all on function public.ai_conversations() from public, anon;
revoke all on function public.ai_conversation_messages(bigint) from public, anon;
revoke all on function public.ai_create_conversation(text) from public, anon;
revoke all on function public.ai_append_user_message(bigint, text) from public, anon;
revoke all on function public.ai_clear_history() from public, anon;
revoke all on function public.ai_delete_conversation(bigint) from public, anon;
revoke all on function public.ai_delete_last_assistant_message(bigint) from public, anon;

grant execute on function public.ai_public_settings() to authenticated;
grant execute on function public.ai_conversations() to authenticated;
grant execute on function public.ai_conversation_messages(bigint) to authenticated;
grant execute on function public.ai_create_conversation(text) to authenticated;
grant execute on function public.ai_append_user_message(bigint, text) to authenticated;
grant execute on function public.ai_clear_history() to authenticated;
grant execute on function public.ai_delete_conversation(bigint) to authenticated;
grant execute on function public.ai_delete_last_assistant_message(bigint) to authenticated;

notify pgrst, 'reload schema';

commit;
