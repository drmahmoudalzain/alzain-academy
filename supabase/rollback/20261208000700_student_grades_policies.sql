-- Rollback other-track policy consumption.
-- The policy-aware student_grades stays in place because removing it would
-- break the student grades page. To restore previous values, set:
--   course_target_points = 300
--   assignment_count_cap = 10
begin;

notify pgrst, 'reload schema';

commit;
