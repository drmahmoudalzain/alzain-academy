# Al-Zain Academy — دليل المساعدين

> اقرأ هذا الملف قبل أي عمل.  
> آخر تحديث: 2026-12-03  
> المشروع الجديد: `alzain-academy-next`  
> الأرشيف: `alzain-academy-archive`  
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
2. المشروع القديم يُحفظ في `alzain-academy-archive` ولا يُعدّل.
3. قاعدة بيانات الأكاديمية الحالية على Supabase هي المرجع.
4. لا ننسخ بيانات منصة الزين الرقمية إلى الأكاديمية.
5. ننقل الميزات والأنماط الأمنية عبر migrations وRPCs وEdge Functions.
6. Firebase للاستضافة فقط، وليس قاعدة بيانات.
7. لا نضع `service_role` أو أي مفتاح سري في الواجهة.
8. لا نشر إلى الإنتاج إلا بموافقة المالك.
9. الهوية البصرية: كحلي/ذهبي، RTL، mobile-first.
10. أي تعديل على قاعدة البيانات يكون عبر migration فقط.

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
3. انقل المهمة من `planned.md` إلى `in-progress.md` قبل البدء.
4. اكتب اسمك، التاريخ، والفرع.
5. نفّذ المهمة فقط، دون تغييرات جانبية غير مطلوبة.
6. شغّل التحقق:
   ```bash
   npm run lint
   npm run build
   ```
7. انقل المهمة إلى `completed.md` مع:
   - تاريخ الإنجاز.
   - رابط commit أو PR.
   - دليل التحقق.
8. افتح Pull Request أو ادفع إلى الفرع المتفق عليه.
9. لا تدمج إلى `main` دون مراجعة.

## 5. قواعد منع الالتباس

- لا تعمل على أكثر من مهمة في نفس الوقت.
- لا تكرر مهمة موجودة في `in-progress.md`.
- لا تعدّل تعريف المهمة أو معايير القبول لتسهيل إنجازها.
- لا تنشئ ميزة غير موجودة في المهام.
- لا تلمس `alzain-academy-archive`.
- لا تنقل بيانات من منصة الزين.
- لا تغيّر schema الإنتاج مباشرة.
- لا تنشر على Firebase دون موافقة.
- إذا وجدت تعارضًا أو غموضًا، توقف واسأل المالك.
- أي قرار جديد يُوثّق في `docs/01-FEATURE-GAP.md` أو `docs/tasks/`.

## 6. أرشفة المشروع القديم

إذا كان لديك نسخة من المشروع القديم:

1. لا تحذفها.
2. احفظها باسم واضح، مثل:
   - `alzain-academy-archive`
   - أو ملف ZIP بتاريخ الإصدار.
3. لا تعدّل الأرشيف.
4. استخدم المشروع الجديد `alzain-academy-next` فقط.

الأرشيف الرسمي الحالي:

```text
D:\Projects\alzain-academy-archive
```

## 7. تحديثات المشروع

### 2026-12-03
- إنشاء مشروع Next.js الجديد.
- تفعيل static export وFirebase config.
- أرشفة المشروع القديم.
- اعتماد Supabase كخادم خلفي.
- إنشاء ملفات التوثيق وإدارة المهام.

## 8. روابط داخلية

- تصنيف الميزات: `docs/01-FEATURE-GAP.md`
- سجل التحديثات: `docs/02-UPDATE-LOG.md`
- خطة المهام: `docs/tasks/planned.md`
- المهام الجارية: `docs/tasks/in-progress.md`
- المكتملة: `docs/tasks/completed.md`
- تعليمات المهام: `docs/tasks/README.md`

## 9. قاعدة ذهبية

> إذا لم تجد المهمة في `planned.md`، فلا تنفّذها.  
> وإذا كانت في `in-progress.md` لشخص آخر، فلا تلمسها.
