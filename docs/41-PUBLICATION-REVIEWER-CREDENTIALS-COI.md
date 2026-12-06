# النشر العلمي 3E — مؤهلات المحكّمين وتعارض المصالح

- **التاريخ:** 2026-12-06
- **الحالة:** ✅ مكتمل برمجيًا — الترحيل بانتظار التطبيق.
- **الفرع:** `feat/publications-3e-3h`

## ما تم

### 1) إدارة مؤهلات المحكّمين
- تبويب جديد **«المحكّمون»** داخل `/publications` للمالك.
- عرض جميع الأساتذة، ومن لهم مؤهلات مسجلة، مع الرتبة والتخصص وتاريخ الاعتماد.
- بحث بالاسم أو التخصص.
- تسجيل/تعديل المؤهلات عبر واجهة، وإزالة المؤهلات مع منع الإزالة أثناء وجود مهام تحكيم مفتوحة.
- RPCs:
  - `management_publication_reviewer_credentials()`
  - `management_clear_publication_reviewer_credentials(p_reviewer_id)`
  - `management_set_publication_reviewer_credentials(...)` الموجود سابقًا.

### 2) تعارض المصالح (COI)
- جدول `publication_review_conflicts` لتسجيل تعارض لكل بحث/محكّم مع السبب.
- واجهة داخل نافذة الإسناد: عرض التعارضات، إضافة تعارض، وإزالته.
- حارس في دالة الإسناد: يرفض إسناد أي محكّم له تعارض مسجل.
- RPCs:
  - `management_publication_conflicts(p_publication_id)`
  - `management_set_publication_conflict(...)`
  - `management_clear_publication_conflict(...)`

### 3) الإسناد المحسّن
- دالة جديدة `management_assign_publication_reviewers_v2(...)`:
  - مهلة افتراضية **30 يومًا** بدل 6 أشهر.
  - فحص تعارض المصالح.
  - إشعار داخلي لكل محكّم فور الإسناد.
  - تسجيل عدد أيام المهلة في `audit_logs`.
- واجهة الإسناد تعرض حقل المهلة وتسمح بتعديلها قبل الإسناد.

## الملفات
- `supabase/migrations/20261206000500_publication_review_credentials_coi.sql`
- `supabase/rollback/20261206000500_publication_review_credentials_coi.sql`
- `src/app/publications/owner-reviewers.tsx`
- `src/app/publications/publications-page.tsx`
- `src/lib/shared/publications.ts`
- `src/lib/supabase/database.types.ts`

## التحقق
- ✅ `npm run lint`
- ✅ `npm run build` — 36 صفحة ثابتة.
- ✅ فحص صياغة SQL عبر `pglast`.
- ⚠️ الترحيل **لم يُطبق** على مشروع Supabase بعد؛ يجب تطبيقه قبل دمج الواجهة إلى `next`.

## التالي
3F: مواعيد التحكيم والتمديد وإعادة الإسناد.
