# ASM-018 — تدقيق RLS/الأمان + اختبارات قبول + rollout

- **الحالة:** ✅ مكتمل.
- **الاعتماد:** ASM-017.

## 1) نتائج تدقيق RLS

| الجدول | الصلاحية لـ`authenticated` | السياسة |
|---|---|---|
| `exams` | SELECT فقط | المالك/المساعد/أستاذ المقرر، أو طالب مسجّل نشط لاختبار **منشور** ضمن **مساره ومستواه** |
| `exam_attempts` | SELECT فقط | صاحب المحاولة، المالك/المساعد، أو أستاذ المقرر |
| `exam_answers` | SELECT فقط | صاحب المحاولة، المالك/المساعد، أو أستاذ المقرر |
| `exam_questions` | **لا يوجد SELECT** | تُقرأ فقط عبر RPCs الآمنة |
| `points_ledger` | SELECT فقط | صاحب النقاط، المالك/المساعد، أو أستاذ المقرر |
| `courses` | SELECT فقط | المالك/المساعد/أستاذ المقرر/الطالب المسجّل |
| `enrollments` | SELECT فقط | الطالب نفسه، المالك/المساعد، أو أستاذ المقرر |
| `users` | SELECT فقط | المستخدم نفسه، المالك/المساعد، أو أستاذ طلاب مقرراته |

**ملاحظة:** لا توجد صلاحيات كتابة مباشرة لـ`authenticated` على جداول التقييمات؛ كل الكتابة عبر RPCs `security definer` مع تحقق صريح.

## 2) صلاحيات الدوال

- كل دوال التقييم ممنوحة إلى `authenticated` فقط، مع `revoke` من `public` و`anon`.
- دوال الأستاذ/المالك تتحقق من `can_manage_course` أو `is_owner`.
- دوال الطالب تتحقق من الجلسة والمسار والمستوى والملكية.

## 3) التقوية المطبقة

### 20261205001300 — سياسة `exams_select`

- الطالب لا يرى الاختبارات **المسودة**.
- لا يرى اختبارات مسار آخر ولا مستوى آخر.
- البكالوريوس المشترك (`bachelor`) متاح لمساري الذكور والإناث.

### 20261205001400 — فرض المسار

- `student_exam_take` و`student_exams`:
  - `bachelor_m` يرى `bachelor` + `bachelor_m` فقط.
  - `bachelor_f` يرى `bachelor` + `bachelor_f` فقط.
  - لا وصول لاختبار مستوى آخر.
- دوال الواجبات (`take`, `quizzes`, `save_answer`, `quiz_submit`):
  - تطابق تام بين مسار الطالب ومسار المقرر (`equiv`/`external`/`grad`).

> هذه التقوية **forward-only** ولا يوجد لها rollback تلقائي؛ إرجاعها يعيد فتح وصول عابر للمسارات. الرجوع الكامل يتم من نسخة احتياطية.

## 4) اختبارات القبول

الملف: `supabase/tests/asm018_acceptance.sql`

يشغّل داخل transaction وينتهي بـ`rollback`. يغطي:

- طالب `bachelor_f` يرى اختباره المنشور فقط.
- إخفاء مسودة الاختبار عبر RLS المباشر.
- إخفاء اختبار `bachelor_m` وآخر `equiv` عن طالب `bachelor_f`.
- منع الطالب من `assessment_create` و`owner_assessment_overview`.
- منع أستاذ آخر (غير مالك) من إنشاء تقييم أو قراءة تقرير المالك.
- منع جلسة مجهولة من `student_exams`.
- طالب `equiv`:
  - لا يرى واجبات `grad`.
  - لا يبدأ واجب `grad`.
  - يبدأ واجب `equiv` بنجاح.

**النتيجة:** ✅ كل الفحوص نجحت.

## 5) النسخ الاحتياطي قبل النشر

قبل أي rollout على الإنتاج:

1. خذ نسخة من لوحة Supabase: **Database → Backups → Create backup**.
2. أو استخدم `pg_dump` عبر connection string:
   ```bash
   pg_dump "$DATABASE_URL" --schema=public --no-owner --no-privileges -f backup_before_asm018.sql
   ```
3. سجّل آخر migration مطبّق:
   ```bash
   supabase migration list --linked
   ```
4. تحقق من أن كل ملفات `supabase/rollback/` موجودة قبل النشر.

## 6) خطوات النشر

```bash
supabase db push --remote --yes --include-all
supabase db query --remote --yes --file supabase/tests/asm018_acceptance.sql
npm run check
```

ثم فحص يدوي سريع (المالك):

- `/owner/assessments` مع فلاتر المسار/المستوى.
- `/teacher/exams` و`/teacher/grading`.
- `/student/exams` لمستخدم بكالوريوس.
- `/student/assignments` لمستخدم مسار آخر.

## 7) التراجع

| الحالة | الإجراء |
|---|---|
| مشكلة في سياسة `exams_select` فقط | `supabase/rollback/20261205001300_asm018_security_hardening.sql` (يعيد السياسة الأوسع — غير مستحسن) |
| مشكلة في فرض المسار | لا rollback تلقائي؛ استعد نسخة ما قبل ASM-018 |
| تراجع كامل | استعادة backup ثم `supabase migration repair` وفق سجل النسخة |

الترتيب العام للتراجع العكسي عند الحاجة:

`01400` (يدوي/نسخة) ← `01300` ← `01200` ← `01100` ← `01000` ← `00900` ← `00800` ← `00700` ← `00600` ← `00500`.

## 8) مخاطر وملاحظات

- لا اختبار حي متعدد الحسابات بعد؛ المالك يتولاه.
- يجب **Revoke** أي Access Token قديم نُشر سابقًا من إعدادات Supabase.
- مراقبة `audit_logs` بعد النشر للعمليات `assessment_*` و`teacher_grade_essay`.
- لا توجد صلاحيات كتابة مباشرة على جداول التقييمات؛ أي محاولة كتابة من المتصفح تفشل.
