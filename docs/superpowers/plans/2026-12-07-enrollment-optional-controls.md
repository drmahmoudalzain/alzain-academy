# خطة تنفيذ قواعد تسجيل الطلاب الاختيارية

> **المرجع:** `docs/49-ENROLLMENT-RULES-COMPATIBILITY.md`
> **المبدأ:** كل قاعدة تُنفَّذ كخيار يمكن تفعيله أو تعطيله حسب الحوجة، ولا تُفرض إلزاميًا على كل عملية تسجيل.

## الهدف

استعادة قواعد تسجيل الطلاب من النسخة القديمة داخل النسخة الحالية، مع إتاحة:
- التسجيل المنفرد.
- التسجيل الجماعي لمستوى/مسار.
- اختيار طلاب ومقررات متعددة.
- التسجيل بالرمز.
- إنشاء وتسجيل سريع.
- إيقاف/إزالة التسجيل.
- تسجيل الفصل الدراسي.
- التحقق الاختياري من المستوى/المسار.
- إضافة الأصل والفرع المناسب اختياريًا.
- إرسال الإشعارات وأرشفة العملية اختياريًا.

## القيود العامة

- لا تغيير قسري على بيانات موجودة.
- كل خيار افتراضيًا آمن، ويمكن تعطيله من الواجهة.
- الإشعارات والأرشفة اختياريتان.
- لا تُحذف تسجيلات لها تاريخ درجات/حضور/نقاط؛ تُوقف.
- التحقق البرمجي فقط: `npm run check` + اختبارات SQL عند الحاجة.
- النشر عبر `next` فقط.

## المهام

### المهمة 1: أساس قاعدة البيانات
**الملفات:**
- إنشاء `supabase/migrations/20261207000000_enrollment_optional_controls.sql`
- إنشاء `supabase/rollback/20261207000000_enrollment_optional_controls.sql`
- تعديل `src/lib/supabase/database.types.ts`

**الواجهات:**
- `management_bulk_enroll_students(p_course_ids bigint[], p_student_ids bigint[] default null, p_all_matching boolean default false, p_track_filter text default null, p_level_filter smallint default null, p_search text default null, p_enforce_scope boolean default true, p_include_family boolean default true, p_reactivate boolean default true, p_notify boolean default true, p_archive boolean default true) returns jsonb`
- `management_enroll_student(p_course_id bigint, p_identifier text, p_enforce_scope boolean default true, p_include_family boolean default true, p_notify boolean default true) returns jsonb`

**المعايير:**
- [x] التسجيل الجماعي يعمل مع طلاب محددين أو كل المطابقين.
- [x] `p_enforce_scope=false` يسمح بالتسجيل خارج المستوى/المسار.
- [x] `p_include_family=true` يضيف الأصل وفرع الجنس المناسب.
- [x] `p_reactivate=true` يعيد تفعيل الموقوف.
- [x] `p_notify=true` يرسل إشعارًا.
- [x] `p_archive=true` يسجل العملية في `archived_records`.
- [x] التسجيل المنفرد يحترم النطاق افتراضيًا، مع إمكانية التجاوز.
- [x] اختبار SQL ثم rollback.

### المهمة 2: طبقة العميل
**الملفات:**
- إنشاء `src/lib/owner/enrollments.ts`
- تعديل `src/lib/supabase/database.types.ts` عند الحاجة

**الواجهات:**
- `fetchEnrollmentCourses()`
- `fetchEnrollmentStudents(filters)`
- `bulkEnrollStudents(input)`
- `enrollStudentByIdentifier(input)`
- `setEnrollmentStatus(...)`
- `removeEnrollment(...)`

**المعايير:**
- [ ] أنواع واضحة للطلاب/المقررات/نتيجة التسجيل.
- [ ] أخطاء RPC مترجمة إلى رسائل عربية.
- [ ] `npm run check` ناجح.

### المهمة 3: صفحة تسجيل الطلاب
**الملفات:**
- إنشاء `src/app/owner/enrollments/page.tsx`
- إنشاء `src/app/owner/enrollments/enrollment-workspace.tsx`
- تعديل `src/lib/portals.ts` لإضافة رابط «تسجيل الطلاب»
- تعديل `src/app/owner/courses/courses-list.tsx` لإضافة زر «تسجيل الطلاب»

**الميزات:**
- اختيار المقرر.
- فلاتر: المستوى، المسار/الجنس، البحث.
- عرض الطلاب مع حالة التسجيل.
- اختيار فردي/متعدد.
- زر «تسجيل المحدد».
- زر «تسجيل كل المطابقين».
- اختيار عدة مقررات.
- حقل «تسجيل طالب بالرمز».
- خيارات:
  - تجاوز قيود المستوى/المسار.
  - إضافة الأصل والفرع.
  - تفعيل الموقوف.
  - إرسال إشعار.
  - أرشفة العملية.
- ملخص النتائج: مضاف/مفعّل/متخطى.

**المعايير:**
- [ ] لا يتم التسجيل دون اختيار طالب واحد على الأقل أو وضع «كل المطابقين».
- [ ] الخيارات تعمل بشكل مستقل.
- [ ] الجوال متجاوب.
- [ ] `npm run check` ناجح.

### المهمة 4: تحسين تفاصيل الطالب
**الملفات:**
- تعديل `src/app/owner/students/student-details.tsx`
- تعديل `src/lib/owner/students.ts` عند الحاجة

**الميزات:**
- فلترة المقررات حسب مسار/مستوى الطالب افتراضيًا.
- خيار «عرض كل المقررات».
- خيار «تجاوز القيود».
- خيار «تسجيل الأصل والفرع».
- أزرار إيقاف/تفعيل/إزالة لكل تسجيل.
- توضيح أن الإزالة قد تصبح إيقافًا عند وجود تاريخ.

### المهمة 5: تسجيل الفصل الدراسي الاختياري
**الملفات:**
- تعديل `src/app/owner/academic/academic-overview.tsx` أو صفحة الطالب
- استخدام `academic_owner_enroll_in_semester`

**الميزات:**
- اختيار فصل مفتوح.
- تسجيل مقرر محدد أو كل مقررات المسار.
- خيار «تسجيل الأصل والفرع».
- إشعار اختياري.

### المهمة 6: التحقق والنشر
- [ ] اختبار SQL للتسجيل الجماعي والمنفرد والحالات.
- [ ] `npm run check`.
- [ ] تحديث `docs/49` أو إضافة `docs/50-ENROLLMENT-UI.md`.
- [ ] النشر عبر Firebase Production.
- [ ] إعطاء الرابط العام.
