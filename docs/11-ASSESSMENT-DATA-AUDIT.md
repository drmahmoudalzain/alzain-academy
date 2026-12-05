# تدقيق بيانات التقييم والمسارات

- **المهمة:** ASM-001
- **التاريخ:** 2026-12-05
- **النطاق:** المسارات والمستويات، جداول الاختبارات والواجبات، النقاط، الواجهات الحالية.
- **الحالة:** تدقيق مخطط/كود + استعلامات تحقق جاهزة للمالك. **لم تُنفّذ استعلامات حية** لعدم توفر وصول إداري إلى قاعدة الإنتاج.

---

## 1) المسارات والمستويات

| المسار | المعنى | المستويات |
|---|---|---|
| `bachelor_m` | بكالوريوس — ذكور | 1–4 |
| `bachelor_f` | بكالوريوس — إناث | 1–4 |
| `equiv` | معادل | حسب المقرر |
| `external` | من الخارج | حسب المقرر |
| `grad` | دراسات عليا | حسب المقرر |

- القيم مقيّدة في `0006_four_sections.sql` و`0012_course_hierarchy.sql`.
- القيمة `bachelor` قد تبقى في بعض الوظائف القديمة، لكن بيانات الطلاب/المقررات الفعلية تستخدم `bachelor_m`/`bachelor_f` بعد `0006`.
- واجهة الطالب تعرض تسميات `bachelor_m/f` و`equiv/external/grad` في `student-dashboard.tsx`.

**خلاصة:** أي فلتر للبكالوريوس يجب أن يستخدم `track in ('bachelor_m','bachelor_f')` وليس `bachelor` وحده.

### 1.1 نتائج التحقق الحي (2026-12-05)

| track | level | students |
|---|---:|---:|
| bachelor_f | 2 | 141 |
| bachelor_f | 3 | 8 |
| bachelor_f | 4 | 71 |
| bachelor_m | 2 | 56 |
| bachelor_m | 3 | 6 |
| bachelor_m | 4 | 30 |
| equiv | 1 | 1 |
| equiv | 4 | 1 |
| external | 1 | 1 |
| grad | 1 | 1 |

**قراءة النتائج:**

- إجمالي الطلاب: **316**.
- لا يوجد حاليًا طلاب بكالوريوس في **المستوى الأول**؛ المستويات الفعلية 2–4.
- المستوى الثاني هو الأكبر (197 طالبًا), ثم الرابع (101), ثم الثالث (14).
- المسارات الأخرى صغيرة جدًا (4 طلاب إجمالًا)، ومستوياتها غير متسقة (1 أو 4).
- لا توجد بيانات على المسار القديم `bachelor`.
- يجب أن يدعم النظام المستوى 1 للبكالوريوس مستقبلًا، وألا يشترط مستوى للمسارات الأخرى.

> تحقق `my_profile` بعد ASM-002: يعيد `track text`، وتعريفه يتضمن `u.track`.

### 1.2 جرد التقييمات الحالي (2026-12-05)

| العنصر | العدد |
|---|---:|
| `exams` | 2 |
| `exam_questions` | 0 |
| `exam_attempts` | 0 |
| `assignments` | 0 |
| `submissions` | 0 |
| `points_ledger` (source_type='assignment') | 0 |

**قراءة النتائج:**

- الاختباران الحاليان على مسار بكالوريوس فقط: أحدهما منشور والآخر غير منشور.
- لا توجد أسئلة أو محاولات أو واجبات أو تسليمات أو نقاط واجبات بعد.
- لا توجد تقييمات على `equiv`/`external`/`grad`، لذا تطبيع ASM-003 لم يغيّر أي بيانات فعلية.
- هذا يجعل مرحلة بناء محرك الواجبات آمنة من ناحية البيانات التاريخية.

---

## 2) الملف الشخصي والواجهة

| العنصر | الحالة |
|---|---|
| `my_profile` | كان لا يعيد `track`؛ **أُصلح في ASM-002** وأصبح يعيد `track` |
| `AuthProfile` | كان لا يحتوي `track`/`level`؛ **أُضيفا في ASM-002** |
| `portals.ts` | يعرض «الاختبارات» و«الواجبات» لكل الطلاب |
| `student-dashboard.tsx` | يعرض اختصارات الاختبارات والواجبات لكل الطلاب |
| حماية المسارات | لا توجد حاليًا حسب `track`/`level` |

**الأثر:** لا يمكن إظهار/إخفاء الأزرار بدقة قبل إضافة `track` إلى `my_profile` والأنواع.

---

## 3) الاختبارات الحالية

| العنصر | الحالة |
|---|---|
| `exams` | `course_id`, `title`, `description`, `starts_at`, `ends_at`, `duration_min`, `is_published`, `exam_kind`, `lecture_id` |
| `exam_questions` | `type` (mcq/multi/truefalse/essay)، `options` JSONB، `correct_index`، `correct_indices`، `points`, `position` |
| `exam_attempts` | **فريد `(exam_id, student_id)`** → محاولة واحدة |
| `exam_answers` | `choice_index`, `choice_indices`, `text`, `points`, `feedback` |
| RPCs الطالب | `student_exams`, `student_exam_take`, `student_exam_save_answer`, `student_exam_submit`, `student_exam_result` |
| RPCs الأسئلة | `management_add_exam_question` / `list` / `delete` موجودة في الأنواع، **غير موثقة في ترحيلات الأرشيف** وغير مستخدمة في الواجهة |
| واجهة الأستاذ | قراءة فقط (`teacher-assessments.tsx`) |
| واجهة المالك | لا شاشة exams مخصصة |

**قيود مؤثرة:**
- لا `max_attempts`/`show_score`/`show_correct_answers`/`shuffle`/`passing_score`.
- لا فرض مدة على الخادم عند التسليم.
- لا تصحيح مقالي (RPC/واجهة).
- `student_exam_result` يعيد الإجابات الصحيحة دائمًا.

---

## 4) الواجبات الحالية

| العنصر | الحالة |
|---|---|
| `assignments` | `course_id`, `title`, `description`, `due_at`, `max_points` (افتراضي 10) |
| `submissions` | نص التسليم + `points` + `feedback` |
| `student_assignment_submit` | يمنح **5 نقاط مباشرة** في `points_ledger` عند التسليم، لكل الطلاب |
| `student_grades` | يستخدم `submissions.points` ونسبة الواجبات ضمن أوزان 10/60/30 |
| الواجهة | تسليم نصي + عرض الدرجة |

**خلاصة:** الواجبات الحالية **نصية**، ولا تصلح للواجبات القائمة على الأسئلة. أي «3/30 نقطة مباشرة» يجب ألا تُضاف فوق الـ5 الحالية دون إعادة ضبط.

---

## 5) النقاط

| العنصر | الحالة |
|---|---|
| `points_ledger` | `source_type`: attendance / interaction / assignment / exam |
| قيد فريد | `points_ledger_user_course_source_uniq (user_id, course_id, source_type, source_id)` |
| `student_points` | يجمع كل المسارات في ترتيب واحد |
| الواجب الحالي | 5 نقاط عند التسليم |
| الاختبار المرتبط بمحاضرة | نقاط حسب `academic_policies` |

**الأثر:** 10 واجبات × 30 = 300 نقطة لكل مقرر ستطغى على ترتيب البكالوريوس إذا بقي الترتيب موحدًا.

---

## 6) استعلامات تحقق مطلوبة من المالك (قراءة فقط)

```sql
-- توزيع الطلاب
select track, level, count(*) from public.users
where role = 'student' group by 1,2 order by 1,2;

-- توزيع المقررات
select track, level, count(*) from public.courses group by 1,2 order by 1,2;

-- الاختبارات
select exam_kind, is_published, count(*) from public.exams group by 1,2;
select type, count(*) from public.exam_questions group by 1;
select count(*) from public.exam_attempts;

-- الواجبات
select max_points, count(*) from public.assignments group by 1 order by 1;
select course_id, count(*) from public.assignments group by 1 having count(*) < 10;

-- النقاط
select source_type, count(*), sum(points) from public.points_ledger group by 1;
select count(*) from public.points_ledger where source_type = 'assignment';

-- المسارات غير المتوقعة
select distinct track from public.users where track not in
  ('bachelor_m','bachelor_f','equiv','external','grad');
select distinct track from public.courses where track not in
  ('bachelor','bachelor_m','bachelor_f','equiv','external','grad');
```

---

## 7) القرارات الموصى بها

| القرار | التوصية | يحتاج تأكيد المالك |
|---|---|---|
| أكثر من 10 واجبات | احتساب **أفضل 10** وسقف 300 | نعم |
| عدد محاولات الواجب | **محاولة واحدة** افتراضيًا | نعم |
| تصحيح الواجب | تلقائي للموضوعي، يدوي/اعتماد للمقالي | نعم |
| معنى 30 نقطة | **درجة قصوى** وليست منحة تلقائية | نعم |
| الواجبات النصية القديمة | تبقى legacy للقراءة فقط | نعم |
| أوزان البكالوريوس | لا تُعدّل (10/60/30) | لا |
| نقاط المسارات الأخرى | `sum/300*100` بمقام ثابت | لا |

> **حالة الاعتماد:** اعتمد المالك التوصيات الخمس أعلاه بتاريخ 2026-12-05 (أفضل 10، محاولة واحدة، تلقائي للموضوعي + يدوي للمقالي، 30 درجة قصوى، والواجبات النصية القديمة legacy).

---

## 8) ما لم يُتحقق منه

- ~~توزيع `track`/`level` الفعلي~~ — **تم التحقق (316 طالبًا، الجدول أعلاه)**.
- ~~عدد الاختبارات/الواجبات/المحاولات الحالية~~ — **تم التحقق: 2 exams، 0 أسئلة/محاولات/واجبات/تسليمات**.
- ~~وجود بيانات `exam_kind='assignment'` قديمة~~ — **لا توجد؛ كلاهما `exam`**.
- ~~وجود واجبات نصية مرتبطة بمسارات غير البكالوريوس~~ — **لا توجد واجبات إطلاقًا**.
- ~~تعريفات `management_add_exam_question` الحية~~ — **موجودة في قاعدة الإنتاج** (add/list/delete).

بهذا اكتمل جرد ASM-001 الحي، ولا توجد بنود معلقة قبل ASM-004.

---

## 9) الخلاصة

- البنية الحالية تسمح ببناء محرك تقييم موحد، لكنها تحتاج:
  1. إظهار `track`/`level` للواجهة.
  2. فصل جمهور الاختبارات/الواجبات.
  3. تحويل الواجبات إلى أسئلة.
  4. إعادة ضبط النقاط (إلغاء 5 الثابتة، واعتماد 0–30).
- لا تُطبّق أي migration قبل تأكيد القرارات أعلاه وأخذ نسخة احتياطية.
