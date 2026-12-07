-- Rollback forum activation.
begin;

drop function if exists public.forum_delete_message(bigint);
drop function if exists public.forum_post_message(bigint, text);
drop function if exists public.forum_can_access_room(bigint);

drop index if exists public.idx_chat_messages_room_created;
drop index if exists public.idx_chat_messages_user_created;

notify pgrst, 'reload schema';

commit;
