# النشر وGitHub Actions

## المبدأ

- كل مساعد يعمل على فرع مستقل.
- يفتح Pull Request إلى `next`.
- GitHub ينشئ **Firebase Preview URL** تلقائيًا لكل PR.
- الدمج في `next` **لا ينشر** الموقع المباشر تلقائيًا.
- النشر المباشر يدوي، ويمكن للمالك أو المساعد تشغيله بعد نجاح `npm run check`.

## الموقع المباشر

```text
https://alzain-academy.web.app
```

- Firebase Project: `alzain-digital-platform`
- Site: `alzain-academy`
- Target: `academy`

## الأسرار المطلوبة في GitHub

أضف Secret واحدًا باسم:

```text
FIREBASE_SERVICE_ACCOUNT_ALZAIN_DIGITAL_PLATFORM
```

قيمته: محتوى JSON لحساب خدمة لديه صلاحية Firebase Hosting Admin.

الخطوات:

1. افتح Google Cloud Console للمشروع `alzain-digital-platform`.
2. IAM & Admin → Service Accounts.
3. أنشئ حساب خدمة باسم `github-actions-hosting`.
4. أعطه دور:
   - `Firebase Hosting Admin`
5. أنشئ مفتاح JSON ونزّله.
6. في GitHub:
   - Settings → Secrets and variables → Actions → New repository secret.
   - الاسم: `FIREBASE_SERVICE_ACCOUNT_ALZAIN_DIGITAL_PLATFORM`
   - القيمة: محتوى ملف JSON.
7. لا ترفع ملف JSON إلى المستودع.

بديل عبر CLI إذا كان الملف محليًا:

```bash
gh secret set FIREBASE_SERVICE_ACCOUNT_ALZAIN_DIGITAL_PLATFORM < service-account.json
```

## Preview تلقائي

Workflow:

```text
.github/workflows/firebase-preview.yml
```

يعمل عند فتح أو تحديث Pull Request إلى `next`.

يقوم بـ:
- `npm ci`
- `npm run lint`
- `npm run build`
- نشر قناة معاينة باسم `pr-<number>` لمدة 7 أيام.
- إضافة رابط المعاينة إلى PR.

## النشر المباشر

Workflow:

```text
.github/workflows/firebase-production.yml
```

يدوي فقط:
- Actions → Firebase Production → Run workflow.
- اختر الفرع `next`.
- اكتب `deploy` في حقل التأكيد.
- ثم Run.

ملاحظة: الملف موجود على `main` أيضًا ليظهر زر التشغيل اليدوي، لكنه لا يعمل إلا عند اختيار فرع `next`.

لا يوجد نشر تلقائي عند الدفع إلى `next`.

## قواعد المساعدين

- لا تعدّل ملفات `.github/workflows/`.
- لا تنشئ أو تعدّل Secrets.
- يمكنك النشر إلى Firebase بعد نجاح `npm run check`.
- سجّل رابط النشر في تقرير المهمة.
- لا تدفع مباشرة إلى `next`؛ استخدم فرعًا وPR.
- إذا احتجت تغييرًا في النشر، اكتب مقترحًا في `docs/tasks/proposals.md`.

## التحقق

```bash
npm run check
```

هذا يشغّل:
- `npm run lint`
- `npm run build`
