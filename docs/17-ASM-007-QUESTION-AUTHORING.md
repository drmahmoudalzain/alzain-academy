# ASM-007 — RPCs تأليف الأسئلة + تحقق مجموع 30

- **الملف:** `supabase/migrations/20261205000400_asm007_question_authoring.sql`
- **التراجع:** `supabase/rollback/20261205000400_asm007_question_authoring.sql`
- **الحالة:** ✅ مطبق ومتحقق منه على قاعدة الإنتاج بتاريخ 2026-12-05.

## ما يضيفه

| RPC | الوظيفة |
|---|---|
| `assessment_save_question` | إنشاء/تعديل سؤال بأنواع `mcq`/`multi`/`truefalse`/`essay` مع خيارات وإجابة صحيحة ونقاط وترتيب |
| `assessment_delete_question` | حذف سؤال مع التحقق من ملكية المقرر |
| `assessment_reorder_questions` | إعادة ترتيب أسئلة التقييم دفعة واحدة |

## القواعد

- الصلاحية: المالك أو أستاذ المقرر (`can_manage_course`).
- `mcq`: خياران على الأقل + `correct_index` صالح.
- `multi`: خياران على الأقل + `correct_indices` غير فارغة وكلها صالحة.
- `truefalse`: خياران (`صح`/`خطأ` افتراضيًا) + `correct_index` 0 أو 1.
- `essay`: بلا خيارات أو إجابة صحيحة.
- الواجبات (`audience='other'`): مجموع النقاط **لا يتجاوز 30**، وأي إضافة تتجاوزه تُرفض بـ`points_exceeded`.
- النشر يتطلب مجموعًا = 30 للواجبات (من ASM-006).
- تدقيق في `audit_logs` لكل إضافة/حذف/ترتيب.

## التحقق

- ✅ `supabase db push --remote` طُبّق بنجاح.
- ✅ اختبار كامل داخل transaction:
  - إنشاء مقرر `equiv` مؤقت.
  - إنشاء واجب.
  - إضافة 3 أسئلة (mcq + truefalse + essay) بمجموع 30.
  - محاولة سؤال رابع بنقطة → `points_exceeded`.
  - إعادة ترتيب.
  - نشر بنجاح.
  - التأكد من `total_points=30` و`question_count=3`.
  - حذف التقييم.
  - `rollback`؛ لم تبقَ أي بيانات.
- ⚠️ لم يُختبر رفع واجهة المحرر بعد (ASM-008).

## ملاحظات

- لا تغيير على RLS.
- `assessment_detail` يعرض الأسئلة الحالية للإدارة فقط.
- التالي: ASM-008 — محرر أسئلة مشترك في الواجهة.
