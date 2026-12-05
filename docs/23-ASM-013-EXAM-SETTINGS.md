# ASM-013 — إعدادات الاختبار والمحاولات

- **الحالة:** ✅ مكتمل (طبقة قاعدة البيانات).
- **الاعتماد:** ASM-003 (نطاق التقييم).

## الحقول الجديدة على `exams`

| الحقل | النوع | الافتراضي | القيد |
|---|---|---|---|
| `max_attempts` | integer | 1 | بين 1 و20 |
| `show_score` | boolean | true | — |
| `show_correct_answers` | boolean | true | — |
| `shuffle_questions` | boolean | false | — |
| `shuffle_options` | boolean | false | — |
| `passing_score` | numeric | null | ≥ 0 |

قيود إضافية:

- `exams_assignment_attempts_check`: الواجب (`exam_kind='assignment'`) يجب أن يبقى على محاولة واحدة.
- الافتراضيات تحافظ على السلوك الحالي: إظهار الدرجة والإجابات الصحيحة، بلا خلط، ومحاولة واحدة.

## المحاولات

### `attempt_number`

- عمود جديد على `exam_attempts`، افتراضي 1، NOT NULL، وقيد `>= 1`.
- ترحيل الصفوف الحالية: `row_number()` لكل `(exam_id, student_id)` حسب `started_at, id`.
- **كل المحاولات الحالية أصبحت `attempt_number=1`.**

### القيد الفريد

- حُذف القيد القديم `exam_attempts_exam_id_student_id_key` الذي كان يسمح بمحاولة واحدة فقط.
- أُضيف فهرس فريد `exam_attempts_exam_student_attempt_uniq (exam_id, student_id, attempt_number)`.
- أُضيف فهرس `idx_exam_attempts_exam_student` للقراءة.

> إنفاذ `max_attempts` داخل RPC وإنشاء المحاولات المتتابعة يأتي في ASM-015 مع مشغّل الاختبار. هذه المهمة تجهّز المخطط والقيود فقط.

## الملفات

- `supabase/migrations/20261205000800_asm013_exam_settings.sql`
- `supabase/rollback/20261205000800_asm013_exam_settings.sql`
- `src/lib/supabase/database.types.ts`

## التحقق

- ✅ `supabase db push --remote`.
- ✅ اختبار DB داخل transaction:
  - لا توجد محاولة بـ`attempt_number` فارغ أو أقل من 1.
  - القيم الافتراضية صحيحة.
  - `max_attempts=0` مرفوض.
  - `passing_score<0` مرفوض.
  - واجب بـ`max_attempts=2` مرفوض.
  - محاولتان برقمين 1 و2 لنفس الطالب/الاختبار مسموحتان.
  - تكرار `attempt_number=1` مرفوض.
  - `attempt_number=0` مرفوض.
  - rollback بلا بقايا.
- ✅ `npm run check` — 37 صفحة.

## ملاحظات

- Rollback يعيد قيد «محاولة واحدة»؛ سيفشل إن وُجدت محاولات متعددة، فتُحذف الزوائد أو يُستعاد نسخ احتياطي أولًا.
- التالي: ASM-014 — شاشة تأليف الاختبارات وإعداداتها.
