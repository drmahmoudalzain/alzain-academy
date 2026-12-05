# إدارة الحذف الآمن للمستخدمين والموظفين والمقررات والمحاضرات

- **التاريخ:** 2026-12-05
- **الحالة:** ✅ مكتمل.
- **المبدأ:** أرشفة/تعطيل افتراضيًا، وحذف نهائي فقط عند عدم وجود ارتباطات.

## 1) المستخدمون والموظفون والطلاب

- مكوّن مشترك: `src/components/owner/delete-user-dialog.tsx`.
- يعرض فحص الارتباطات من `management_preflight_delete_user`:
  - التسجيلات، الدرجات، الحضور، النقاط، الإشعارات، المقررات، المؤلفات.
- يمنع الحذف عند وجود blockers.
- عند السماح:
  - يستدعي `owner-user-admin` بعملية `delete_user`.
  - يحذف حساب الدخول ثم الملف الشخصي.
  - يدعم إعادة المحاولة `retry_finalize`.
- أماكن الأزرار:
  - `/owner/users` — زر «حذف» لكل مستخدم.
  - `/owner/staff` — نافذة تفاصيل الموظف: تعطيل/تفعيل + حذف نهائي.
  - `/owner/students` — نافذة تفاصيل الطالب: حذف نهائي.
- خيارات بديلة عند وجود ارتباطات:
  - تعطيل الحساب.
  - الأرشفة الأكاديمية للطالب.

## 2) المقررات

- زر «حذف» في `/owner/courses`.
- `management_preflight_delete_course` يعيد الآن blockers عند وجود:
  - مقررات فرعية، محاضرات، اختبارات/واجبات، تسجيلات، تسليمات، نقاط، حضور.
- `management_delete_course` يرفض الحذف عند وجود blockers.
- الأرشفة/الاسترجاع تبقى الخيار الافتراضي.

## 3) المحاضرات

- زر «حذف» في `/owner/lectures`.
- `management_preflight_delete_lecture` يفحص:
  - سجلات الحضور.
  - الاختبارات المرتبطة.
- `management_delete_lecture` يرفض الحذف إذا وُجد أي ارتباط.
- المحاضرة الفارغة تُحذف نهائيًا.

## 4) الاختبارات والواجبات

- زر «حذف» في قائمة الاختبارات `/teacher/exams` و`/owner/exams`.
- `assessment_delete` يمنع الحذف إذا وُجدت محاولات.
- عند وجود محاولات: يُستخدم «إغلاق/إلغاء النشر» بدل الحذف.
- الواجبات: زر الحذف موجود مسبقًا في شاشة التأليف.

## 5) قاعدة البيانات

- `supabase/migrations/20261205001700_owner_delete_lecture_guard.sql`
- `supabase/migrations/20261205001800_owner_delete_course_guard.sql`
- `supabase/migrations/20261205001900_owner_delete_course_blockers.sql`
- أُضيف كود Edge Function `owner-user-admin` إلى المستودع للمرجعية.

## 6) التحقق

- ✅ `npm run check` — build ناجح.
- ✅ اختبار DB داخل transaction:
  - مستخدم فارغ: preflight بلا blockers، وحذف الملف الشخصي.
  - مقرر مرتبط بمحاضرة: preflight يعيد blocker، و`management_delete_course` يرفض.
  - محاضرة مرتبطة باختبار: preflight يعيد blocker، و`management_delete_lecture` يرفض.
  - اختبار له محاولة: `assessment_delete` يعيد `has_attempts`.
- ⚠️ يلزم اختبار واجهة حي سريع بعد النشر.
