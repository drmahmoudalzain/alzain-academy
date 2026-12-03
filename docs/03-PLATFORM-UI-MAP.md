# خريطة واجهات ومكونات منصة الزين

> **المهمة:** UX-001 — جرد واجهات ومكونات منصة الزين  
> **تاريخ الجرد:** 2026-12-03  
> **المصدر:** النسخة الحالية من المشروع القديم في `web/` على فرع `main` (للقراءة فقط).  
> **النطاق:** الواجهة الثابتة (HTML/JS/CSS) والهيكل المشترك، دون قاعدة البيانات أو Express/EJS.

## 1. الخلاصة

- المنصة الحالية تطبيق متعدد الصفحات (MPA) ثابت، يعمل على Vite، مع تنقّل ناعم عبر `src/lib/navigator.js`.
- كل صفحة بوابة تُركّب عبر `boot()` من `src/lib/portal.js`، ثم يرسم `renderShell()` في `src/lib/layout.js` الهيكل المشترك (Sidebar + Topbar + Content).
- قوائم التنقل معرّفة مركزيًا في `src/lib/navigation.js` لأربع بوابات: `owner` و`teacher` و`assistant` و`student`.
- الصفحات العامة أربع: الرئيسية، الدخول، دليل المستخدم، المنتدى (المنتدى حاليًا شاشة «قيد الإنشاء»).
- صفحات البوابات 34 صفحة HTML، منها صفحات تُبنى محتواها من JavaScript بالكامل تقريبًا (لوحات التحكم، الاختبار، تفاصيل المحاضرة، الدرجات، النقاط).
- لا توجد طبقة مكونات موحّدة قابلة لإعادة الاستخدام؛ الأنماط موزعة على CSS لكل صفحة، مع بادئات مختلفة (`od-`, `td-`, `tdc-`, `lcs-`, `asg-`, `ex-`, `res-`, `acct-`, `lib-`, `notif-`, `tc-`, `gr-`).
- الهوية الحالية تستخدم خطي **Amiri** للعناوين و**Tajawal** للنصوص، بينما مشروع Next الحالي يستخدم **Inter** و**IBM Plex Sans Arabic**؛ هذه فجوة يجب حسمها في THEME-001.

## 2. كيف تُركّب الصفحة الحالية

```text
HTML shell (pages/**/*.html)
  └─ #app
      └─ main#content (محتوى مبدئي أو Skeleton)
          └─ module script (src/pages/**/*.js)
              └─ boot(portal, title, render)
                  ├─ requireProfile() + حراسة البوابة
                  ├─ renderShell() → Sidebar + Topbar + Content
                  └─ render() → محتوى الصفحة من Supabase/RPC
```

الملفات الأساسية للهيكل:

| الملف | الدور |
|---|---|
| `web/src/lib/portal.js` | نقطة دخول كل صفحة بوابة، والتحقق من الجلسة والبوابة. |
| `web/src/lib/layout.js` | رسم Sidebar وTopbar وContent، وربط فتح القائمة والرجوع والخروج. |
| `web/src/lib/navigation.js` | تعريف أقسام وروابط التنقل لكل بوابة. |
| `web/src/lib/navigator.js` | التنقّل الناعم بين صفحات HTML دون إعادة تحميل كاملة. |
| `web/src/lib/page-registry.js` | تسجيل mount الصفحات أثناء التنقّل الناعم. |
| `web/src/lib/icons.js` | مجموعة أيقونات SVG المستخدمة في التنقل والواجهات. |
| `web/src/lib/auth.js` | الجلسة، الملف الشخصي، البوابة، وتسجيل الخروج. |
| `web/src/lib/api.js` | أغلفة استدعاءات Supabase/RPC. |

## 3. الصفحات العامة

| المسار | الصفحة | الأقسام والمكونات الرئيسية | المصدر |
|---|---|---|---|
| `/` | الرئيسية العامة | Header + قائمة جوال، Hero، عن الأكاديمية، أدوات التعلّم، المسارات، البوابات، Footer | `web/index.html`، `public/css/public-home.css` |
| `/login.html` | تسجيل الدخول | بطاقة الهوية، حقل الرمز، حقل كلمة المرور مع إظهار/إخفاء، رسالة الخطأ، دخول المعاينة لكل بوابة | `web/login.html`، `src/pages/login.js`، `public/css/login-extra.css` |
| `/guide.html` | دليل المستخدم | Hero، فهرس، البدء، بوابات المالك/الأستاذ/المساعد/الطالب، التقييم 300 نقطة، الأدوات، الأسئلة الشائعة | `web/guide.html`، `public/css/views/user-guide.css` |
| `/forum.html` | المنتدى | شاشة «قيد الإنشاء» عبر `portal-coming`؛ لا توجد واجهة منتدى منفذة بعد | `web/forum.html`، `src/pages/portal-coming.js` |

## 4. بوابة المالك `owner`

| المسار | الصفحة | الأقسام والمكونات | المصدر |
|---|---|---|---|
| `/pages/owner/dashboard.html` | لوحة المالك | Hero، Stats، إجراءات سريعة، آخر النشاطات، حالات تحميل | `pages/owner/dashboard.html` + `.js` |
| `/pages/owner/users.html` | المستخدمون | Hero، إجراءات، نموذج مستخدم بحقول شرطية، تصفية بالدور/البحث/النشط/الموقوف، قائمة/جدول، رسائل inline | `pages/owner/users.html` + `.js` |
| `/pages/owner/staff.html` | الموظفون | Hero، عدّاد، زر تحديث، قائمة الأساتذة والمساعدين | `pages/owner/staff.html` + `.js` |
| `/pages/owner/courses.html` | المقررات | Hero، إجراءات، نموذج إنشاء مقرر، تصفية/بحث، قائمة المقررات | `pages/owner/courses.html` + `.js` |
| `/pages/owner/lectures.html` | المحاضرات | Hero، تصفية المقرر/النوع/التحضير، قائمة المحاضرات، نموذج إضافة محاضرة | `pages/owner/lectures.html` + `.js` |
| `/pages/owner/students.html` | الطلاب | Hero، إجراءات، نموذج طالب جديد، تسجيل في مقرر، نقل بين مقررات، تغيير المسار، تبويبات/فلاتر، قائمة، لوحة تفاصيل الطالب | `pages/owner/students.html` + `.js` |
| `/pages/owner/academic.html` | العام الدراسي | Hero، الأعوام والفصول، إغلاق العام وفتح التالي، قرارات نتائج المقررات، قرارات التخرج، الأرشفة الأكاديمية | `pages/owner/academic.html` + `.js` |
| `/pages/owner/report.html` | التقرير الشامل | Hero، Stats، تفصيل حسب المقرر | `pages/owner/report.html` + `.js` |
| `/pages/owner/archive.html` | الأرشيف | Hero، المقررات المؤرشفة، سجلات `archived_records` | `pages/owner/archive.html` + `.js` |
| `/pages/owner/settings.html` | الإعدادات | Hero، عرض إعدادات `settings_public` | `pages/owner/settings.html` + `.js` |

## 5. بوابة المساعد الإداري `assistant`

| المسار | الصفحة | الأقسام والمكونات | المصدر |
|---|---|---|---|
| `/pages/assistant/dashboard.html` | لوحة المساعد | Hero، Stats، آخر الإشعارات | `pages/assistant/dashboard.html` + `.js` |
| `/pages/assistant/students.html` | الطلاب | Hero، قائمة الطلاب للعرض والتصدير | `pages/assistant/students.html` + `.js` |

## 6. بوابة الأستاذ `teacher`

| المسار | الصفحة | الأقسام والمكونات | المصدر |
|---|---|---|---|
| `/pages/teacher/dashboard.html` | لوحة الأستاذ | Hero، Stats، مقرراتي، بانتظار التصحيح، جدول الأيام القادمة | `pages/teacher/dashboard.html` + `.js` |
| `/pages/teacher/courses.html` | مقرراتي | Header، Stats، فلاتر، شبكة بطاقات المقررات | `pages/teacher/courses.html` + `.js` |
| `/pages/teacher/course.html` | تفاصيل المقرر | Hero، Stats، تبويبات: نظرة عامة/الطلاب/المحاضرات/الاختبارات/الواجبات/سجل الدرجات، جداول وبيانات الطالب | `pages/teacher/course.html` + `.js` |
| `/pages/teacher/lectures.html` | محاضراتي | Hero، قائمة المحاضرات | `pages/teacher/lectures.html` + `.js` |
| `/pages/teacher/exams.html` | اختباراتي | Hero، قائمة الاختبارات | `pages/teacher/exams.html` + `.js` |
| `/pages/teacher/students.html` | طلابي | Hero، قائمة الطلاب | `pages/teacher/students.html` + `.js` |
| `/pages/teacher/results.html` | نتائج المقررات | توصيات نتائج المقررات، جدول/بطاقات القرارات | `pages/teacher/results.html` + `.js` |

## 7. بوابة الطالب `student`

| المسار | الصفحة | الأقسام والمكونات | المصدر |
|---|---|---|---|
| `/pages/student/dashboard.html` | لوحة الطالب | Hero ترحيبي، Stats (مقررات/حضور/نقاط/اختبارات أو واجبات)، بطاقات المقررات، المحاضرات القادمة، بطاقة النقاط، الإشعارات، إجراءات سريعة | `pages/student/dashboard.html` + `.js` |
| `/pages/student/courses.html` | مقرراتي | Header، Stats، شبكة بطاقات المقررات | `pages/student/courses.html` + `.js` |
| `/pages/student/lectures.html` | محاضراتي | Header، Stats، فلاتر/تبويبات، شبكة المحاضرات | `pages/student/lectures.html` + `.js` |
| `/pages/student/lecture.html` | تفاصيل المحاضرة | عنوان/بيانات المحاضرة، المحتوى/الوسائط، حالة الحضور، أسئلة التفاعل | `pages/student/lecture.html` + `.js` |
| `/pages/student/exams.html` | اختباراتي | Header، Stats، فلاتر/تبويبات، بطاقات الاختبارات، مودال بدء الاختبار | `pages/student/exams.html` + `.js` |
| `/pages/student/exam.html` | أداء الاختبار | مؤقت، نموذج أسئلة، تنقل بين الأسئلة، حفظ/submit | `pages/student/exam.html` + `.js` |
| `/pages/student/exam-result.html` | نتيجة الاختبار | Hero، Stats، تبويبات: مراجعة/تفصيل/معلومات | `pages/student/exam-result.html` + `.js` |
| `/pages/student/assignments.html` | الواجبات | Header، Stats، تبويبات المقررات، فلاتر، بطاقات الواجبات، نموذج/مودال التسليم | `pages/student/assignments.html` + `.js` |
| `/pages/student/grades.html` | درجاتي | ملخص، جدول الدرجات، حالة الفراغ | `pages/student/grades.html` + `.js` |
| `/pages/student/points.html` | نقاطي | إجمالي النقاط، تفصيل الحضور/التفاعل/الواجبات، فلاتر، جدول السجل | `pages/student/points.html` + `.js` |

## 8. الصفحات المشتركة

| المسار | الصفحة | الأقسام والمكونات | المصدر |
|---|---|---|---|
| `/pages/account.html` | حسابي | بطاقة الملف، المعلومات الشخصية، تغيير كلمة المرور، الجلسات، تفضيلات الإشعارات، Toasts | `pages/account.html` + `.js` |
| `/pages/ai-assistant.html` | المساعد الذكي | محادثة، قائمة محادثات، رسائل، اقتراحات بدء، حقل إرسال | `pages/ai-assistant.html` + `.js` |
| `/pages/library.html` | المكتبة القانونية | Header، Stats، تبويبات/بحث/عرض، شبكة/قائمة بطاقات، مفضلة، مودال تفاصيل، عارض ملف | `pages/library.html` + `.js` |
| `/pages/library-manage.html` | إدارة المكتبة | Header، نموذج إضافة مرجع، جدول المراجع، أقسام المكتبة، مودال | `pages/library-manage.html` + `.js` |
| `/pages/notifications.html` | الإشعارات | Header، Stats، فلاتر/تبويبات، قائمة الإشعارات، تعليم كمقروء/مميز | `pages/notifications.html` + `.js` |

## 9. المكونات المشتركة

### 9.1 الهيكل والتنقل

| المكوّن | الوصف | المصدر |
|---|---|---|
| Sidebar | شعار الأكاديمية، شارة البوابة، أقسام التنقل، بطاقة المستخدم، زر الخروج | `layout.js` + `portal-theme.css` |
| Nav Section / Nav Item | مجموعات روابط مع أيقونة، حالة نشطة (`active`, `aria-current`) | `navigation.js` + `layout.js` |
| Sidebar Overlay | غطاء الجوال لإغلاق القائمة، مع `Escape` و`aria-expanded` | `layout.js` + `portal-theme.css` |
| Topbar | عنوان الصفحة، Breadcrumb، زر الإشعارات، زر الرجوع | `layout.js` |
| Preview Banner | شريط وضع المعاينة دون بيانات حقيقية | `layout.js` |
| Bottom Navigation | غير موجود كمكوّن عام في النسخة الحالية؛ التنقل عبر Sidebar والـTopbar | — |

### 9.2 العرض والبيانات

| المكوّن | الوصف | المصدر |
|---|---|---|
| Page Hero / Header | شارة البوابة، عنوان الصفحة، وصف، إجراءات | `od-hero`, `td-hero`, `tdc-hero`, `lcs-header`, `asg-header`, `ex-header` |
| Stat Card | أيقونة، قيمة، تسمية، اتجاه/نسبة | `od-stats`, `td-stats`, `lib-stats`, `notif-stats`, `stats-grid` |
| Panel / Card | حاوية قسم مع رأس وعنوان وإجراء | `od-panel`, `td-panel`, `card`, `lib-card` |
| Data Table | جدول أفقي مع `table-wrap` أو `lib-table` | `app.css`, `owner-dashboard.css`, `library.css` |
| Mobile Cards | بطاقات بديلة للجداول في بعض الصفحات فقط | `lcs-grid`, `ex-grid`, `asg-grid`, `lib-grid` |
| Tabs | تبويبات أفقية مع `role="tablist"` وعدّادات | `tdc-tabs`, `res-tabs`, `ex-tabs`, `asg-course-tabs`, `lib-tabs`, `notif-tabs` |
| Pills / Chips / Badges | حالات، أدوار، عدّادات، وسوم | `.pill`, `.chip`, `.lib-chip`, `.lib-badge` |
| Empty State | رسالة فراغ مع عنوان ووصف | `.empty-state`, `.empty`, `.lib-empty` |
| Timeline / Activity List | قائمة نشاطات أو أحداث | `.timeline`, `od-activity-panel` |

### 9.3 النماذج والإدخال

| المكوّن | الوصف | المصدر |
|---|---|---|
| Field / Label | حقل مع تسمية ورسالة مساعدة | `od-field`, `acct-field`, `lib-field`, `.field` |
| Text Input | إدخال نصي مع حالات focus/disabled | `od-input`, `.input`, `acct-field input` |
| Select | قوائم اختيار | `od-select`, `.input`, `lib-select` |
| Textarea | إدخال متعدد الأسطر | `od-textarea`, `lib-field textarea` |
| Checkbox / Switch | خيارات وتبديل تفضيلات | `od-check`, `.switch` |
| Password Field | إظهار/إخفاء كلمة المرور | `password-field`, `password-toggle`, `pwd-toggle` |
| Form Actions | حفظ/إلغاء/تحديث مع Spinner | `od-form-actions`, `acct-actions`, `lib-form-actions` |
| Inline Message / Alert | نجاح/خطأ/تحذير/معلومات | `od-inline-msg`, `.alert-inline`, `.alert` |
| Toast | إشعارات مؤقتة | `acct-toast`, `lib-toasts` |

### 9.4 الحالات والتغذية الراجعة

| المكوّن | الوصف | المصدر |
|---|---|---|
| Skeleton | هياكل تحميل للبطاقات والإحصاءات والجداول | `lcs-skeleton`, `asg-skeleton`, `ex-skeleton`, `res-skeleton`, `gr-skeleton`, `notif-skeleton`, `lib-skeleton` |
| Spinner | مؤشر تحديث داخل الزر | `od-btn-spinner` |
| Empty State | حالة عدم وجود بيانات | `.empty-state`, `.empty`, `.lib-empty` |
| Error State | رسالة تعذّر التحميل | `portal.js` + الصفحات |
| Modal / Overlay | نافذة تفاصيل أو نموذج | `lib-modal-overlay`, `lib-modal` |

### 9.5 مكونات مجال أكاديمي

| المكوّن | الوصف | المصدر |
|---|---|---|
| Course Card | رمز المقرر، العنوان، الأستاذ، التقدم | `course-item`, `course-card`, `lcs-card` |
| Lecture Item | تاريخ/وقت، نوع المحاضرة، حالة البث أو الحضور | `lecture-item`, `lecture-date`, `lecture-type` |
| Exam Card / Timer | حالة الاختبار، المدة، بدء المحاولة، مؤقت | `ex-card`, `examTimer` |
| Question / Answer | سؤال اختياري/مفتوح، خيارات، حفظ إجابة | `examForm`, `questions`, `question_answers` |
| Grade Table | درجة الاختبار/الحضور/الواجب/النهائي، الحرف، النقاط | `grades`, `tdc-gradebook` |
| Points Ledger | رصيد وتفصيل وحركات النقاط | `points-card`, `points-breakdown`, `ledger` |
| Notification Item | أيقونة، عنوان، نص، وقت، مقروء/مميز | `notif-item` |
| Library Card / Viewer | غلاف، بيانات المرجع، مفضلة، مودال، iframe | `lib-card`, `lib-modal`, `lib-viewer` |
| Academic Year Stepper | أعوام/فصول، معاينة الإغلاق، قرارات | `academic.js` + `owner-dashboard.css` |
| Assistant Chat | محادثات، رسائل، اقتراحات، إدخال | `ai-*` في `ai-assistant.css` |

## 10. الأنماط والهوية الحالية

| العنصر | القيمة الحالية | ملاحظة للترحيل |
|---|---|---|
| الخطوط | Amiri للعناوين، Tajawal للنصوص | تختلف عن Inter + IBM Plex Sans Arabic في مشروع Next |
| الكحلي | `#0B2545` | موجود في tokens الجديدة |
| الذهبي | `#D4A017` | موجود في tokens الجديدة |
| لون المالك | ذهبي `#B5870F` / `#D4A017` | تمييز بوابة المالك |
| لون الأستاذ | أزرق `#1B4A7A` / `#2A5F94` | تمييز بوابة الأستاذ |
| لون المساعد | أخضر مزرق `#3E6D63` / `#568A7E` | تمييز بوابة المساعد |
| لون الطالب | أخضر (الأصل) | تمييز بوابة الطالب |
| الاتجاه | RTL، مع `dir="ltr"` للرموز والبريد | يجب الحفاظ عليه |
| الزوايا | 9–18px حسب المكوّن | يحتاج توحيد في THEME-001 |
| الظلال | ظلال خفيفة/متوسطة متفاوتة | يحتاج توحيد في THEME-001 |
| الأيقونات | SVG مضمّنة عبر `icons.js` | يمكن استبدالها بـLucide في Next |

## 11. فجوات وملاحظات من الجرد

1. **لا طبقة مكونات مشتركة:** الأنماط مكررة بين ملفات CSS، وبادئات الصفحات مختلفة. عند النقل إلى Next يلزم تحويلها إلى مكونات مشتركة.
2. **الهيكل موزّع:** Sidebar وTopbar في `layout.js`، بينما تنسيقاتهما موزعة بين `portal-theme.css` و`views/*.css`.
3. **صفحات JavaScript بالكامل:** لوحة الطالب، الاختبار، تفاصيل المحاضرة، الدرجات، النقاط، وبعض صفحات المالك تُبنى من JS؛ الجرد الثابت لا يظهر كل مكوناتها، والمصدر الفعلي هو ملفات `.js`.
4. **المنتدى غير منفذ:** `/forum.html` يعرض شاشة قيد الإنشاء فقط، رغم وجوده في قائمة تنقل الطالب.
5. **الجداول على الجوال:** بعض الصفحات تستخدم `overflow-x` بدل تحويل الجدول إلى بطاقات، وهذا يحتاج قرارًا موحدًا في UI-005.
6. **حالات التحميل:** Skeletons موجودة في عدة صفحات لكنها غير موحدة، وبعض الصفحات تستخدم نص «جارٍ التحميل» فقط.
7. **الوصولية:** توجد `aria-label` و`role="tablist"` في مواضع كثيرة، لكنها غير مطبقة بشكل موحد على كل المكونات.
8. **تكرار أيقونات الشعار:** شعار الميزان مضمّن في أكثر من صفحة وملف؛ يمكن توحيده كمكوّن واحد في Next.
9. **لا Bottom Navigation عام:** التنقل الحالي Sidebar/Topbar فقط، بينما SHELL-004 يطلب Bottom Navigation للجوال.
10. **أسماء الملفات والمسارات:** الصفحات تستخدم `.html` صريحًا ومسارات مطلقة `/pages/...`؛ يحتاج Next إلى خريطة مسارات App Router.

## 12. خلاصة الترحيل المقترحة

- اعتماد `src/lib/supabase` الموجود كأساس للبيانات.
- بناء طبقة `components/ui` موحدة قبل نقل الصفحات: أزرار، بطاقات، Stats، جداول، Tabs، نماذج، Empty/Skeleton/Modal.
- بناء `AppShell` واحد يغطي Sidebar وTopbar وBottom Navigation.
- توحيد tokens الهوية (الألوان/الخطوط/الزوايا/الظلال) أولًا، ثم نقل الصفحات بوابةً بوابة.
- البدء بالصفحات المشتركة عالية التكرار: الدخول، الإشعارات، الحساب، المكتبة، ثم لوحة المالك.
- إبقاء المنتدى مؤجلًا حتى اعتماد نطاقه، لأنه غير منفذ في النسخة الحالية.

---

**مرجع الجرد:** `web/pages/**/*.html`، `web/index.html`، `web/login.html`، `web/guide.html`، `web/forum.html`، `web/src/lib/{layout,navigation,portal,icons}.js`، و`web/public/css/**/*.css`.
