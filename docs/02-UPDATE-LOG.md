# سجل التحديثات

> يُحدّث هذا الملف مع كل تغيير مؤثر.  
> لا تحذف الإدخالات القديمة.

## 2026-12-10

### النشر العلمي 3F–3H
- إعادة بناء عمل المهل والتذكيرات والتقارير فوق آخر حالة في `next`.
- مهلة إسناد افتراضية 30 يومًا عبر `management_assign_publication_reviewers_v2`.
- تمديد مهل التحكيم وإعادة إسناد المحكّمين وفتح جولات جديدة.
- إشعارات الإسناد وتذكيرات المواعيد مع سجل منع التكرار.
- تقارير النشر وأداء المحكّمين.
- إضافة 3 ترحيلات و3 ملفات rollback.
- التحقق: `npm run lint` و`npm run build` وفحص SQL عبر `pglast`.
- ✅ طُبّقت الترحيلات الثلاثة على مشروع Supabase الإنتاجي `nsgahdnxpgctkljeusnp` في 2026-12-10،
  وتأكد وجود الدوال والجداول والصلاحيات بتجربة استدعاء فعلية.
- ملاحظة: مهام 3E (المؤهلات والتعارضات) منفّذة مسبقًا في `next` ولا يعيدها هذا الفرع.

## 2026-12-03

### تأسيس المشروع
- إنشاء مشروع Next.js 16.4.6 في `alzain-academy-next`.
- React 19 + TypeScript + Tailwind v4 + Lucide.
- إعداد Inter وIBM Plex Sans Arabic.
- RTL وهوية أكاديمية آل الزين.

### النشر
- تفعيل `output: "export"`.
- إعداد `firebase.json` لمجلد `out`.
- إنشاء Firebase Site باسم `alzain-academy` داخل مشروع `alzain-digital-platform`.
- ربط Target `academy` في `.firebaserc`.
- نشر نسخة المعاينة بنجاح:
  https://alzain-academy.web.app
- إضافة سكربتات `check` و`deploy` و`preview`.

### الأرشيف
- نسخ المشروع القديم إلى `alzain-academy-archive-2026-12-03`.
- الأرشيف مأخوذ من `origin/main` عند commit `c43f90a`.
- أُضيف لاحقًا على `main` commit `eda060c` لملف CI فقط.
- استثناء `node_modules` و`dist`.
- استثناء `تصور الاكاديمية.docx` من الأرشيف.

### القرارات
- Supabase هو الخادم الخلفي.
- Firebase للاستضافة فقط.
- لا نسخ لبيانات منصة الزين.
- نقل الميزات عبر migrations وRPCs وEdge Functions.

### التوثيق
- إنشاء دليل المساعدين.
- إنشاء تحليل الفجوة.
- إنشاء نظام المهام بثلاث حالات.

### تعديلات خطة التنفيذ
- اعتماد قاعدة بيانات الأكاديمية الحالية للتطوير بدون Staging.
- إزالة اختبارات القبول اليدوية/الحية من مهام المساعدين.
- الاكتفاء بالتحقق البرمجي: `npm run lint` و`npm run build`.
- تقسيم المهام إلى وحدات 10–30 دقيقة.
- إضافة ENV-001 وUX-001 وROUTE-001 وDEP-001.
- قفل ملفات المهام والإعدادات على المالك.
- إضافة `docs/tasks/proposals.md` لمقترحات المساعدين فقط.
- تجهيز Firebase Site ونشره على https://alzain-academy.web.app.
- إضافة GitHub Actions:
  - Preview تلقائي لكل Pull Request إلى `next`.
  - Production يدوي فقط.
- إعداد Service Account وسر GitHub باسم `FIREBASE_SERVICE_ACCOUNT_ALZAIN_DIGITAL_PLATFORM`.
- اختبار Production workflow بنجاح (run 47040666111).
- توثيق النشر في `docs/03-DEPLOYMENT.md`.
- إلزام المساعدين بفرع مستقل وPR، ومنع تعديل Workflows أو Secrets.
- السماح للمساعد بالنشر إلى Firebase بعد نجاح `npm run check`.
