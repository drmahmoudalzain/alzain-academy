# ASM-003 — تطبيق migration توسيع `exams`

- **الملف:** `supabase/migrations/20261205000100_asm003_assessment_scope.sql`
- **التراجع:** `supabase/rollback/20261205000100_asm003_assessment_scope.sql`
- **الحالة:** جاهز للتطبيق بواسطة المالك بعد الاستعلام المسبق.

## ما يغيّره

- يضيف `exams.audience` (`bachelor` / `other`) و`exams.target_points`.
- يحوّل تقييمات مقررات `equiv`/`external`/`grad` إلى `exam_kind='assignment'` و`target_points=30`.
- يضيف trigger يمنع:
  - تقييم `audience='bachelor'` على مقرر غير بكالوريوس.
  - تقييم `audience='other'` على مقرر بكالوريوس.
- لا يحذف بيانات.

## 1) استعلام التحقق المسبق

نفّذ هذا أولًا وأرسل النتيجة:

```sql
select
  c.track,
  e.exam_kind,
  count(*) as exams
from public.exams e
join public.courses c on c.id = e.course_id
group by 1, 2
order by 1, 2;
```

إذا ظهرت تقييمات على مسارات أخرى (`equiv`/`external`/`grad`)، فسيتم تحويلها إلى واجبات 30 نقطة. راجع العدد قبل المتابعة.

## 2) التطبيق

1. خذ نسخة احتياطية.
2. افتح Supabase SQL Editor.
3. نفّذ محتوى:
   ```
   supabase/migrations/20261205000100_asm003_assessment_scope.sql
   ```
4. المتوقع: `Success. No rows returned`.

## 3) التحقق

```sql
select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name = 'exams'
  and column_name in ('audience', 'target_points')
order by column_name;
```

```sql
select
  audience,
  exam_kind,
  target_points,
  is_published,
  count(*) as exams
from public.exams
group by 1, 2, 3, 4
order by 1, 2, 3, 4;
```

```sql
select tgname
from pg_trigger
where tgname = 'trg_exams_audience_course';
```

يجب أن يظهر trigger واحد، وأن تكون كل تقييمات `audience='other'` من نوع `assignment` و`target_points=30`.

## 4) التراجع

نفّذ `supabase/rollback/20261205000100_asm003_assessment_scope.sql` لإزالة الحقول والtrigger. **سيحذف** `audience` و`target_points`، لذا استخدمه فقط عند الحاجة.

## ملاحظات

- الملف يستخدم `begin/commit`.
- لا يُطبّق على الإنتاج قبل تأكيد استعلام التحقق المسبق.
- بعد التطبيق، ننتقل إلى ASM-004 (حراس RPCs).
