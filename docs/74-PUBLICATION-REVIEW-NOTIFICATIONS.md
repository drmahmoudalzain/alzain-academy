# النشر العلمي 3G — إشعارات المحكّمين والتذكيرات

- **التاريخ:** 2026-12-10
- **الحالة:** ✅ مكتمل برمجيًا — الترحيل بانتظار التطبيق.
- **الفرع:** `feat/publications-3e-3h`

## ما تم

### 1) إشعار فوري عند الإسناد
- عند الإسناد عبر `management_assign_publication_reviewers_v2` تُنشأ رسالة
  لكل محكّم من نوع `publication`:
  - العنوان: «مهمة تحكيم جديدة».
  - النص: عنوان البحث والجولة.
  - الرابط: `/publications`.
- يظهر الإشعار في مركز الإشعارات ويخضع لتفضيلات نوع `publication`.

### 2) تذكيرات المواعيد
- RPC جديد: `management_send_publication_review_reminders()`.
- يرسل تذكيرًا لكل محكّم:
  - لم يسجل قراره.
  - موعده خلال 7 أيام أو متأخر.
- نوعان: `due_soon` و`overdue`.
- لا يُرسل التذكير نفسه مرتين في اليوم نفسه عبر جدول `publication_review_reminder_log`.

### 3) واجهة المالك
- زر **«إرسال التذكيرات»** داخل تبويب **«التقارير»**.
- يعرض عدد التذكيرات المرسلة أو رسالة بعدم وجود مستحقات.

## التشغيل الدوري (اختياري)
يمكن جدولة الدالة يوميًا عبر `pg_cron` بعد تطبيق الترحيل:

```sql
select cron.schedule(
  'publication-review-reminders',
  '0 7 * * *',
  $$select public.management_send_publication_review_reminders();$$
);
```

> الدالة تتحقق من صلاحية المالك عبر `current_user_id()`، لذا عند تشغيلها من
> cron قد تحتاج نسخة خدمية منفصلة. يمكن تشغيلها يدويًا من الواجهة في الوقت الحالي.

## الملفات
- `supabase/migrations/20261210000200_publication_review_notifications.sql`
- `supabase/rollback/20261210000200_publication_review_notifications.sql`
- `src/app/publications/owner-reports.tsx`
- `src/lib/shared/publications.ts`
- `src/lib/supabase/database.types.ts`

## التحقق
- ✅ `npm run lint`
- ✅ `npm run build`
- ✅ فحص صياغة SQL عبر `pglast`.
- ✅ **طُبّق الترحيل على مشروع Supabase الإنتاجي** `nsgahdnxpgctkljeusnp` في 2026-12-10.
  - الجدول `publication_review_reminder_log` موجود مع `row level security` مفعّل.
  - لا صلاحية `select` لـ`authenticated` على السجل (الدالة وحدها تكتب فيه)،
    و`anon` لا يستطيع تنفيذ `management_send_publication_review_reminders()`.
  - تجربة استدعاء فعلية للمالك داخل معاملة ثم rollback أعادت
    `{"ok": true, "data": {"sent": 0}}` دون كسر أي شيء.

## التالي
3H: تقارير وإحصاءات النشر.
