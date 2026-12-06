import {
  ArrowLeft,
  BookOpen,
  FileSearch,
  GraduationCap,
  Library,
  Scale,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";

const portals = [
  {
    title: "بوابة المالك",
    description: "إدارة المستخدمين والمقررات والاختبارات والتقارير والأرشيف.",
    icon: ShieldCheck,
  },
  {
    title: "بوابة الأستاذ",
    description: "المقررات والمحاضرات والتقييمات والتصحيح والنشر العلمي.",
    icon: GraduationCap,
  },
  {
    title: "بوابة الطالب",
    description: "المحاضرات والاختبارات والواجبات والدرجات والنقاط.",
    icon: Users,
  },
  {
    title: "بوابة المساعد",
    description: "متابعة الطلاب والمقررات والمحاضرات والإشعارات.",
    icon: Scale,
  },
];

const features = [
  {
    title: "تقييم موحد",
    description: "اختبارات وواجبات بأسئلة موضوعية ومقالية وتصحيح آلي ويدوي.",
    icon: FileSearch,
  },
  {
    title: "مكتبة رقمية",
    description: "أقسام ومواد وملفات مرتبطة بالمقررات والمسارات الأكاديمية.",
    icon: Library,
  },
  {
    title: "نشر علمي محكّم",
    description: "تقديم الأبحاث، التحكيم المزدوج، قرارات المحرر، وكتالوج منشور.",
    icon: BookOpen,
  },
  {
    title: "مساعد ذكي",
    description: "توليد أسئلة واقتراح تصحيح ومساندة أكاديمية داخل المنصة.",
    icon: Sparkles,
  },
];

export default function Home() {
  return (
    <main className="min-h-dvh bg-az-bg text-az-ink">
      <section className="relative overflow-hidden bg-[radial-gradient(circle_at_50%_0%,rgba(212,160,23,0.18),transparent_55%),linear-gradient(135deg,var(--az-navy-deep),var(--az-navy-mid))] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -end-24 top-10 h-72 w-72 rounded-full bg-az-gold/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -start-24 bottom-0 h-80 w-80 rounded-full bg-az-navy/60 blur-3xl"
        />

        <div className="relative mx-auto w-full max-w-6xl px-5 pb-16 pt-6 sm:px-8 lg:pb-24">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-az-md border border-az-gold/40 bg-az-gold/15 text-az-gold-light">
                <Scale className="h-6 w-6" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-semibold leading-tight">
                  أكاديمية آل الزين
                </span>
                <span className="block text-xs text-white/55">
                  للعلوم القانونية والعدلية
                </span>
              </span>
            </Link>

            <nav className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <Link
                href="/publications/catalog/"
                className="rounded-full border border-white/15 px-3 py-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                الكتالوج العلمي
              </Link>
              <Link
                href="/library/"
                className="rounded-full border border-white/15 px-3 py-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                المكتبة
              </Link>
              <Link
                href="/guide/"
                className="rounded-full border border-white/15 px-3 py-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                دليل المستخدم
              </Link>
              <Link
                href="/login/"
                className="rounded-full bg-az-gold px-4 py-1.5 text-az-navy-deep transition-colors hover:bg-az-gold-light"
              >
                تسجيل الدخول
              </Link>
            </nav>
          </header>

          <div className="mt-14 grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-az-gold/35 bg-az-gold/10 px-3 py-1 text-[11px] font-semibold text-az-gold-light">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                منصة أكاديمية متكاملة
              </span>
              <h1 className="mt-5 text-4xl font-bold leading-[1.3] tracking-tight sm:text-5xl">
                بوابة واحدة
                <span className="block text-az-gold-light">
                  لعلوم القانون والعدل
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-sm leading-8 text-white/70 sm:text-base">
                مساحة رقمية تجمع بوابات المالك والأستاذ والطالب والمساعد
                الإداري، مع إدارة المقررات والمحاضرات والتقييمات والمكتبة
                والنشر العلمي المحكّم والمحتوى الأكاديمي.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/login/"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-az-md bg-gradient-to-l from-az-gold to-az-gold-light px-5 text-sm font-bold text-az-navy-deep transition-opacity hover:opacity-90"
                >
                  الدخول إلى المنصة
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/publications/catalog/"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-az-md border border-az-gold/35 bg-az-gold/10 px-5 text-sm font-semibold text-az-gold-light transition-colors hover:bg-az-gold/15"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  استكشف الكتالوج العلمي
                </Link>
              </div>

              <dl className="mt-10 grid max-w-xl grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                {[
                  ["4", "بوابات"],
                  ["3", "مسارات تقييم"],
                  ["1", "مكتبة رقمية"],
                  ["DOI", "نشر موثّق"],
                ].map(([value, label]) => (
                  <div
                    key={label}
                    className="rounded-az-md border border-white/10 bg-white/[0.06] px-3 py-2.5"
                  >
                    <dt className="text-white/50">{label}</dt>
                    <dd className="mt-0.5 text-lg font-bold text-az-gold-light">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="rounded-[26px] border border-white/12 bg-white/[0.06] p-5 shadow-2xl backdrop-blur-sm">
              <div className="flex items-center gap-3 border-b border-white/10 pb-4">
                <span className="grid h-10 w-10 place-items-center rounded-az-md bg-az-gold/15 text-az-gold-light">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold">بوابات حسب الدور</p>
                  <p className="text-xs text-white/50">
                    كل مستخدم يرى ما يخصه فقط
                  </p>
                </div>
              </div>

              <ul className="mt-4 space-y-2.5">
                {portals.map((portal) => {
                  const Icon = portal.icon;
                  return (
                    <li
                      key={portal.title}
                      className="flex items-start gap-3 rounded-az-md border border-white/10 bg-white/[0.04] px-3 py-2.5"
                    >
                      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-az-surface/10 text-az-gold-light">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span>
                        <span className="block text-xs font-bold text-white/90">
                          {portal.title}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-5 text-white/50">
                          {portal.description}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-az-ink">
              مكوّنات المنصة
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-7 text-az-muted">
              أدوات أكاديمية وإدارية مترابطة تغطي رحلة الطالب والأستاذ
              والإدارة من التسجيل إلى التخرّج والنشر.
            </p>
          </div>
          <Link
            href="/login/"
            className="text-xs font-bold text-az-info hover:underline"
          >
            الدخول إلى بوابتك
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.title}
                className="rounded-az-md border border-az-line bg-az-surface p-5 shadow-az-sm"
              >
                <span className="grid h-10 w-10 place-items-center rounded-az-md bg-az-navy/5 text-az-navy">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-sm font-bold text-az-ink">
                  {feature.title}
                </h3>
                <p className="mt-1.5 text-xs leading-6 text-az-muted">
                  {feature.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 pb-14 sm:px-8 sm:pb-20">
        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-az-lg border border-az-line bg-az-surface p-6 shadow-az-sm sm:p-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-az-gold/30 bg-az-gold/10 px-3 py-1 text-[11px] font-semibold text-az-gold-dark">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              النشر العلمي
            </span>
            <h2 className="mt-4 text-xl font-bold leading-8 text-az-ink">
              أبحاث محكّمة وكتالوج علمي متاح للقرّاء
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-7 text-az-muted">
              يقدّم الأستاذ بحثه، ويتابع قرارات المحرر والتحكيم، ثم يُنشر
              البحث مع بياناته الببليوغرافية وDOI في الكتالوج العام.
            </p>
            <Link
              href="/publications/catalog/"
              className="mt-5 inline-flex items-center gap-2 rounded-az-sm border border-az-line bg-az-surface px-4 py-2 text-xs font-bold text-az-ink transition-colors hover:border-az-gold/50 hover:bg-az-gold/5"
            >
              زيارة الكتالوج العلمي
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="rounded-az-lg border border-az-line bg-az-navy p-6 text-white shadow-az-sm sm:p-8">
            <h2 className="text-lg font-bold">هل لديك حساب؟</h2>
            <p className="mt-2 text-xs leading-6 text-white/60">
              سجّل الدخول برمز المنصة وكلمة المرور للوصول إلى بوابتك
              الأكاديمية ومتابعة مهامك.
            </p>
            <Link
              href="/login/"
              className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-az-sm bg-az-gold px-4 text-xs font-bold text-az-navy-deep transition-colors hover:bg-az-gold-light"
            >
              تسجيل الدخول
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-az-line bg-az-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-5 py-6 text-xs text-az-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-az-navy/5 text-az-navy">
              <Scale className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-bold text-az-ink">
                أكاديمية آل الزين
              </span>
              <span className="block text-[10px]">
                للعلوم القانونية والعدلية — 2026
              </span>
            </span>
          </div>

          <nav className="flex flex-wrap items-center gap-4">
            <Link href="/publications/catalog/" className="hover:text-az-ink">
              الكتالوج العلمي
            </Link>
            <Link href="/library/" className="hover:text-az-ink">
              المكتبة
            </Link>
            <Link href="/guide/" className="hover:text-az-ink">
              دليل المستخدم
            </Link>
            <Link href="/login/" className="font-semibold text-az-ink">
              تسجيل الدخول
            </Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}
