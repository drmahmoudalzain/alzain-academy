# ASM-010 — قائمة واجبات الطالب + المشغّل + التسليم

- **الحالة:** ✅ مكتمل.
- **الاعتماد:** ASM-007 (الأسئلة) وASM-009 (تأليف الواجبات).

## ما تم

### 1) RPC حفظ الإجابة

`supabase/migrations/20261205000500_asm010_assignment_answers.sql`:

- `student_assignment_save_answer`:
  - يتحقق من الجلسة والمسار (`equiv`/`external`/`grad`).
  - يتحقق من ملكية المحاولة وأن التقييم `audience='other'` وأنها غير مسلّمة.
  - يحفظ/يحدّث إجابة السؤال.
- طُبّق عبر `supabase db push --remote`.

### 2) طبقة بيانات الطالب

`src/lib/student/assignments.ts`:

- `fetchStudentAssignments` من `student_assignment_quizzes`.
- `takeAssignment` من `student_assignment_take`.
- `saveAssignmentAnswer`.
- `submitAssignment` من `student_assignment_quiz_submit`.
- تطبيع الأسئلة/الخيارات والإجابات ورسائل الأخطاء.

`use-student-assignments.ts` محدّث للبيانات الجديدة.

### 3) واجهة الواجبات

`/student/assignments`:

- بطاقات إحصاء: الإجمالي/المكتمل/المعلّق/النقاط المكتسبة.
- تجميع حسب المقرر مع:
  - `course_quiz_count / 10`.
  - `total_points / 300`.
- كل واجب: الحالة، عدد الأسئلة، النقاط/30، النتيجة عند الاكتمال.
- بدء/متابعة الواجب مع نافذة تأكيد.
- إعادة استخدام `ExamRunner` بوضع `mode="assignment"`:
  - حفظ تلقائي، تسليم، عرض النتيجة.
  - نصوص «واجب» بدل «اختبار»، وإخفاء المدة عند غيابها.

## التحقق

- ✅ `npm run check` (`eslint` + `next build`).
- ✅ 37 صفحة ثابتة.
- ✅ اختبار DB كامل داخل transaction:
  - مقرر `equiv` مؤقت + تسجيل طالب.
  - واجب 3 أسئلة = 30 نقطة.
  - `student_assignment_quizzes` أعاد الواجب.
  - `take` ثم حفظ 3 إجابات صحيحة.
  - `submit` أعاد 30/30.
  - `points_ledger` سجّل 30 نقطة.
  - rollback؛ لا بيانات متبقية.
- ⚠️ لم يُجرَ اختبار حي للواجهة بحساب طالب.

## ملاحظات

- المقالي يبقى `submitted` بانتظار التصحيح (ASM-016).
- درجة المقرر 300 تُحسب في ASM-011.
- التالي: ASM-011 — درجة المقرر 300 نقطة.
