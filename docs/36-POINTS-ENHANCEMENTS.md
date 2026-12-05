# تحسينات صفحة النقاط: الاختبارات ونقاط المحاضرات

- **التاريخ:** 2026-12-06
- **الحالة:** ✅ مكتمل.

## ما تم

### 1) بطاقة الاختبارات
- أُضيفت بطاقة **«الاختبارات»** إلى مصادر النقاط في `/student/points`.
- تعرض `breakdown.exam` من `student_points`.
- أضيف صف «الاختبارات» إلى بطاقة النقاط في لوحة الطالب.

### 2) تفصيل نقاط المحاضرات
أُضيف RPC جديد:

`student_lecture_points()`

يعيد لكل محاضرة:

- `lecture_id`, `title`, `course_title`, `course_code`, `scheduled_at`.
- `attendance_points`.
- `interaction_points`.
- `exam_points`.
- `total_points`.

المصادر:
- الحضور: `points_ledger.source_type='attendance'` و`source_id=lecture_id`.
- التفاعل: `points_ledger.source_type='interaction'` مع `questions.lecture_id`.
- الاختبارات: `points_ledger.source_type='exam'` مع `exams.lecture_id`.

### 3) الواجهة
- جدول **«نقاط المحاضرات»** في `/student/points`:
  - المحاضرة، التاريخ، الحضور، التفاعل، الاختبار، الإجمالي.
- يظهر لطلاب البكالوريوس فقط.
- مسارات `equiv`/`external`/`grad` تستمر في عرض نظام 300 نقطة.

## التحقق

- ✅ migration `20261206000000_student_lecture_points.sql` مطبّق.
- ✅ اختبار DB داخل transaction:
  - حضور 5 + تفاعل 3 + اختبار 10 = **18** للمحاضرة.
  - rollback بلا بقايا.
- ✅ `npm run check` — build ناجح.
