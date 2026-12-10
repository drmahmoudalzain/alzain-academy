# النشر العلمي 3H — تقارير وإحصاءات النشر

- **التاريخ:** 2026-12-10
- **الحالة:** ✅ مكتمل برمجيًا — الترحيل بانتظار التطبيق.
- **الفرع:** `feat/publications-3e-3h`

## ما تم

### 1) RPC الإحصاءات
`management_publication_statistics()` تعيد للمالك:

- إجمالي الأبحاث.
- المقدّمة، قيد التحكيم، التعديلات، المقبولة، المنشورة، المرفوضة.
- المهام المتأخرة والقريبة من الموعد.
- متوسط زمن التحكيم بالأيام.
- متوسط زمن النشر من التقديم إلى النشر.
- معدل القبول من الأبحاث المحسومة.
- أداء كل محكّم: عدد المهام، المكتملة، متوسط الدرجة، الالتزام بالموعد، المتأخرة.
- حركة آخر 6 أشهر: المقدّم والمنشور.

### 2) واجهة التقارير
- تبويب فرعي **«التقارير»** داخل تبويب المالك في `/publications`.
- بطاقات إحصائية سريعة.
- جدول أداء المحكّمين متجاوب على الجوال.
- بطاقات حركة آخر 6 أشهر.
- زر إرسال التذكيرات (3G).

## الملفات
- `supabase/migrations/20261210000300_publication_statistics.sql`
- `supabase/rollback/20261210000300_publication_statistics.sql`
- `src/app/publications/owner-reports.tsx`
- `src/app/publications/publications-page.tsx`
- `src/lib/shared/publications.ts`
- `src/lib/supabase/database.types.ts`

## التحقق
- ✅ `npm run lint`
- ✅ `npm run build`
- ✅ فحص صياغة SQL عبر `pglast`.
- ✅ **طُبّق الترحيل على مشروع Supabase الإنتاجي** `nsgahdnxpgctkljeusnp` في 2026-12-10.
  - `management_publication_statistics()` موجودة، `authenticated` ينفّذها، و`anon` ممنوع.
  - تجربة استدعاء فعلية للمالك أعادت `{"ok": true}` مع كل الحقول المطلوبة
    (`total`, `overdue`, `due_soon`, `avg_review_days`, `acceptance_rate`, `reviewers`, `monthly`).

## ملاحظات
- الإحصاءات قراءة فقط، ولا تكشف بيانات التحكيم السري للمؤلفين.
- يمكن إضافة تصدير CSV لاحقًا كمهمة مستقلة.
