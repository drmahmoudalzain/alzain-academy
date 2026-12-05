# ASM-002 — تطبيق migration إظهار المسار والمستوى

- **الملف:** `supabase/migrations/20261205000000_asm002_profile_scope.sql`
- **التراجع:** `supabase/rollback/20261205000000_asm002_profile_scope.sql`
- **الحالة:** جاهز للتطبيق بواسطة المالك.

## ما يغيّره

يعيد تعريف `public.my_profile()` ليضيف عمود `track` إلى جانب `level`، دون تغيير أي عمود آخر أو أي سياسة RLS.

## خطوات التطبيق

1. خذ نسخة احتياطية من قاعدة البيانات.
2. افتح Supabase SQL Editor (أو `supabase db push` بعد ربط المشروع).
3. نفّذ محتوى `20261205000000_asm002_profile_scope.sql` كاملًا.
4. تحقق من توقيع الدالة:

```sql
select pg_get_function_result('public.my_profile()'::regprocedure);
```

يجب أن تظهر `track text` ضمن الناتج.

5. تحقق من الاستدعاء بجلسة مستخدم:

```sql
select * from public.my_profile();
```

يجب أن يعود `track` بالقيمة الفعلية (`bachelor_m` / `bachelor_f` / `equiv` / `external` / `grad`).

## التراجع

نفّذ `supabase/rollback/20261205000000_asm002_profile_scope.sql` لإعادة الدالة السابقة بدون `track`.

## ملاحظات

- لا تُطبّق على الإنتاج قبل التأكد من عدم وجود كائنات تعتمد على توقيع `my_profile` القديم.
- بعد التطبيق، تصبح `track` متاحة لـ`AuthProfile` في الواجهة، ويمكن البدء في ASM-003/ASM-005.
