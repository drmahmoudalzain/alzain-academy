# ASM-020 — اقتراحات تصحيح مقالي

- **الحالة:** ✅ مكتمل (مع تحفظ: مفتاح المزود غير مُعدّ بعد).
- **الاعتماد:** ASM-018.

## 1) الحصص وسياق المراجعة

`supabase/migrations/20261205001600_asm020_ai_essay_review.sql`:

- توسيع `ai_generation_usage` بـ`kind` (`questions` / `essay_review`) و`question_id`.
- حصة مستقلة لاقتراحات التصحيح: **30 اقتراحًا يوميًا** لكل أستاذ.
- `ai_essay_review_context(attempt_id, question_id)`:
  - يتحقق من الأستاذ والمحاولة المسلّمة والسؤال المقالي.
  - يعيد نص السؤال، إجابة الطالب، الدرجة القصوى، المقرر، والاختبار.
- `ai_essay_review_quota` و`ai_essay_review_record`:
  - منع التجاوز بـ`quota_exceeded`.
  - حصة التوليد (`questions`) لا تتأثر.

## 2) Edge Function

`supabase/functions/ai-suggest-essay-grade/index.ts` — منشورة على الإنتاج.

- تقرأ المفتاح `GEMINI_API_KEY` / `AI_API_KEY`، و`AI_MODEL`.
- تقيّد التكلفة:
  - `maxOutputTokens = 512`.
  - `temperature = 0.2`.
  - 30 اقتراحًا يوميًا كحد أقصى.
- تعيد JSON:
  ```json
  { "points": 12.5, "feedback": "…", "confidence": "medium" }
  ```
- **لا تكتب أي درجة**؛ الاقتراح فقط.

## 3) الواجهة

في نافذة تصحيح المقالي (`/teacher/grading`):

- زر **«اقتراح AI»** لكل سؤال مقالي.
- يعرض الدرجة المقترحة، الملاحظة، ومستوى الثقة.
- أزرار:
  - **استخدام الاقتراح** ⇒ يملأ حقلي الدرجة والملاحظة فقط.
  - **تجاهل**.
- لا تُحفظ الدرجة إلا بضغط **«حفظ التصحيح»** عبر `teacher_grade_essay`.
- عرض الحصة المتبقية اليوم.

## 4) التحقق

- ✅ `supabase db push --remote`.
- ✅ نشر الدالة `ai-suggest-essay-grade`.
- ✅ اختبار DB `supabase/tests/asm020_acceptance.sql`:
  - سياق السؤال والإجابة.
  - رفض المحاولة غير المسلّمة.
  - رفض السؤال غير المقالي.
  - حصة 30، تسجيل، استنفاد، `quota_exceeded`.
  - حصة توليد الأسئلة مستقلة.
  - حارس الأستاذ.
  - rollback بلا بقايا.
- ✅ `npm run check` — 39 صفحة.
- ⚠️ لم يُجرَّ استدعاء مزود حقيقي لعدم إعداد المفتاح.

## 5) التفعيل

```bash
supabase secrets set GEMINI_API_KEY=...
# اختياري
supabase secrets set AI_MODEL=gemini-1.5-flash
```

بدون المفتاح تعيد الدالة `ai_not_configured` والواجهة تعرض رسالة واضحة.

## 6) ملاحظات

- الاقتراح لا يُعتمد آليًا ولا يُسجّل في `exam_answers` إلا بقرار الأستاذ.
- الحصة تُسجّل عند إرجاع اقتراح صالح.
- التكلفة محدودة بعدد الاقتراحات وطول الإخراج؛ راقب استهلاك المزود.
