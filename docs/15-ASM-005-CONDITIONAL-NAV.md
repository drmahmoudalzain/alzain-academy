# ASM-005 — أزرار وبطاقات شرطية + حماية المسارات

- **الحالة:** ✅ مكتمل (واجهة فقط، بلا تغيير على قاعدة البيانات).
- **الاعتماد:** ASM-002 (`track`/`level`) وASM-004 (حراس RPCs).

## ما تم

1. **مساعد المسارات:** `src/lib/auth/track.ts`
   - `isBachelorTrack`: `bachelor` / `bachelor_m` / `bachelor_f`.
   - `isOtherTrack`: `equiv` / `external` / `grad`.
   - `trackAudience`: يعيد `bachelor` أو `other` أو `null`.

2. **تصفية التنقل حسب المسار:** `src/components/layout/app-shell.tsx`
   - إضافة `audience` إلى `NavItem`.
   - `AppShell` يفلتر أقسام/عناصر التنقل قبل تمريرها إلى `Sidebar` و`BottomNav`.
   - الطالب البكالوريوس يرى «الاختبارات» فقط، وطالب المسارات الأخرى يرى «الواجبات» فقط.

3. **روابط الطالب:** `src/lib/portals.ts`
   - «الاختبارات» → `/student/exams` مع `audience='bachelor'`.
   - «الواجبات» → `/student/assignments` مع `audience='other'`.

4. **لوحة تحكم الطالب:** `src/app/student/student-dashboard.tsx`
   - بطاقات «إجراءات سريعة» تُفلتر حسب المسار.
   - «الاختبارات» و«الواجبات» أصبحتا رابطين مباشرين بدل «قريبًا».
   - بقية الإجراءات تبقى placeholders.

5. **حماية المسارات:** `src/components/auth/track-guard.tsx`
   - `/student/exams` محمي بـ`TrackGuard audience="bachelor"`.
   - `/student/assignments` محمي بـ`TrackGuard audience="other"`.
   - الرابط المباشر يعرض رسالة واضحة بدل المحتوى غير المصرح.

## التحقق

- ✅ `npm run check` (`eslint` + `next build`).
- ✅ 36 صفحة ثابتة.
- ⚠️ لم يُجرَ اختبار حي بحساب طالب فعلي (يتولاه المالك)؛ الفحص برمجي فقط.

## ملاحظات

- لا تغيير على قاعدة البيانات أو RPCs.
- الحماية النهائية موجودة أيضًا في DB عبر ASM-004، وليست واجهة فقط.
- التالي: ASM-006 — RPCs إنشاء/إعدادات/نشر/حذف التقييم.
