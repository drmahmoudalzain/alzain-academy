# تدقيق RLS للجداول الأساسية

- **المهمة:** SEC-001
- **التاريخ:** 2026-12-04
- **النطاق:** مخطط `public` في قاعدة أكاديمية آل الزين الحالية، بالاعتماد على ملفات الترحيل النهائية `0001 → 0124` وعلى فحص قراءة حي بدور `anon`.
- **النتيجة العامة:** ✅ لا يوجد مسار وصول غير مصرح مباشر عبر `anon`، والكتابة المباشرة عبر `authenticated` محصورة في جداول محددة. توجد ملاحظات تحسين موثقة أدناه.

---

## 1) المنهجية

1. جرد كل الجداول المنشأة في ملفات الترحيل (`42` جدولًا).
2. التحقق من تفعيل `row level security` لكل جدول:
   - `0001_initial_schema.sql` يفعّلها ديناميكيًا لكل جداول `public` القائمة عبر `DO` block.
   - الجداول اللاحقة (`0007`, `0008`, `0100`, `0105`, `0107`, `0115`, `0123`, `0124`) تفعّلها صراحةً.
3. قراءة السياسات النهائية بعد كل `drop policy`/`create policy`، مع الانتباه إلى أن `0106`, `0110`, `0121`, `0124` تستبدل سياسات أوسع سابقة.
4. مراجعة المنح (`grant`/`revoke`) على الجداول والمخططات والدوال.
5. فحص حي بدور `anon` عبر PostgREST على 22 جدولًا أساسيًا: 21 منها أعادت `42501 permission denied` (لا توجد منح لـ`anon`)، و`credentials_vault` أعاد `404` (غير مكشوف عبر PostgREST في المخطط الحالي).
6. لم يُجرَ فحص `pg_policies` الحي لعدم توفر وصول إداري؛ المرجع هو ملفات الترحيل.

---

## 2) الحالة العامة

| البند | النتيجة |
|---|---|
| عدد الجداول في `public` | 42 |
| جداول مفعّل عليها RLS | 42 / 42 |
| منح `anon` على الجداول | لا شيء (`revoke all ... from anon`) |
| الكتابة المباشرة لـ`authenticated` | 4 عائلات سياسات فقط (مفضلة/قراءة إشعارات/إدارة مكتبة/تخزين) |
| جداول بلا سياسات = منع افتراضي | 13 جدولًا، تُدار عبر RPC أو `service_role` |
| جداول بقراءة واسعة للمستخدم النشط | 5 جداول (مكتبة + أعوام/فصول/سياسات أكاديمية) |

---

## 3) تصنيف الجداول حسب الوصول المباشر

### أ) قراءة صفّية مقيّدة بسياسة (24 جدولًا)

| الجدول | نطاق الصفوف النهائي |
|---|---|
| `users` | المستخدم نفسه، المالك، المساعد، أو أستاذ يرى طلابه |
| `courses` | المالك/المساعد، أستاذ المقرر، أو طالب مسجّل نشط |
| `enrollments` | الطالب نفسه، المالك/المساعد، أو أستاذ المقرر (`0110`) |
| `lectures` | المالك/المساعد، أستاذ المقرر، أو طالب مسجّل (`0121`)؛ القراءة المباشرة مسحوبة، والوصول عبر `lectures_public` |
| `files` | المالك/المساعد، الرافع، أستاذ المقرر، أو طالب مسجّل (`0121`) |
| `attendance` | الطالب نفسه، المالك/المساعد، أو أستاذ المحاضرة |
| `lecture_presence` | الطالب نفسه، المالك/المساعد، أو أستاذ المحاضرة (`0121`) |
| `questions` | المالك/المساعد، أستاذ المحاضرة، أو طالب مسجّل (`0121`)؛ القراءة المباشرة مسحوبة، والوصول عبر `questions_public` |
| `question_answers` | الطالب نفسه، المالك/المساعد، أو أستاذ المحاضرة |
| `exams` | المالك/المساعد، أستاذ المقرر، أو طالب مسجّل |
| `exam_attempts` | الطالب نفسه، المالك/المساعد، أو أستاذ المقرر |
| `exam_answers` | الطالب نفسه، المالك/المساعد، أو أستاذ المقرر |
| `assignments` | المالك/المساعد، أستاذ المقرر، أو طالب مسجّل |
| `submissions` | الطالب نفسه، المالك/المساعد، أو أستاذ المقرر |
| `notifications` | المالك/المساعد، `audience='all'`، المستخدم المستهدف، أو إشعار مقرر مرئي (`0106`) |
| `notification_reads` | المستخدم نفسه فقط |
| `ai_messages` | المستخدم نفسه فقط |
| `points_ledger` | المستخدم نفسه، المالك/المساعد، أو أستاذ المقرر |
| `archived_records` | المالك فقط |
| `chat_rooms` | المالك/المساعد، الغرفة العامة، أستاذ المقرر، أو طالب مسجّل |
| `chat_messages` | بحسب غرفة مقروءة للمستخدم |
| `publications` | القراءة المباشرة مسحوبة؛ الإدارة عبر دوال `management_*`، والمؤلف عبر `publications_author` (`0124`) |
| `publication_reviews` | المالك/المساعد، أو المحكّم نفسه (`0124`) |
| `library_favorites` | المستخدم نفسه فقط |

### ب) قراءة واسعة للمستخدم النشط (5 جداول)

| الجدول | السياسة |
|---|---|
| `library_sections` | `using (true)` + إدارة للمالك/المساعد |
| `library_items` | `using (true)` + إدارة للمالك/المساعد |
| `academic_years` | `using (true)` |
| `semesters` | `using (true)` |
| `academic_policies` | `using (true)` |

> هذه القراءة مقصودة للمستخدمين المسجّلين، لكنها لا تتحقق من `is_active_user()` (انظر F-01).

### ج) منع افتراضي — بلا سياسات مباشرة (13 جدولًا)

`settings`, `sessions`, `credentials_vault`, `exam_questions`, `ai_conversations`, `audit_logs`, `course_semester_results`, `graduation_approvals`, `login_attempts_log`, `publication_review_assignments`, `publication_review_decisions`, `publication_reviewer_credentials`, `user_notification_prefs`.

الوصول إليها عبر `security definer` RPC أو `service_role` فقط. أبرزها:
- `settings` يحتوي `ai_api_key`، والمنح المباشر مسحوب، و`ai_public_settings()` لا يعيد إلا المزوّد والموديل وحالة التفعيل.
- `publication_review_*` و`exam_questions` و`login_attempts_log` مسحوبة من `authenticated` وممنوحة لـ`service_role`.
- `ai_conversations` و`user_notification_prefs` مسحوبتان من `authenticated` وتُداران عبر دوال `ai_*` و`my_*`.

---

## 4) سطح الكتابة المباشرة (RLS)

| الجدول/الفضاء | العمليات | القيد |
|---|---|---|
| `library_favorites` | insert / delete | `user_id = current_user_id()` |
| `notification_reads` | insert / update / delete | `user_id = current_user_id()` |
| `library_sections` | insert / update / delete | المالك أو المساعد |
| `library_items` | insert / update / delete | المالك أو المساعد |
| `storage.objects` (bucket `library`) | read / insert / update / delete | قراءة لمستخدم نشط؛ كتابة للمالك/المساعد |

كل الكتابات الأخرى (المستخدمون، المقررات، المحاضرات، الاختبارات، النتائج، النشر العلمي، النقاط، الأرشيف…) تمر عبر دوال `security definer` وليست ممنوحة مباشرة لـ`authenticated`.

---

## 5) الواجهات (Views)

| View | النوع | التقييم |
|---|---|---|
| `lectures_public` | `security_invoker = true` | يرث RLS على `lectures`؛ آمن |
| `questions_public` | `security_invoker = true` | يرث RLS على `questions`؛ آمن |
| `settings_public` | `security_invoker = true` | يستثني `ai_api_key`، لكنه يعتمد على RLS لجدول `settings` بلا سياسات، لذا يعيد لا شيء للمستخدم العادي |
| `publications_author` | `security_invoker = false` | يعمل بصلاحية المالك لكنه يفلتر `author_id = current_user_id()`؛ آمن |

---

## 6) الملاحظات والتوصيات

### F-01 — سياسات `using (true)` لا تتطلب مستخدمًا نشطًا (متوسطة)

الجداول الخمسة في القسم (ب) متاحة لأي جلسة `authenticated` صالحة، حتى لو كان حساب قاعدة البيانات موقوفًا (`is_active = false`)، لأن السياسة لا تستدعي `public.is_active_user()`. يبقى الأثر محصورًا في بيانات وصفية (بدون ملفات المكتبة أو روابط موقعة)، وينتهي بانتهاء صلاحية JWT.

**توصية (تُطبّق في ترحيل قاعدة بيانات لاحق، لم تُنفّذ هنا):**

```sql
alter policy academic_years_select on public.academic_years
  using (public.is_active_user());
alter policy semesters_select on public.semesters
  using (public.is_active_user());
alter policy academic_policies_select on public.academic_policies
  using (public.is_active_user());
alter policy library_sections_select on public.library_sections
  using (public.is_active_user());
alter policy library_items_select on public.library_items
  using (public.is_active_user());
```

ويُستحسن إضافة `public.is_active_user()` إلى شرط `audience = 'all'` في سياسة `notifications`.

### F-02 — تخزين كلمات مرور بنص صريح في `credentials_vault` (عالية — خارج نطاق RLS)

الجدول محمي بـRLS بلا سياسات، لكنه يحتوي عمود `password_plain`. أي خطأ في دالة `security definer` أو تسريب نسخة احتياطية يعرّض كلمات المرور مباشرة.

**توصية:** إزالة العمود أو إفراغه بعد تدوير كلمات المرور، والاعتماد على Supabase Auth وحده. تحتاج مهمة قاعدة بيانات منفصلة.

### F-03 — تعريف المالك مرتبط بأول أستاذ (منخفضة)

`public.is_owner()` تعرّف المالك بأنه أصغر `id` بين الأساتذة. تعطيل هذا الحساب أو حذفه ينقل صلاحيات المالك ضمنيًا إلى أستاذ آخر.

**توصية:** عمود `is_owner` صريح أو دور `owner` في جدول المستخدمين، مع تحديث الدالة والسياسات.

### F-04 — RLS ليست الحد الوحيد للأمان (معلومات)

معظم العمليات الحساسة تمر عبر دوال `security definer`. سلامة هذه الدوال (التحقق من `current_user_id()` والدور، و`set search_path = public`، ومنع SQL الديناميكي غير الآمن) هي خط الدفاع الفعلي. يجب أن يغطيها **SEC-002**.

### F-05 — `settings_public` غير مفيد عمليًا (منخفضة)

بما أن `settings` مفعّل عليه RLS بلا سياسات، فإن `settings_public` (بـ`security_invoker = true`) يعيد صفر صفوف للمستخدم العادي. لا يوجد تسريب، لكن إن كان مقصودًا عرض إعدادات عامة فيجب نقله إلى دالة `security definer` تعيد مفاتيح محددة فقط.

---

## 7) الخلاصة

- ✅ `anon` بلا أي صلاحية على جداول `public` (مؤكد بفحص حي: `42501`).
- ✅ كل الجداول الـ42 مفعّل عليها RLS.
- ✅ لا توجد سياسة كتابة عامة (`for all using (true)`) ولا منح كتابة لـ`authenticated` خارج الجداول الخمسة المذكورة.
- ✅ الجداول الحساسة (إعدادات، اعتمادات تحكيم، سجل تدقيق، محاولات دخول، أسئلة اختبارات) إما بلا سياسات أو مسحوبة من `authenticated`.
- ⚠️ يبقى تحسين F-01 (المستخدم النشط) وF-02 (كلمات المرور النصية) وF-03 (تعريف المالك) لتحديث قاعدة بيانات لاحق، دون أي تعديل في هذه المهمة.
