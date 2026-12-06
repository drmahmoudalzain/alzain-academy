# النشر العلمي 3F — مواعيد التحكيم والتمديد وإعادة الإسناد

- **التاريخ:** 2026-12-06
- **الحالة:** ✅ مكتمل برمجيًا — الترحيل بانتظار التطبيق.
- **الفرع:** `feat/publications-3e-3h`

## ما تم

### 1) قائمة تحكيم أغنى
أصبحت `management_publication_review_queue()` تعيد أيضًا:
- `reviewer1_id` و`reviewer1_name`
- `reviewer2_id` و`reviewer2_name`

وتظهر أسماء المحكّمين الحاليين في قائمة المالك.

### 2) تمديد المهلة
- زر **«تمديد المهلة»** لكل بحث له جولة تحكيم.
- نافذة تحدد عدد الأيام الإضافية (1–90).
- المهلة الجديدة تُحسب من الموعد الحالي أو من الآن، أيهما لاحق.
- إشعار تلقائي للمحكّمين الذين لم يسجلوا قرارهم.
- RPC: `management_extend_publication_review_deadline(p_publication_id, p_days)`.

### 3) إعادة إسناد محكّم
- زر **«إعادة إسناد»** يفتح نافذة لاختيار الموقع (الأول/الثاني) والمحكّم البديل.
- يمنع:
  - إعادة الإسناد بعد اكتمال التحكيم.
  - استبدال محكّم سجّل قراره بالفعل.
  - اختيار المحكّم الآخر نفسه.
  - المحكّم الذي لديه تعارض مصالح.
  - المحكّم بلا مؤهلات أو غير النشط.
- إشعار تلقائي للمحكّم الجديد + سجل تدقيق.
- RPC: `management_reassign_publication_reviewer(p_publication_id, p_slot, p_reviewer)`.

### 4) جولة جديدة
- زر الإسناد في القائمة أصبح **«جولة جديدة»** عند وجود جولة سابقة، ويعيد فتح التحكيم بجولة مرقمة تالية.

## الملفات
- `supabase/migrations/20261206000600_publication_review_deadlines.sql`
- `supabase/rollback/20261206000600_publication_review_deadlines.sql`
- `src/app/publications/publications-page.tsx`
- `src/lib/shared/publications.ts`
- `src/lib/supabase/database.types.ts`

## التحقق
- ✅ `npm run lint`
- ✅ `npm run build`
- ✅ فحص صياغة SQL عبر `pglast`.
- ⚠️ الترحيل لم يُطبق بعد على Supabase.

## التالي
3G: إشعارات المحكّمين والتذكيرات.
