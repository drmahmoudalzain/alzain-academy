import {
  ArrowLeft,
  BookOpen,
  ClipboardList,
  FileText,
  GraduationCap,
  Scale,
  ShieldCheck,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

const ROLES: Array<{
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
}> = [
  {
    label: "المالك والإدارة",
    description: "إدارة المنصة والمستخدمين والتقييمات والتقارير.",
    href: "/login/?next=%2Fowner",
    icon: ShieldCheck,
  },
  {
    label: "الأستاذ",
    description: "مقرراتك ومحاضراتك واختباراتك وواجباتك وطلابك.",
    href: "/login/?next=%2Fteacher",
    icon: GraduationCap,
  },
  {
    label: "المساعد الإداري",
    description: "متابعة الطلاب والمقررات والمحاضرات.",
    href: "/login/?next=%2Fassistant",
    icon: UserCog,
  },
  {
    label: "الطالب",
    description: "مقرراتك ومحاضراتك واختباراتك وواجباتك ودرجاتك.",
    href: "/login/?next=%2Fstudent",
    icon: Users,
  },
];

const ASSESSMENTS: Array<{
  label: string;
  description: string;
  examsHref: string;
  assignmentsHref: string;
  icon: LucideIcon;
}> = [
  {
    label: "بوابة المالك",
    description: "تحرير اختبارات جميع المقررات وواجبات المسارات الأخرى.",
    examsHref: "/owner/exams/",
    assignmentsHref: "/owner/assignments/",
    icon: ShieldCheck,
  },
  {
    label: "بوابة الأستاذ",
    description: "تحرير اختبارات وواجبات المقررات المسندة إليك.",
    examsHref: "/teacher/exams/",
    assignmentsHref: "/teacher/assessments/",
    icon: GraduationCap,
  },
];

function LoginLink({
  next,
  children,
  className,
}: {
  next: string;
  children: ReactNode;
  className: string;
}) {
  return (
    <Link href={`/login/?next=${encodeURIComponent(next)}`} className={className}>
      {children}
    </Link>
  );
}

export default function Home() {
  return (
    <main className="min-h-dvh bg-[radial-gradient(circle_at_50%_0%,rgba(212,160,23,0.16),transparent_55%),linear-gradient(135deg,var(--az-navy-deep),var(--az-navy-mid))] text-white">
      <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5 py-8 sm:px-8 lg:px-10">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl border border-az-gold/40 bg-az-gold/15 text-az-gold-light">
              <Scale className="h-6 w-6" />
            </span>
            <div>
              <p className="font-semibold leading-tight">أكاديمية آل الزين</p>
              <p className="text-xs text-white/55">للعلوم القانونية والعدلية</p>
            </div>
          </div>
          <Link
            href="/login/"
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 text-xs font-semibold text-white/80 transition-colors hover:bg-white/10"
          >
            تسجيل الدخول
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
        </header>

        <section className="grid gap-8 py-14 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-az-gold/35 bg-az-gold/10 px-3 py-1 text-xs font-semibold text-az-gold-light">
              <ShieldCheck className="h-3.5 w-3.5" />
              المنصة الرقمية للأكاديمية
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.25] tracking-tight sm:text-5xl">
              بوابة واحدة
              <span className="block text-az-gold-light">
                لكل أدوار الأكاديمية
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-8 text-white/70 sm:text-base">
              المقررات والمحاضرات والاختبارات والواجبات والنتائج في مكان واحد.
              سجّل الدخول برمز المنصة للوصول إلى بوابتك حسب صلاحيات حسابك.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/login/"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-az-gold to-az-gold-light px-5 text-sm font-bold text-az-navy-deep"
              >
                الدخول إلى النظام
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <a
                href="#assessments"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10"
              >
                <FileText className="h-4 w-4" />
                الاختبارات والواجبات
              </a>
            </div>
          </div>

          <div className="rounded-[26px] border border-white/12 bg-white/[0.06] p-5 shadow-2xl backdrop-blur-sm">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-az-gold/15 text-az-gold-light">
                <BookOpen className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold">ماذا تجد داخل المنصة؟</p>
                <p className="text-xs text-white/50">تجربة واحدة لكل البوابات</p>
              </div>
            </div>
            <ul className="mt-4 space-y-3 text-sm text-white/70">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-az-gold" />
                المقررات والمحاضرات والمواد العلمية
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-az-gold" />
                الاختبارات والواجبات والتصحيح
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-az-gold" />
                الدرجات والنقاط والتقارير
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-az-gold" />
                متابعة الطلاب والموظفين
              </li>
            </ul>
          </div>
        </section>

        <section aria-labelledby="roles-title" className="pb-10">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="roles-title" className="text-2xl font-bold">
                ادخل إلى مساحة عملك
              </h2>
              <p className="mt-1 text-sm text-white/55">
                اختر بوابتك ثم سجّل الدخول برمز المنصة.
              </p>
            </div>
            <Link
              href="/login/"
              className="text-xs font-semibold text-az-gold-light underline-offset-4 hover:underline"
            >
              دخول موحّد
            </Link>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {ROLES.map((role) => {
              const Icon = role.icon;
              return (
                <Link
                  key={role.label}
                  href={role.href}
                  className="group rounded-az-lg border border-white/12 bg-white/[0.06] p-4 transition-colors hover:border-az-gold/50 hover:bg-white/[0.1]"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-az-gold/15 text-az-gold-light">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-sm font-bold text-white">
                    {role.label}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-white/55">
                    {role.description}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-az-gold-light">
                    دخول
                    <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <section
          id="assessments"
          aria-labelledby="assessments-title"
          className="pb-12"
        >
          <div className="rounded-az-xl border border-az-gold/25 bg-white/[0.05] p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="assessments-title" className="text-2xl font-bold">
                  الاختبارات والواجبات
                </h2>
                <p className="mt-1 max-w-2xl text-sm leading-7 text-white/60">
                  للمالك والأستاذ: أنشئ الاختبارات، أضف الأسئلة، اضبط النشر
                  والمحاولات، وأدر واجبات المسارات الأخرى.
                </p>
              </div>
              <span className="rounded-full border border-az-gold/35 bg-az-gold/10 px-3 py-1 text-xs font-semibold text-az-gold-light">
                مساحة العمل
              </span>
            </div>

            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {ASSESSMENTS.map((entry) => {
                const Icon = entry.icon;
                return (
                  <div
                    key={entry.label}
                    className="rounded-az-lg border border-white/12 bg-az-navy-deep/40 p-4"
                  >
                    <div className="flex items-center gap-2">
                      <span className="grid h-9 w-9 place-items-center rounded-lg bg-az-gold/15 text-az-gold-light">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-bold">{entry.label}</p>
                        <p className="text-xs text-white/50">
                          {entry.description}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <LoginLink
                        next={entry.examsHref}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-az-gold px-3 text-xs font-bold text-az-navy-deep transition-colors hover:bg-az-gold-light"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        تحرير الاختبارات
                      </LoginLink>
                      <LoginLink
                        next={entry.assignmentsHref}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white/80 transition-colors hover:bg-white/10"
                      >
                        <ClipboardList className="h-3.5 w-3.5" />
                        الواجبات
                      </LoginLink>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <footer className="mt-auto flex flex-col gap-2 border-t border-white/10 pt-5 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <span>أكاديمية آل الزين للعلوم القانونية والعدلية</span>
          <span>© 2026 — جميع الحقوق محفوظة</span>
        </footer>
      </div>
    </main>
  );
}
