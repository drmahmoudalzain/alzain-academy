# Al-Zain Academy — دليل المساعدين

> اقرأ هذا الملف قبل أي عمل.  
> آخر تحديث: 2026-12-03  
> المشروع الجديد: `alzain-academy-next`  
> الأرشيف: `alzain-academy-archive-2026-12-03`
> المستودع: `https://github.com/drmahmoudalzain/alzain-academy`  
> الفرع الرسمي الجديد: `next`  
> الفرع القديم/المنشور: `main`

## 1. الهدف

بناء الواجهة الجديدة لأكاديمية آل الزين باستخدام:

- Next.js 16.4.6 — App Router
- React 19
- TypeScript
- Tailwind CSS v4
- Lucide React
- Inter + IBM Plex Sans Arabic
- Supabase — Auth + PostgreSQL + RLS + RPCs + Storage + Edge Functions
- Firebase Hosting — نشر الواجهة الثابتة

الهدف ليس إعادة اختراع المنصة، بل نقل تجربة **منصة الزين الرقمية** ثم تكييفها مع قواعد وبيانات الأكاديمية.

## 2. قرارات معتمدة

1. الواجهة الجديدة تُبنى في مشروع Next.js منفصل.
2. المشروع القديم يُحفظ في `alzain-academy-archive-2026-12-03` ولا يُعدّل.
3. نستخدم قاعدة بيانات الأكاديمية الحالية نفسها في التطوير. لا ننشئ Staging ولا ننسخ قاعدة الإنتاج.
4. لا ننسخ بيانات منصة الزين الرقمية إلى الأكاديمية.
5. ننقل الميزات والأنماط الأمنية عبر migrations وRPCs وEdge Functions.
6. Firebase للاستضافة فقط، وليس قاعدة بيانات.
   - المشروع: `alzain-digital-platform`
   - الموقع: `alzain-academy`
   - الرابط: https://alzain-academy.web.app
   - Target: `academy`
7. لا نضع `service_role` أو أي مفتاح سري في الواجهة.
8. النشر إلى Firebase **مسموح للمساعد** بعد نجاح `npm run check`.
9. الهوية البصرية: كحلي/ذهبي، RTL، mobile-first.
10. أي تعديل على قاعدة البيانات يكون عبر migration فقط.
11. إعدادات Firebase والبيئة مملوكة للمالك؛ لا يعدّلها المساعد.
12. ملف `.env` المرفوع يحتوي فقط على `NEXT_PUBLIC_SUPABASE_URL` و`NEXT_PUBLIC_SUPABASE_ANON_KEY`، ولا يحتوي `service_role`. لا تعدّله.

## 3. قبل أن تبدأ

نفّذ دائمًا:

```bash
git pull origin next
npm install
```

ثم اقرأ بالترتيب:

1. `docs/00-ASSISTANT-HANDOFF.md` — هذا الملف.
2. `docs/01-FEATURE-GAP.md` — تصنيف الميزات والقرارات.
3. `docs/02-UPDATE-LOG.md` — آخر التحديثات.
4. `docs/tasks/planned.md` — المهام المتاحة.
5. `docs/tasks/in-progress.md` — المهام الجارية.
6. `docs/tasks/completed.md` — ما تم إنجازه.

## 4. طريقة العمل الإلزامية

1. اختر مهمة واحدة فقط من `docs/tasks/planned.md`.
2. لا تبدأ مهمة غير مكتوبة أو غير مسندة إليك.
3. أي مهمة يجب أن تُنجز خلال **10–30 دقيقة كحد أقصى**. إذا تجاوزت ذلك، توقف وافتح مهمة فرعية.
4. انقل المهمة من `planned.md` إلى `in-progress.md` قبل البدء.
5. اكتب اسمك، التاريخ، والفرع.
6. نفّذ المهمة فقط، دون تغييرات جانبية غير مطلوبة.
7. شغّل التحقق البرمجي فقط:
   ```bash
   npm run lint
   npm run build
   ```
   لا يوجد اختبار حي أو يدوي ضمن مهام المساعد. المالك هو من يجري اختبار القبول النهائي.
8. انقل المهمة إلى `completed.md` مع:
   - تاريخ الإنجاز.
   - رابط commit أو PR.
   - دليل التحقق البرمجي.
9. اعمل على فرع مستقل `feat/...` أو `fix/...` ثم افتح Pull Request إلى `next`.
10. لا تدفع مباشرة إلى `next` ولا إلى `main`.
11. إنشاء Preview تلقائي يتم عبر GitHub Actions. ويمكنك النشر إلى Firebase بعد نجاح `npm run check`.
12. لا تدمج إلى `main` دون مراجعة.

## 5. قواعد منع الالتباس

- لا تعمل على أكثر من مهمة في نفس الوقت.
- لا تكرر مهمة موجودة في `in-progress.md`.
- لا تعدّل تعريف المهمة أو معايير القبول لتسهيل إنجازها.
- **ممنوع إضافة مهمة إلى `planned.md` أو تعديلها.** أي مهمة جديدة تُكتب في `docs/tasks/proposals.md` فقط.
- لا تنفّذ أي مهمة من `proposals.md` قبل أن يعتمدها المالك وينقلها إلى `planned.md`.
- لا تنشئ ميزة غير موجودة في المهام.
- لا تلمس `alzain-academy-archive-2026-12-03`.
- لا تنقل بيانات من منصة الزين.
- لا تغيّر schema الإنتاج مباشرة.
- النشر إلى Firebase مسموح بعد نجاح `npm run check`، مع تسجيل الرابط في التقرير.
- لا تنفّذ اختبارات قبول يدوية أو حية؛ المالك يتولاها.
- لا تنشئ قاعدة Staging ولا تنسخ بيانات الإنتاج.
- إذا وجدت تعارضًا أو غموضًا، توقف واسأل المالك.
- أي قرار جديد يُوثّق في `docs/01-FEATURE-GAP.md` أو `docs/tasks/`.

## 6. أرشفة المشروع القديم

إذا كان لديك نسخة من المشروع القديم:

1. لا تحذفها.
2. احفظها باسم واضح:
   - `alzain-academy-archive-YYYY-MM-DD`
   - أو ملف ZIP بتاريخ الإصدار.
3. لا تعدّل الأرشيف.
4. استخدم المشروع الجديد `alzain-academy-next` فقط.
5. يجب أن يكون الأرشيف مأخوذًا من **آخر `origin/main`**، وليس من نسخة محلية متأخرة.
6. إذا كان الأرشيف الحالي متأخرًا، لا تعدّله؛ أنشئ أرشيفًا جديدًا بتاريخ مختلف أو باسم يحتوي commit.

الأرشيف الرسمي الحالي:

```text
D:\Projects\alzain-academy-archive-2026-12-03
```

مرجع الأرشيف:
- الفرع: `main`
- آخر commit للمصدر: `c43f90a`
- أُضيف بعده على `main` commit `eda060c` لملف GitHub Actions فقط، دون تغيير تطبيق الأكاديمية.
- ملف `تصور الاكاديمية.docx` مستثنى من النسخ لكنه متتبع في Git؛ سيظهر كـ `D` داخل الأرشيف، وهذا متوقع.
- لا ترفع الأرشيف إلى GitHub؛ قد يحتوي ملفات حساسة.

## 7. تحديثات المشروع

### 2026-12-03
- إنشاء مشروع Next.js الجديد.
- تفعيل static export وFirebase config.
- إنشاء Firebase Site باسم `alzain-academy` ونشره على:
  https://alzain-academy.web.app
- أرشفة المشروع القديم.
- اعتماد Supabase الحالي كخادم خلفي.
- إنشاء ملفات التوثيق وإدارة المهام.
- إضافة ملف المقترحات `docs/tasks/proposals.md`.

## 8. روابط داخلية

- تصنيف الميزات: `docs/01-FEATURE-GAP.md`
- سجل التحديثات: `docs/02-UPDATE-LOG.md`
- النشر وGitHub Actions: `docs/03-DEPLOYMENT.md`
- خطة المهام: `docs/tasks/planned.md`
- المهام الجارية: `docs/tasks/in-progress.md`
- المكتملة: `docs/tasks/completed.md`
- مقترحات المهام: `docs/tasks/proposals.md`
- تعليمات المهام: `docs/tasks/README.md`

## 9. قاعدة ذهبية

> إذا لم تجد المهمة في `planned.md`، فلا تنفّذها.  
> وإذا كانت في `in-progress.md` لشخص آخر، فلا تلمسها.
