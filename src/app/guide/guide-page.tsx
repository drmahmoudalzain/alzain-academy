"use client";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FileSearch,
  GraduationCap,
  Library,
  MessageSquare,
  Printer,
  Scale,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { portalKeyFor } from "@/lib/auth/login";
import { useAuth } from "@/lib/auth/session";
import { PORTALS } from "@/lib/portals";

const TOC = [
  { href: "#start", label: "البداية والدخول" },
  { href: "#portals", label: "البوابات الأربع" },
  { href: "#owner", label: "بوابة المالك" },
  { href: "#teacher", label: "بوابة الأستاذ" },
  { href: "#student", label: "بوابة الطالب" },
  { href: "#assessment", label: "التقييم والنقاط" },
  { href: "#library", label: "المكتبة والنشر العلمي" },
  { href: "#forum-ai", label: "المنتدى والمساعد الذكي" },
  { href: "#faq", label: "الأسئلة الشائعة" },
];

const portals = [
  {
    title: "بوابة المالك",
    icon: ShieldCheck,
    description:
      "إدارة المستخدمين والموظفين والطلاب والمقررات والمحاضرات والتقييمات والتقارير والأرشيف.",
  },
  {
    title: "بوابة الأستاذ",
    icon: GraduationCap,
    description:
      "المقررات المسندة والمحاضرات والاختبارات والواجبات والتصحيح والنشر العلمي.",
  },
  {
    title: "بوابة الطالب",
    icon: Users,
    description:
      "المقررات والمحاضرات والاختبارات أو الواجبات والدرجات والنقاط والمكتبة.",
  },
  {
    title: "بوابة المساعد",
    icon: Scale,
    description:
      "متابعة الطلاب والمقررات والمحاضرات والإشعارات والمساعد الذكي.",
  },
];

const assessmentRows = [
  ["مباشرة / إلكترونية", "10", "10", "10", "30"],
  ["مسجّلة", "—", "—", "30", "30"],
];

export function GuidePage() {
  const router = useRouter();
  const { profile } = useAuth();
  const portalKey = portalKeyFor(profile?.role, profile?.platform_id);
  const homeHref = portalKey ? PORTALS[portalKey].homeHref : "/";
  const homeLabel = portalKey ? "بوابتي" : "الرئيسية";
  const loginHref = portalKey ? homeHref : "/login/";

  function goBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(homeHref);
  }

  return (
    <main className="min-h-dvh bg-az-bg text-az-ink">
      <section className="relative overflow-hidden bg-[radial-gradient(circle_at_50%_0%,rgba(212,160,23,0.16),transparent_55%),linear-gradient(135deg,var(--az-navy-deep),var(--az-navy-mid))] text-white">
        <div className="relative mx-auto w-full max-w-6xl px-5 pb-10 pt-6 sm:px-8">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <Link href={homeHref} className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-az-md border border-az-gold/40 bg-az-gold/15 text-az-gold-light">
                <Scale className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-bold leading-tight">
                  أكاديمية آل الزين
                </span>
                <span className="block text-[11px] text-white/55">
                  للعلوم القانونية والعدلية
                </span>
              </span>
            </Link>

            <nav className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <button
                type="button"
                onClick={goBack}
                className="rounded-full border border-white/15 px-3 py-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                رجوع
              </button>
              <Link
                href={homeHref}
                className="rounded-full border border-white/15 px-3 py-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                {homeLabel}
              </Link>
              <Link
                href="/publications/catalog/"
                className="rounded-full border border-white/15 px-3 py-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                الكتالوج العلمي
              </Link>
              <Link
                href={loginHref}
                className="rounded-full bg-az-gold px-3 py-1.5 text-az-navy-deep transition-colors hover:bg-az-gold-light"
              >
                {portalKey ? "الدخول إلى بوابتي" : "تسجيل الدخول"}
              </Link>
            </nav>
          </header>

          <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-az-gold/35 bg-az-gold/10 px-3 py-1 text-[11px] font-semibold text-az-gold-light">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                مرجع سريع
              </span>
              <h1 className="mt-4 text-3xl font-bold leading-[1.35] sm:text-4xl">
                دليل استخدام المنصة
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-8 text-white/65">
                يشرح هذا الدليل البوابات الأربع، والدخول، والصلاحيات، وطريقة
                التقييم والنقاط، والمكتبة، ومسار النشر العلمي.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button variant="gold" onClick={() => window.print()}>
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  طباعة الدليل
                </Button>
                <Button variant="outline" onClick={goBack}>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  العودة إلى الصفحة السابقة
                </Button>
              </div>
            </div>

            <nav
              aria-label="فهرس الدليل"
              className="rounded-az-md border border-white/12 bg-white/[0.06] p-4"
            >
              <p className="text-xs font-bold text-white/80">محتويات الدليل</p>
              <ul className="mt-3 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
                {TOC.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      className="flex items-center gap-2 rounded-az-sm px-2 py-1.5 text-[11px] text-white/60 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <span className="h-1 w-1 rounded-full bg-az-gold" />
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-4xl space-y-6 px-5 py-10 sm:px-8 sm:py-14">
        <section id="start" className="scroll-mt-6">
          <SectionHead number="١" title="البداية والدخول" />
          <div className="mt-4 space-y-4 text-sm leading-8 text-az-muted">
            <p>
              الحسابات تُنشأ من الإدارة فقط. الدخول يتم برمز المنصة وكلمة
              المرور، وليس بالبريد الإلكتروني. البريد الإلكتروني اختياري
              للمراسلة، ويمكن تركه فارغًا عند إنشاء الحساب.
            </p>
            <div className="rounded-az-md border border-az-warn/25 bg-az-warn-bg px-4 py-3 text-xs leading-6 text-az-warn">
              <strong>أول دخول:</strong> قد تُطلب منك كلمة مرور جديدة. احتفظ
              ببيانات الدخول ولا تشاركها مع أي شخص.
            </div>
            <ol className="space-y-2 rounded-az-md border border-az-line bg-az-surface p-4 text-xs leading-6">
              <li>استلم رمز المنصة وكلمة المرور من الإدارة.</li>
              <li>افتح صفحة الدخول وأدخل الرمز وكلمة المرور.</li>
              <li>ستُوجَّه تلقائيًا إلى بوابة دورك.</li>
              <li>يمكنك فتح هذا الدليل في أي وقت من قائمة بوابتك.</li>
            </ol>
          </div>
        </section>

        <section id="portals" className="scroll-mt-6">
          <SectionHead number="٢" title="البوابات الأربع" />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {portals.map((portal) => {
              const Icon = portal.icon;
              return (
                <article
                  key={portal.title}
                  className="rounded-az-md border border-az-line bg-az-surface p-4 shadow-az-sm"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-az-md bg-az-navy/5 text-az-navy">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="mt-3 text-sm font-bold text-az-ink">
                    {portal.title}
                  </h3>
                  <p className="mt-1 text-xs leading-6 text-az-muted">
                    {portal.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <section id="owner" className="scroll-mt-6">
          <SectionHead number="٣" title="بوابة المالك" />
          <GuideCard
            icon={ShieldCheck}
            title="إدارة المنصة"
            items={[
              "إنشاء المستخدمين والموظفين والطلاب، وتفعيل الحسابات أو إيقافها.",
              "إدارة المقررات والمحاضرات والاختبارات والواجبات والتقييمات.",
              "إدارة المكتبة والنشر العلمي وقرارات التحكيم.",
              "تصدير قائمة الطلاب إلى Excel أو Word أو PDF مع النقاط والتفاصيل.",
              "التقارير والأرشيف واستعادة السجلات المحذوفة.",
              "تعديل اسم المنصة ووصفها والعلامة المائية ونموذج المساعد الذكي.",
              "تعديل النقاط المستهدفة وحد النجاح وعدد المحاضرات والواجبات ومصادر النقاط.",
              "بعد تعديل السياسات، أعد احتساب النتائج من صفحة العام الدراسي.",
            ]}
          />
          <div className="mt-3 rounded-az-md border border-az-line bg-az-surface p-4 text-xs leading-6 text-az-muted">
            <strong className="text-az-ink">الحذف والاستعادة:</strong> عند حذف
            مستخدم أو مقرر أو محاضرة أو اختبار مع بياناته المرتبطة، تُحفظ نسخة
            كاملة في الأرشيف ويمكن استعادتها من بوابة المالك.
          </div>
        </section>

        <section id="teacher" className="scroll-mt-6">
          <SectionHead number="٤" title="بوابة الأستاذ" />
          <GuideCard
            icon={GraduationCap}
            title="التدريس والتقييم"
            items={[
              "إدارة المقررات المسندة والمحاضرات وروابط البث والتسجيل.",
              "فتح التحضير ورمز الحضور ومتابعة حضور الطلاب.",
              "إنشاء الاختبارات والواجبات وأسئلتها ونشرها وتصحيحها.",
              "توليد أسئلة بالذكاء الاصطناعي واقتراح تصحيح المقالي داخل أدوات التقييم.",
              "متابعة درجات الطلاب ونقاط المحاضرات.",
              "تصدير طلاب مقرراتك إلى Excel أو Word أو PDF مع بياناتهم ونقاطهم.",
              "تقديم الأبحاث ومتابعة التحكيم والتعديلات المطلوبة.",
            ]}
          />
        </section>

        <section id="student" className="scroll-mt-6">
          <SectionHead number="٥" title="بوابة الطالب" />
          <GuideCard
            icon={Users}
            title="التعلّم والمتابعة"
            items={[
              "لوحة التحكم تعرض المقررات والمحاضرات والاختبارات القادمة.",
              "المحاضرات تعرض المحتوى وروابط البث والتسجيل.",
              "البكالوريوس يستخدم الاختبارات، وبقية المسارات تستخدم الواجبات.",
              "الدرجات والنقاط تعرض التحصيل وتفصيل نقاط المحاضرات.",
              "المكتبة والكتالوج العلمي والمنتدى والإشعارات.",
            ]}
          />
        </section>

        <section id="assessment" className="scroll-mt-6">
          <SectionHead number="٦" title="التقييم والنقاط" />
          <p className="mt-3 text-sm leading-8 text-az-muted">
            الدرجة النهائية لكل مادة من 300 نقطة. تُحسب أول 10 محاضرات فقط،
            ولكل محاضرة سقف ثابت لا تتجاوزه كثرة الأسئلة.
          </p>
          <div className="mt-4 overflow-x-auto rounded-az-md border border-az-line bg-az-surface">
            <table className="w-full text-xs">
              <thead className="bg-az-subtle text-az-muted">
                <tr>
                  <th className="px-3 py-2 text-start">نوع المحاضرة</th>
                  <th className="px-3 py-2 text-center">الحضور</th>
                  <th className="px-3 py-2 text-center">التفاعل</th>
                  <th className="px-3 py-2 text-center">الاختبار</th>
                  <th className="px-3 py-2 text-center">السقف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-az-line">
                {assessmentRows.map((row) => (
                  <tr key={row[0]}>
                    {row.map((cell, index) => (
                      <td
                        key={`${row[0]}-${index}`}
                        className={
                          index === 0
                            ? "px-3 py-2 font-semibold text-az-ink"
                            : "px-3 py-2 text-center text-az-muted"
                        }
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 grid gap-2 text-xs leading-6 text-az-muted sm:grid-cols-2">
            <p className="rounded-az-md border border-az-line bg-az-surface p-3">
              <Star className="me-1 inline h-3.5 w-3.5 text-az-gold" />
              نقاط الحضور والتفاعل والاختبار تُحسب داخل المحاضرة.
            </p>
            <p className="rounded-az-md border border-az-line bg-az-surface p-3">
              <ClipboardList className="me-1 inline h-3.5 w-3.5 text-az-gold" />
              الواجبات تُستخدم في مسارات المعادلة والخارجي والدراسات العليا.
            </p>
          </div>
        </section>

        <section id="library" className="scroll-mt-6">
          <SectionHead number="٧" title="المكتبة والنشر العلمي" />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <GuideCard
              icon={Library}
              title="المكتبة"
              items={[
                "تصفح الأقسام والمواد والملفات.",
                "البحث في المكتبة وفتح الملفات المصرح بها.",
                "إدارة المكتبة متاحة للمالك والمساعد.",
              ]}
            />
            <GuideCard
              icon={FileSearch}
              title="النشر العلمي"
              items={[
                "الأستاذ يقدّم البحث ويرفع ملفه.",
                "المالك يسند المحكّمين ويصدر القرار.",
                "المؤلف يتابع التعديلات والنسخ المعدلة.",
                "الكتالوج العام يعرض الأبحاث المنشورة والاقتباس وDOI.",
              ]}
            />
          </div>
        </section>

        <section id="forum-ai" className="scroll-mt-6">
          <SectionHead number="٨" title="المنتدى والمساعد الذكي" />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <GuideCard
              icon={MessageSquare}
              title="المنتدى العام"
              items={[
                "مساحة نقاش واحدة لجميع أعضاء المنصة.",
                "يمكنك كتابة رسالة حتى 2000 حرف، وحد أقصى 5 رسائل في الدقيقة.",
                "يمكنك حذف رسالتك، وللمالك والمساعد حذف أي رسالة.",
                "الرسائل تظهر للجميع، فلا تضع بيانات خاصة أو سرية.",
              ]}
            />
            <GuideCard
              icon={Sparkles}
              title="المساعد الذكي"
              items={[
                "المحادثة العامة متاحة للمالك والمساعد الإداري فقط.",
                "الأستاذ يستخدم توليد الأسئلة داخل محرر الاختبار، واقتراح تصحيح المقالي.",
                "بوابة الطالب لا تعرض المساعد الذكي.",
                "الإجابات إرشادية وتحتاج مراجعة بشرية قبل الاعتماد.",
              ]}
            />
          </div>
        </section>

        <section id="faq" className="scroll-mt-6">
          <SectionHead number="٩" title="الأسئلة الشائعة" />
          <div className="mt-4 space-y-2">
            {[
              [
                "هل الدخول بالبريد الإلكتروني؟",
                "لا. الدخول برمز المنصة وكلمة المرور. يمكنك إضافة بريد تواصل اختياري من «حسابي» للتواصل فقط، ولا يُستخدم للدخول.",
              ],
              [
                "كيف أحصل على حساب؟",
                "من الإدارة فقط. لا يمكن إنشاء حساب من صفحة الدخول.",
              ],
              [
                "لماذا لا تظهر نقاط محاضرة؟",
                "تأكد من تسجيل الحضور بالرمز، ومن أن المحاضرة ضمن أول 10 محاضرات.",
              ],
              [
                "كيف أرجع من دليل المستخدم؟",
                "استخدم زر «رجوع» أو «العودة إلى الصفحة السابقة»؛ ستعود إلى صفحتك دون تسجيل دخول جديد.",
              ],
              [
                "كيف أستعيد سجلًا محذوفًا؟",
                "من بوابة المالك → الأرشيف، اختر السجل ثم «استعادة».",
              ],
              [
                "كيف أضيف صورة شخصية؟",
                "من «حسابي» → البيانات الشخصية، اختر صورة PNG أو JPG أو WebP بحجم أقصى 2 م.ب. الصورة اختيارية ويمكن إزالتها في أي وقت.",
              ],
            ].map(([question, answer]) => (
              <details
                key={question}
                className="rounded-az-md border border-az-line bg-az-surface px-4 py-3"
              >
                <summary className="cursor-pointer text-xs font-bold text-az-ink">
                  {question}
                </summary>
                <p className="mt-2 text-xs leading-6 text-az-muted">{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="rounded-az-lg border border-az-line bg-az-navy p-6 text-white">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold">هل تحتاج مساعدة إضافية؟</h2>
              <p className="mt-1 text-xs leading-6 text-white/60">
                راجع إدارة الأكاديمية لإعادة تعيين كلمة المرور أو تصحيح بيانات
                الحساب.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="gold" onClick={goBack}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                العودة
              </Button>
              <Link
                href={homeHref}
                className="inline-flex min-h-10 items-center justify-center rounded-az-sm border border-white/20 px-4 text-xs font-semibold text-white/80 hover:bg-white/10"
              >
                {homeLabel}
              </Link>
            </div>
          </div>
        </section>
      </div>

      <footer className="border-t border-az-line bg-az-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-5 text-[11px] text-az-muted sm:px-8">
          <span>أكاديمية آل الزين للعلوم القانونية والعدلية — 2026</span>
          <Link href="/publications/catalog/" className="hover:text-az-ink">
            الكتالوج العلمي
          </Link>
        </div>
      </footer>
    </main>
  );
}

function SectionHead({ number, title }: { number: string; title: string }) {
  return (
    <div className="flex items-center gap-3 border-b border-az-line pb-3">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-az-gold/15 text-xs font-bold text-az-gold-dark">
        {number}
      </span>
      <h2 className="text-lg font-bold text-az-ink">{title}</h2>
    </div>
  );
}

function GuideCard({
  icon: Icon,
  title,
  items,
}: {
  icon: typeof CheckCircle2;
  title: string;
  items: string[];
}) {
  return (
    <article className="mt-3 rounded-az-md border border-az-line bg-az-surface p-4 shadow-az-sm">
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-az-md bg-az-navy/5 text-az-navy">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <h3 className="text-sm font-bold text-az-ink">{title}</h3>
      </div>
      <ul className="mt-3 space-y-2">
        {items.map((item) => (
          <li
            key={item}
            className="flex items-start gap-2 text-xs leading-6 text-az-muted"
          >
            <CheckCircle2
              className="mt-1 h-3.5 w-3.5 shrink-0 text-az-ok"
              aria-hidden="true"
            />
            {item}
          </li>
        ))}
      </ul>
    </article>
  );
}
