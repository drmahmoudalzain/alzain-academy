# ربط السياسات الأكاديمية بمنطق النقاط والنتائج

- **التاريخ:** 2026-12-08
- **الحالة:** ✅ مكتملة — المرحلتان الأولى والثانية.

## ما تم

### تحرير السياسات
- إضافة `assignment_count_cap` بقيمة افتراضية 10.
- دالة `management_update_academic_policies(jsonb)`:
  - مالك فقط.
  - مفاتيح مسموحة.
  - تحقق من النطاق والتعارض.
  - تسجيل في `audit_logs`.
- قسم **«السياسات الأكاديمية»** في صفحة الإعدادات:
  - النقاط المستهدفة.
  - حد النجاح.
  - المحاضرات المحتسبة.
  - الواجبات المحتسبة.
  - مصادر النقاط.
  - حفظ واستعادة.
  - تحذير واضح بشأن إعادة الاحتساب.

### ربط الاحتساب
- `student_points`:
  - يستخدم `course_target_points` بدل 300.
  - يستخدم `assignment_count_cap` بدل 10.
- `management_student_points`:
  - يستخدم السياسات نفسها.
- `student_grades` للمسارات الأخرى:
  - السقف والنسبة وعدد الواجبات من السياسات.
- `owner_assessment_overview`:
  - امتثال 10/300 أصبح من السياسات.
- `academic_rebuild_course_results` كان يستخدم `course_pass_points` و`point_sources` بالفعل.

### إعادة الاحتساب
- زر **«إعادة احتساب النتائج»** في صفحة العام الدراسي.
- نافذة تأكيد.
- إعادة احتساب العام المفتوح عبر `academic_rebuild_course_results`.
- تحديث الصفحة بعد النجاح.
- تسجيل تلقائي في سجل التدقيق.

## ما بقي ثابتًا عمدًا
- سقف 30 نقطة لكل واجب: قيد بنيوي في إنشاء الاختبارات والجدول، وليس عتبة عامة.
- ترتيب أفضل 10 طلاب في لوحة الصدارة: عرض وليس سياسة أكاديمية.
- `student_points_bachelor` يجمع حركات النقاط كما هي؛ لم يتغير سلوكه.

## التحقق
- ✅ `npx tsc --noEmit`.
- ✅ `npm run lint`.
- ✅ `npm run check`.
- ✅ `npm audit` — 0 vulnerabilities.
- ✅ سياسة `assignment_count_cap` قابلة للحفظ والقراءة.
- ✅ `student_points` و`student_grades` و`owner_assessment_overview` تعمل.
- ✅ `academic_rebuild_course_results` يعمل داخل معاملة متراجعة:
  - 393 صفًا.
  - حد النجاح 150.

## الملفات
- `supabase/migrations/20261208000500_management_update_academic_policies.sql`.
- `supabase/migrations/20261208000600_academic_policy_consumers.sql`.
- `supabase/migrations/20261208000700_student_grades_policies.sql`.
- `src/lib/owner/settings.ts`.
- `src/lib/owner/use-owner-settings.ts`.
- `src/app/owner/settings/academic-policies-editor.tsx`.
- `src/app/owner/settings/settings-page.tsx`.
- `src/app/owner/academic/academic-overview.tsx`.
- `src/lib/owner/academic.ts`.
- `src/app/guide/guide-page.tsx`.

## التراجع
- `supabase/rollback/20261208000500_management_update_academic_policies.sql`.
- `supabase/rollback/20261208000600_academic_policy_consumers.sql`.
- `supabase/rollback/20261208000700_student_grades_policies.sql`.
