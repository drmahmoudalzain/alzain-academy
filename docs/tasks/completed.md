# المهام المكتملة

> تُنقل المهمة إلى هنا فقط بعد التحقق.  
> لا تحذف المهام القديمة.

## OWN-007 — صفحة الموظفين

- **تاريخ الإنجاز:** 2026-12-04
- **الفرع:** `feat/OWN-007-staff-page`
- **Commit/PR:** `e7ce7e1` — https://github.com/drmahmoudalzain/alzain-academy/pull/23
- **الوصف:** إضافة `/owner/staff`: قراءة الأساتذة والمساعدين من `users` مع عدد المقررات الكلي والنشط لكل موظف من `courses`، وملخص بطاقات (إجمالي الموظفين، الأساتذة، المساعدون، المقررات المسندة)، وبحث بالاسم/البريد/الوظيفة/الرمز، وفلاتر الدور والحالة، وجدول `ResponsiveTable` يتحول لبطاقات على الجوال، مع حالات تحميل وخطأ وفراغ. وأُضيف رابط «الموظفون» إلى تنقل المالك.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وظهرت 12 صفحة ثابتة من بينها `/owner/staff`، وتأكد وجود نصوص الصفحة والملخص في حزمتها.
- **ملاحظات:** للعرض فقط؛ إدارة الحسابات تبقى في `/owner/users`. إذا تعذّرت قراءة المقررات تظهر «—» بدل صفر مضلل. لا تعديل على قاعدة البيانات.

## OWN-006 — نموذج المستخدم

- **تاريخ الإنجاز:** 2026-12-04
- **الفرع:** `feat/OWN-006-user-form`
- **Commit/PR:** `affdeb1` — https://github.com/drmahmoudalzain/alzain-academy/pull/22
- **الوصف:** إضافة `UserFormModal` في `/owner/users` لإنشاء وتعديل المستخدمين بحقول UI-003: الاسم والبريد (مطلوبان) والهاتف والدور، وحقول شرطية للطالب (المسار، المستوى للبكالوريوس، الرقم الجامعي، النوع) وللموظف (الوظيفة)، ورمز المنصة عند التعديل، وخيار إلزام تغيير كلمة المرور. الإنشاء يحجز الرمز تلقائيًا عبر `management_allocate_platform_id` ثم يستدعي `owner-user-admin`. التعديل يستخدم `management_update_user` ثم يزامن هوية الدخول عند تغيير الدور/الرمز، ويحدّث إلزام تغيير كلمة المرور. تُعرض بيانات الحساب الجديد (الرمز + كلمة المرور المؤقتة) مرة واحدة في Modal.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وبقيت 11 صفحة ثابتة، وتأكد وجود نصوص النموذج والحقول الشرطية في حزمة الصفحة.
- **ملاحظات:** لا حذف في هذه المهمة، ولم تُجرَ عمليات كتابة حية التزامًا بقاعدة «التحقق البرمجي فقط». أُضيف إجراء «تعديل» لكل صف وزر «إضافة مستخدم» في رأس الصفحة.

## OWN-005 — إجراءات المستخدمين

- **تاريخ الإنجاز:** 2026-12-04
- **الفرع:** `feat/OWN-005-user-actions`
- **Commit/PR:** `5a8c861` — https://github.com/drmahmoudalzain/alzain-academy/pull/21
- **الوصف:** إضافة عمود إجراءات في `/owner/users`: تفعيل/تعطيل الحساب عبر `management_set_user_active` ثم دالة `owner-user-admin` لقطع الجلسات مع تراجع تلقائي عند الفشل، وإعادة تعيين كلمة مرور مؤقتة، وإنشاء حساب دخول عند غياب `auth_id`. تُولّد كلمة المرور في المتصفح (12 حرفًا بأبجدية المنصة) وتُعرض مرة واحدة داخل Modal مع زر نسخ. أُضيف تأكيد قبل كل إجراء وتنبيهات نجاح/خطأ عربية، وأُضيف `auth_id` إلى بيانات القائمة.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وبقيت 11 صفحة ثابتة، وتأكد وجود نصوص الإجراءات في حزمة الصفحة، واستجاب مسار `owner-user-admin` عبر OPTIONS بحالة 200.
- **ملاحظات:** لا إنشاء/تعديل مستخدم (OWN-006) ولا حذف في هذه المهمة. لم تُجرَ عمليات كتابة حية التزامًا بقاعدة «التحقق البرمجي فقط».

## OWN-004 — قائمة المستخدمين

- **تاريخ الإنجاز:** 2026-12-04
- **الفرع:** `feat/OWN-004-users-list`
- **Commit/PR:** `3b42a99` — https://github.com/drmahmoudalzain/alzain-academy/pull/20
- **الوصف:** إضافة مسار `/owner/users` وصفحة قائمة المستخدمين: قراءة الحسابات من جدول `users` تحت RLS، بحث بالاسم/البريد/الرمز/الرقم الجامعي، تصفية بالدور (أستاذ/مساعد/طالب) والحالة (نشط/موقوف)، جدول `ResponsiveTable` يتحول لبطاقات على الجوال، حالات تحميل وهياكل وخطأ وإعادة محاولة وفراغ، وعدّاد «المعروض من الإجمالي». عُرض المالك (أستاذ برمز AD) بلقب «مالك».
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وظهرت 11 صفحة ثابتة من بينها `/owner/users`، وتأكد وجود نصوص القائمة والتصفية في حزمة الصفحة.
- **ملاحظات:** الصفحة للعرض فقط؛ الإجراءات في OWN-005 والنموذج في OWN-006. أُضيف رابط «المستخدمون» إلى تنقل بوابة المالك. لا تعديل على قاعدة البيانات.

## OWN-003 — نشاطات لوحة المالك

- **تاريخ الإنجاز:** 2026-12-04
- **الفرع:** `feat/OWN-003-owner-activities`
- **Commit/PR:** `5d6c55d` — https://github.com/drmahmoudalzain/alzain-academy/pull/19
- **الوصف:** إضافة `OwnerActivity` إلى لوحة المالك لعرض آخر أربعة إشعارات من بيانات OWN-001: وقت نسبي عربي (`Intl.RelativeTimeFormat`) مع `<time>` وتاريخ مطلق في التلميح، وحالات تحميل بثلاثة هياكل، وخطأ مع إعادة محاولة، وحالة فراغ بأيقونة. واستُخرجت دوال التنسيق إلى `src/lib/owner/format.ts`، ووُضعت اللوحة بجانب الإجراءات على الشاشات الكبيرة.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وبقيت 10 صفحات ثابتة، وتأكد وجود نصوص النشاطات في حزمة `/owner`.
- **ملاحظات:** لا رابط لصفحة الإشعارات الكاملة حتى SHR-001. لا قيم تجريبية ولا تغيير على قاعدة البيانات.

## OWN-002 — واجهة لوحة المالك

- **تاريخ الإنجاز:** 2026-12-04
- **الفرع:** `feat/OWN-002-owner-dashboard`
- **Commit/PR:** `6879f51` — https://github.com/drmahmoudalzain/alzain-academy/pull/18
- **الوصف:** استبدال ملخص OWN-001 المؤقت بلوحة مالك كاملة: Hero ترحيبي باسم الحساب وملخص أرقام حقيقي، وشبكة Stats من UI-002 (`StatCard`) بحالات تحميل (`SkeletonStatCard`) وخطأ وإعادة تحميل، وقسم Actions سريع بأربعة إجراءات معروضة بحالة «قريبًا» بدل روابط لصفحات غير موجودة.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وبقيت 10 صفحات ثابتة. صفحة `/owner` محمية بالجلسة، لذا تُبنى الواجهة بعد التحقق من الحساب.
- **ملاحظات:** لا أرقام تجريبية؛ تظهر «—» عند تعذّر أي استعلام. أُزيل `owner-summary.tsx` المؤقت وأُعيد `PortalHome` لوضعه الأصلي. النشاطات في OWN-003.

## OWN-001 — بيانات لوحة المالك

- **تاريخ الإنجاز:** 2026-12-04
- **الفرع:** `feat/OWN-001-dashboard-data`
- **Commit/PR:** `9acb8ae` — https://github.com/drmahmoudalzain/alzain-academy/pull/17
- **الوصف:** إضافة `fetchOwnerDashboard` في `src/lib/owner/dashboard.ts` يقرأ من Supabase: عدد الطلاب، الطلاب النشطون، المقررات غير المؤرشفة، المحاضرات، الاختبارات، الواجبات، الأساتذة، المساعدون، وآخر أربعة إشعارات. كل استعلام معزول: فشله يعيد `null` لذلك الرقم ولا يُسقط اللوحة. وأُضيف `useOwnerDashboard` (تحميل/تحديث/حالات) و`OwnerSummary` كملخص نصي أولي في `/owner`.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، مع بقاء 10 صفحات ثابتة.
- **ملاحظات:** لم تُجرَ قراءة حية (التحقق البرمجي فقط). الاستعلامات مطابقة لما تستخدمه المنصة الحالية وتعمل تحت RLS. واجهة Stats/Hero/Actions تُبنى في OWN-002، وقائمة النشاطات في OWN-003 فوق نفس الطبقة.

## AUTH-002 — إدارة الجلسة وتسجيل الخروج

- **تاريخ الإنجاز:** 2026-12-04
- **الفرع:** `feat/AUTH-002-session`
- **Commit/PR:** `129cd26` — https://github.com/drmahmoudalzain/alzain-academy/pull/16
- **الوصف:** إضافة `AuthProvider` عالمي يستعيد جلسة Supabase عند التحميل ويستمع لـ`onAuthStateChange` (دخول/خروج/تحديث)، وحارس `RequireAuth` للبوابات يحوّل غير المسجلين إلى `/login?next=…` ويُرجع المستخدم إلى بوابته عند محاولة فتح بوابة أخرى. أُضيف زر خروج في الشريط الجانبي مع بيانات الحساب ودوره، ورابط دخول للزائر في الصفحات العامة، ودعم العودة إلى الوجهة الأصلية بعد الدخول مع رفض الوجهات الخارجية.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وظهرت البوابات في المخرجات الثابتة بحالة حارس الجلسة دون تسريب هيكل البوابة، وبقي `/dashboard` العام يعرض الهيكل، وصفحة `/login` تعرض النموذج.
- **ملاحظات:** الحماية على العميل فقط لأن المشروع Static Export؛ حماية البيانات الفعلية تبقى عبر RLS في Supabase. لا تغيير على قاعدة البيانات أو `.env`.

## AUTH-001 — صفحة الدخول

- **تاريخ الإنجاز:** 2026-12-04
- **الفرع:** `feat/AUTH-001-login`
- **Commit/PR:** `b3f9755` — https://github.com/drmahmoudalzain/alzain-academy/pull/15
- **الوصف:** استبدال صفحة الدخول المؤقتة بنموذج فعلي يرسل رمز المنصة وكلمة المرور إلى دالة `academy-login` في Supabase، ثم يثبّت الجلسة عبر `setSession`، ويقرأ الدور من `my_profile` ويحوّل إلى البوابة المناسبة (المالك عبر رمز يبدأ بـAD أو دور owner). يشمل رسائل أخطاء عربية مطابقة لقواعد المنصة (قفل/إيقاف/رمز غير صالح)، وإظهار/إخفاء كلمة المرور، وحالات تحميل ونجاح، وربط حقول الوصولية.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وظهرت صفحة `/login` ضمن 10 صفحات ثابتة مع النموذج وحقلي الرمز وكلمة المرور في `out/login/index.html`.
- **ملاحظات:** لم تُجرَ محاولة دخول حية (التحقق البرمجي فقط حسب قواعد المهام). أُضيف عميل Supabase بنفس ملفات ENV-001 لتفادي تعارض الدمج، ويُفترض دمج ENV-001 قبله.

## ROUTE-001 — خريطة المسارات وحراسة البوابات

- **تاريخ الإنجاز:** 2026-12-04
- **الفرع:** `feat/ROUTE-001-portal-routes`
- **Commit/PR:** `fb8a62a` — https://github.com/drmahmoudalzain/alzain-academy/pull/14
- **الوصف:** إنشاء `src/lib/portals.ts` كخريطة بوابات (تسمية، عنوان، وصف، تنقل)، و`PortalChrome` في `layout.tsx` لكل بوابة (`/owner`, `/teacher`, `/assistant`, `/student`) فوق `AppShell`، وصفحات تمهيدية عبر `PortalHome`، وتوسيع `NavIcon` بأيقونات البوابات.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وظهرت 10 صفحات ثابتة، وتأكد وجود الهيكل وحالة `aria-current="page"` في مخرجات البوابات الأربع.
- **ملاحظات:** حراسة الجلسة والصلاحيات الفعلية مؤجلة إلى AUTH-001 حسب الخطة؛ هذه المهمة تجهّز البنية التي تستضيفها. لم تُستخدم بيانات أو استعلامات Supabase، لذا لا تعتمد على دمج ENV-001.

## UI-006 — Empty/Skeleton/Modal

- **تاريخ الإنجاز:** 2026-12-03
- **الفرع:** `feat/UI-006-empty-skeleton-modal`
- **Commit/PR:** `574910e` — https://github.com/drmahmoudalzain/alzain-academy/pull/13
- **الوصف:** إضافة `EmptyState`, `Skeleton`, `SkeletonGroup`, `SkeletonStatCard`, `SkeletonCard`, `SkeletonTable`, و`Modal` متاحة (`role="dialog"`, `aria-modal`, مصيدة تركيز، استعادة التركيز، قفل تمرير، إغلاق بـEscape والخلفية، portal، أحجام)، ومعاينة في `/dashboard`.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وتأكد وجود حالة الفراغ والهياكل التحميل ومشغّل المودال في المخرجات النهائية.
- **ملاحظات:** أُصلح استدعاء `setState` داخل effect باستخدام `useSyncExternalStore` لكشف الـclient لتلبية قاعدة `react-hooks/set-state-in-effect`.

## UI-005 — جداول تتحول لبطاقات على الجوال

- **تاريخ الإنجاز:** 2026-12-03
- **الفرع:** `feat/UI-005-responsive-table`
- **Commit/PR:** `954b730` — https://github.com/drmahmoudalzain/alzain-academy/pull/12
- **الوصف:** إضافة `ResponsiveTable` يرسم البيانات مرة واحدة كجدول (`md:block`, `scope="col"`, `caption`) وكبطاقات على الجوال (`md:hidden`, `dl`/`dt`/`dd`)، مع `primary`, `hideOnCard`, وحالة فراغ، ومعاينة في `/dashboard`.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وتأكد وجود الجدول والبطاقات والوصف والحقول في المخرجات النهائية.
- **ملاحظات:** بيانات المعاينة للعرض فقط؛ حالة الفراغ الكاملة في UI-006.

## UI-004 — Tabs وبحث

- **تاريخ الإنجاز:** 2026-12-03
- **الفرع:** `feat/UI-004-tabs-search`
- **Commit/PR:** `117375a` — https://github.com/drmahmoudalzain/alzain-academy/pull/11
- **الوصف:** إضافة `Tabs`/`TabsList`/`TabsTrigger`/`TabsContent` مع `role="tablist"` و`aria-selected` و`aria-controls`، وتنقل بالأسهم وHome/End يراعي RTL، و`SearchInput` متجاوب بأيقونة بحث، واستخراج `controlBase` لمشاركة أنماط الحقول.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وتأكد وجود 3 تبويبات ولوحة نشطة وحقل `type="search"` في `out/dashboard/index.html`.
- **ملاحظات:** لا منطق تصفية أو جلب بيانات؛ المكوّنات للعرض حتى مهام القوائم.

## UI-003 — نماذج وحقول

- **تاريخ الإنجاز:** 2026-12-03
- **الفرع:** `feat/UI-003-form-fields`
- **Commit/PR:** `f6a0171` — https://github.com/drmahmoudalzain/alzain-academy/pull/10
- **الوصف:** إضافة `Input` و`Select` و`Textarea` بتنسيق موحّد (تركيز ذهبي، حالة خطأ عبر `aria-invalid`، حالة تعطيل)، و`Field` بتسمية اختيارية ومساعدة أو خطأ مع ربط `aria-describedby`، ونموذج معاينة في `/dashboard`.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وتأكد وجود الحقول و`aria-invalid` وروابط الوصف في المخرجات النهائية.
- **ملاحظات:** لا يوجد منطق إرسال أو تحقق فعلي؛ الحقول للعرض حتى مهام النماذج.

## UI-002 — بطاقات وإحصاءات

- **تاريخ الإنجاز:** 2026-12-03
- **الفرع:** `feat/UI-002-cards-stats`
- **Commit/PR:** `0eb331a` — https://github.com/drmahmoudalzain/alzain-academy/pull/9
- **الوصف:** إضافة `Card` وأجزائها (`CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`)، و`StatCard` بستة ألوان وأيقونة وفرق اختياري، و`StatGrid` بشبكة `sm:grid-cols-2 lg:grid-cols-4`، واستبدال بطاقات `/dashboard` بها.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وتأكد وجود شبكة الإحصاءات وأنماط الألوان في المخرجات النهائية.
- **ملاحظات:** القيم تبقى «—» إلى حين ربط البيانات، دون أرقام وهمية.

## UI-001 — أزرار وPills

- **تاريخ الإنجاز:** 2026-12-03
- **الفرع:** `feat/UI-001-buttons-pills`
- **Commit/PR:** `43c28be` — https://github.com/drmahmoudalzain/alzain-academy/pull/8
- **الوصف:** إضافة `Button` بستة variants (`primary`, `gold`, `outline`, `ghost`, `danger`, `success`) وأربعة أحجام، و`Pill` بسبعة ألوان وحجمين ونقطة حالة، مع دالة `cn` مشتركة ومعاينة في `/dashboard`.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وتأكد توليد أنماط الـvariants المستخدمة في CSS النهائي.
- **ملاحظات:** كل الألوان من توكنز THEME-001، والتخطيط يعتمد `gap` والخصائص المنطقية ليعمل RTL.

## SHELL-004 — Bottom Navigation للجوال

- **تاريخ الإنجاز:** 2026-12-03
- **الفرع:** `feat/SHELL-004-bottom-nav`
- **Commit/PR:** `cfb16bb` — https://github.com/drmahmoudalzain/alzain-academy/pull/7
- **الوصف:** إضافة `BottomNav` للجوال بأربع وجهات من تنقل البوابة + زر «المزيد» يفتح الدرج الجانبي، مع حالة نشطة عبر `usePathname` وتطبيع المسار، ودعم safe area، ومساحة سفلية للمحتوى.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وتأكد وجود شريط «تنقل الجوال» و«المزيد» وحالة `aria-current="page"` في `out/dashboard/index.html`.
- **ملاحظات:** الوجهات الثلاث بلا مسارات بعد تظهر معطّلة حتى تنشئها ROUTE-001، لتفادي روابط 404.

## SHELL-003 — Topbar والعنوان والرجوع والإشعارات

- **تاريخ الإنجاز:** 2026-12-03
- **الفرع:** `feat/SHELL-003-topbar`
- **Commit/PR:** `02263f3` — https://github.com/drmahmoudalzain/alzain-academy/pull/6
- **الوصف:** إكمال Topbar بزر رجوع يعتمد تاريخ المتصفح مع مسار بديل، وزر إشعارات مع عدّاد غير مقروء وفقاعة حالة فراغ تُغلق بالنقر خارجها أو بـEscape، مع `aria-haspopup` و`aria-expanded`.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وتأكد وجود عناصر الرجوع والإشعارات وخصائص الوصولية في `out/dashboard/index.html`.
- **ملاحظات:** Topbar جزء من `AppShell`، فتظهر تلقائيًا في كل صفحة تستخدمه. التنقل السفلي في SHELL-004.

## SHELL-002 — Sidebar وتفعيل العنصر النشط

- **تاريخ الإنجاز:** 2026-12-03
- **الفرع:** `feat/SHELL-002-sidebar`
- **Commit/PR:** `8557300` — https://github.com/drmahmoudalzain/alzain-academy/pull/5
- **الوصف:** تفعيل حالة العنصر النشط عبر `usePathname` مع تطبيع الشرطة الأخيرة، وإضافة درج جانبي للجوال مع غطاء وإغلاق بـEscape وقفل تمرير الصفحة وإدارة تركيز أساسية.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وتأكد وجود `aria-current="page"` وحالة التفعيل والدرج في `out/dashboard/index.html`.
- **ملاحظات:** تفاصيل Topbar في SHELL-003، والتنقل السفلي في SHELL-004.

## SHELL-001 — إنشاء App Shell في App Router

- **تاريخ الإنجاز:** 2026-12-03
- **الفرع:** `feat/SHELL-001-app-shell`
- **Commit/PR:** `7a89d3a` — https://github.com/drmahmoudalzain/alzain-academy/pull/4
- **الوصف:** إنشاء مكونات `src/components/layout` (`AppShell`, `Sidebar`, `Topbar`، وأنواع التنقل)، وربط `/dashboard` بالهيكل الجديد بدل الترويسة المؤقتة.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وتأكد ظهور التنقل الرئيسي والهيكل في `out/dashboard/index.html`.
- **ملاحظات:** الهيكل أساسي فقط؛ تفعيل العنصر النشط وفتح القائمة على الجوال في SHELL-002، وتفاصيل Topbar في SHELL-003، والتنقل السفلي في SHELL-004.

## THEME-001 — توحيد tokens الأكاديمية في Tailwind v4

- **تاريخ الإنجاز:** 2026-12-03
- **الفرع:** `feat/THEME-001-design-tokens`
- **Commit/PR:** `4ef66d0` — https://github.com/drmahmoudalzain/alzain-academy/pull/3
- **الوصف:** توحيد ألوان وخطوط وأحجام زوايا وظلال الأكاديمية في `src/app/globals.css` عبر `@theme inline`، وإضافة ألوان الحالة وألوان البوابات، واستخدام التوكنز في `layout.tsx` و`dashboard/page.tsx` للتأكد من توليد utilities.
- **التحقق:** نجح `npm run check` (`eslint` + `next build`)، وتأكد توليد `rounded-az-md` و`shadow-az-sm` و`bg-az-bg` و`text-az-ink` و`rounded-az-xl` في CSS النهائي.
- **ملاحظات:** الهوية المعتمدة كحلي/ذهبي محفوظة، والخطوط هي Inter + IBM Plex Sans Arabic. لم تُعدّل إعدادات Firebase أو `.env` أو الأرشيف.

## INF-001 — إنشاء مشروع Next.js

- **تاريخ الإنجاز:** 2026-12-03
- **الوصف:** إنشاء `alzain-academy-next` باستخدام Next.js 16.4.6 وReact 19 وTypeScript وTailwind v4.
- **التحقق:** نجح `npm run build`.
- **ملاحظات:** المشروع منفصل عن النسخة القديمة.

## INF-002 — أرشفة المشروع القديم

- **تاريخ الإنجاز:** 2026-12-03
- **الوصف:** نسخ المشروع القديم إلى `D:\Projects\alzain-academy-archive-2026-12-03` مع تاريخ Git، واستثناء `node_modules` و`dist` وملف `تصور الاكاديمية.docx`.
- **التحقق:** الأرشيف مأخوذ من `origin/main` عند commit `c43f90a`، وتم التأكد من وجود `.git` و`web/src`، وعدم وجود ملف Word.
- **ملاحظات:** الأرشيف لا يُعدّل، ولا يُرفع إلى GitHub لاحتوائه ملفات حساسة محتملة.

## INF-003 — إعداد Static Export وFirebase

- **تاريخ الإنجاز:** 2026-12-03
- **الوصف:** تفعيل `output: "export"` و`trailingSlash` و`images.unoptimized`، وإنشاء `firebase.json` لمجلد `out`.
- **التحقق:** نجح `npm run build` وتم إنشاء `out/`.
- **ملاحظات:** تم ربط الموقع النهائي في INF-005.

## DOC-001 — تأسيس التوثيق ونظام المهام

- **تاريخ الإنجاز:** 2026-12-03
- **الفرع:** `next`
- **الوصف:** إنشاء دليل المساعدين، تحليل الفجوة، سجل التحديثات، ونظام المهام بثلاث حالات.
- **التحقق:** الملفات موجودة ومترابطة، والخطة مقسمة إلى مهام 10–30 دقيقة.
- **ملاحظات:** إدارة المهام مقفلة على المالك؛ المساعد يقدّم اقتراحات فقط.

## INF-005 — تجهيز Firebase Site ونشر المعاينة

- **تاريخ الإنجاز:** 2026-12-03
- **الفرع:** `next`
- **الوصف:** إنشاء موقع `alzain-academy` داخل مشروع `alzain-digital-platform`، وربط Target `academy`، ونشر نسخة المعاينة.
- **الرابط:** https://alzain-academy.web.app
- **التحقق:** نجح `firebase deploy --only hosting:academy`، والموقع يعرض الصفحة الرئيسية.
- **ملاحظات:** المساعد لا يعدّل إعدادات Firebase ولا ينشر دون موافقة المالك.

## INF-006 — GitHub Actions Preview

- **تاريخ الإنجاز:** 2026-12-03
- **الفرع:** `next`
- **الوصف:** إضافة `.github/workflows/firebase-preview.yml` لإنشاء Firebase Preview URL لكل Pull Request إلى `next`.
- **التحقق:** تم إنشاء الملف ومراجعة الإعدادات.
- **ملاحظات:** يحتاج Secret باسم `FIREBASE_SERVICE_ACCOUNT_ALZAIN_DIGITAL_PLATFORM`.

## INF-007 — GitHub Actions Production

- **تاريخ الإنجاز:** 2026-12-03
- **الفرع:** `next`
- **الوصف:** إضافة `.github/workflows/firebase-production.yml` للنشر اليدوي فقط بعد تأكيد `deploy`.
- **التحقق:** نجح تشغيل Production workflow (run `47040666111`) ونشر الموقع.
- **ملاحظات:** لا يوجد نشر تلقائي عند الدفع إلى `next`. الملف موجود أيضًا على `main` ليظهر في Actions، والتشغيل يختار فرع `next`.

## INF-004 — الأساس البصري

- **تاريخ الإنجاز:** 2026-12-03
- **الوصف:** إعداد ألوان الأكاديمية، خطوط IBM Plex Sans Arabic وInter، RTL، وصفحات مؤقتة للرئيسية والدخول والداشبورد.
- **التحقق:** نجح البناء، والصفحات الثابتة تُولّد.
- **ملاحظات:** سيتم استبدال الصفحات المؤقتة عند نقل واجهة المنصة.

---

## قالب المهمة المكتملة

```md
## TASK-ID — عنوان المهمة

- **تاريخ الإنجاز:** YYYY-MM-DD
- **الفرع:** branch-name
- **Commit/PR:** ...
- **الوصف:** ...
- **التحقق:** ...
- **ملاحظات:** ...
```
