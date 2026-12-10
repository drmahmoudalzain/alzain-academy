# النشر العلمي 3F — مواعيد التحكيم والتمديد وإعادة الإسناد

- **التاريخ:** 2026-12-10
- **الحالة:** ✅ مكتمل برمجيًا — الترحيل بانتظار التطبيق.
- **الفرع:** `feat/publications-3e-3h`
- **الأساس:** `d06d634` (آخر حالة في `next`)

> أُعيد بناء هذا العمل فوق `next` بعد أن نُفِّذت مهام 3E هناك بطريقة مختلفة
> (إعلان التعارض من المحكّم). لذلك لا يعيد هذا الفرع إنشاء جداول المؤهلات
> أو التعارضات، بل يعتمد على:
> - `publication_reviewer_credentials`
> - `publication_reviewer_conflicts`

## ما تم

### 1) مهلة قابلة للضبط عند الإسناد
- دالة جديدة `management_assign_publication_reviewers_v2(...)`:
  - مهلة افتراضية **30 يومًا** بدل 6 أشهر.
  - المدى المسموح 1–180 يومًا.
  - فحص تعارض المصالح عبر `publication_reviewer_conflicts`.
  - فحص المؤهلات والنشاط كما في الدالة السابقة.
  - إشعار داخلي لكل محكّم فور الإسناد.
  - تسجيل عدد أيام المهلة في `audit_logs`.
- واجهة الإسناد تعرض حقل «مهلة التحكيم (أيام)» بقيمة افتراضية 30.

### 2) قائمة تحكيم أغنى
أصبحت `management_publication_review_queue()` تعيد أيضًا:
- `reviewer1_id` و`reviewer1_name`
- `reviewer2_id` و`reviewer2_name`

مع الحفاظ على حقول البيانات الببليوغرافية (DOI والمجلد والعدد والصفحات)
التي أضافتها 3E-2. وتظهر أسماء المحكّمين الحاليين في قائمة المالك.

### 3) تمديد المهلة
- زر **«تمديد المهلة»** لكل بحث له جولة تحكيم.
- نافذة تحدد عدد الأيام الإضافية (1–90).
- المهلة الجديدة تُحسب من الموعد الحالي أو من الآن، أيهما لاحق.
- إشعار تلقائي للمحكّمين الذين لم يسجلوا قرارهم.
- RPC: `management_extend_publication_review_deadline(p_publication_id, p_days)`.

### 4) إعادة إسناد محكّم
- زر **«إعادة إسناد»** يفتح نافذة لاختيار الموقع (الأول/الثاني) والمحكّم البديل.
- يمنع:
  - إعادة الإسناد بعد اكتمال التحكيم.
  - استبدال محكّم سجّل قراره بالفعل.
  - اختيار المحكّم الآخر نفسه.
  - المحكّم الذي أعلن تعارض مصالح.
  - المحكّم بلا مؤهلات أو غير النشط.
- إشعار تلقائي للمحكّم الجديد + سجل تدقيق.
- RPC: `management_reassign_publication_reviewer(p_publication_id, p_slot, p_reviewer)`.

### 5) جولة جديدة
- زر الإسناد في القائمة أصبح **«جولة جديدة»** عند وجود جولة سابقة، ويعيد فتح التحكيم بجولة مرقمة تالية.

### 6) عرض التعارضات في نافذة الإسناد
- قائمة قراءة فقط بالتعارضات المعلنة لهذا البحث مع سببها.
- لا تُدار التعارضات من هنا؛ المحكّم هو من يعلنها من «مهام التحكيم».

## الملفات
- `supabase/migrations/20261210000100_publication_review_deadlines.sql`
- `supabase/rollback/20261210000100_publication_review_deadlines.sql`
- `src/app/publications/publications-page.tsx`
- `src/lib/shared/publications.ts`
- `src/lib/supabase/database.types.ts`

## التحقق
- ✅ `npm run lint`
- ✅ `npm run build`
- ✅ فحص صياغة SQL عبر `pglast`.
- ✅ **طُبّق الترحيل على مشروع Supabase الإنتاجي** `nsgahdnxpgctkljeusnp` في 2026-12-10.
  - تأكيد وجود الدوال: `management_assign_publication_reviewers_v2(bigint,bigint,bigint,integer)`،
    `management_extend_publication_review_deadline(bigint,integer)`،
    `management_reassign_publication_reviewer(bigint,integer,bigint)`.
  - الصلاحيات: `authenticated` يستطيع التنفيذ، و`anon` ممنوع.
  - `management_publication_review_queue()` تعيد `reviewer1_id`/`reviewer1_name` مع حقول DOI.
  - تجربة استدعاء فعلية (داخل معاملة ثم rollback): المهلة الافتراضية 30 يومًا تعمل عند حذف
    الأرجومنت، والأخطاء المتوقعة تُعاد كـ`publication_not_found` / `assignment_not_found`
    بدل انهيار.

## التالي
3G: إشعارات المحكّمين والتذكيرات.
