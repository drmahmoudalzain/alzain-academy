import { ArrowLeft, BookOpen, Scale, ShieldCheck, Smartphone } from "lucide-react";

const stack = ["Next.js 16.4.6", "React 19", "TypeScript", "Tailwind v4"];

export default function Home() {
  return (
    <main className="min-h-dvh bg-[radial-gradient(circle_at_50%_0%,rgba(212,160,23,0.16),transparent_55%),linear-gradient(135deg,var(--az-navy-deep),var(--az-navy-mid))] text-white">
      <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col justify-between px-5 py-8 sm:px-8 lg:px-10">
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
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-white/65">
            نسخة Next.js
          </span>
        </header>

        <section className="grid gap-8 py-14 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-az-gold/35 bg-az-gold/10 px-3 py-1 text-xs font-semibold text-az-gold-light">
              <ShieldCheck className="h-3.5 w-3.5" />
              منصة جديدة — قيد التأسيس
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.25] tracking-tight sm:text-5xl">
              النسخة الرقمية الجديدة
              <span className="block text-az-gold-light">لأكاديمية آل الزين</span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-8 text-white/70 sm:text-base">
              تم إنشاء المشروع الجديد بنجاح. الخطوة التالية هي نقل واجهة منصة الزين
              الرقمية، ثم ربطها ببيانات الأكاديمية وقواعدها الحالية.
            </p>

            <div className="mt-7 flex flex-wrap gap-2">
              {stack.map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-white/12 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-white/70"
                >
                  {item}
                </span>
              ))}
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href="/login/"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-az-gold to-az-gold-light px-5 text-sm font-bold text-az-navy-deep"
              >
                الدخول إلى المعاينة
                <ArrowLeft className="h-4 w-4" />
              </a>
              <a
                href="/dashboard/"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 text-sm font-semibold text-white/80"
              >
                <Smartphone className="h-4 w-4" />
                تجربة لوحة التحكم
              </a>
              <a
                href="/publications/catalog/"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-az-gold/35 bg-az-gold/10 px-5 text-sm font-semibold text-az-gold-light transition-colors hover:bg-az-gold/15"
              >
                <BookOpen className="h-4 w-4" />
                الكتالوج العلمي
              </a>
            </div>
          </div>

          <div className="rounded-[26px] border border-white/12 bg-white/[0.06] p-5 shadow-2xl backdrop-blur-sm">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-az-gold/15 text-az-gold-light">
                <BookOpen className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold">ما الذي سيُنقل أولًا؟</p>
                <p className="text-xs text-white/50">نفس تجربة منصة الزين الرقمية</p>
              </div>
            </div>
            <ul className="mt-4 space-y-3 text-sm text-white/70">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-az-gold" />
                الهيكل والتنقل والواجهات
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-az-gold" />
                البطاقات والجداول والنماذج
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-az-gold" />
                تجربة الجوال أولًا
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-az-gold" />
                ربط بيانات الأكاديمية
              </li>
            </ul>
          </div>
        </section>

        <footer className="flex flex-col gap-2 border-t border-white/10 pt-5 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <span>Firebase Hosting • Static Export</span>
          <span>أكاديمية آل الزين — 2026</span>
        </footer>
      </div>
    </main>
  );
}
