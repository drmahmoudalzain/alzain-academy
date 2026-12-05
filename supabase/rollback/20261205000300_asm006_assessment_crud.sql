-- Rollback for ASM-006: drop assessment CRUD and helper functions.
-- Apply only if 20261205000300_asm006_assessment_crud.sql must be reverted.

begin;

drop function if exists public.assessment_delete(bigint);
drop function if exists public.assessment_set_published(bigint, boolean);
drop function if exists public.assessment_update(bigint, text, text, timestamptz, timestamptz, integer, bigint);
drop function if exists public.assessment_detail(bigint);
drop function if exists public.assessment_list(bigint);
drop function if exists public.assessment_create(bigint, text, text, timestamptz, timestamptz, integer, bigint, text);
drop function if exists public.can_manage_course(bigint);
drop function if exists public.assessment_course_track(bigint);

notify pgrst, 'reload schema';

commit;
