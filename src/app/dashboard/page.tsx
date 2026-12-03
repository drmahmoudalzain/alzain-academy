import Link from "next/link";
import { ArrowRight, LayoutDashboard, Scale } from "lucide-react";

export default function DashboardPlaceholder() {
  return (
    <main className="min-h-dvh bg-az-bg px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center justify-between gap-4 rounded-az-md border border-az-line bg-az-surface px-4 py-3 shadow-az-sm">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-az-navy text-az-gold-light">
              <Scale className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-az-ink">أكاديمية آل الزين</p>
              <p className="text-[11px] text-az-muted">لوحة التحكم — معاينة</p>
            </div>
          </div>
          <Link
            href="/"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-az-line px-3 text-xs font-semibold text-az-muted"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            رجوع
          </Link>
        </header>

        <section className="mt-5 rounded-az-xl bg-[linear-gradient(135deg,var(--az-navy-deep),var(--az-navy-mid))] p-6 text-white shadow-lg sm:p-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-az-gold/35 bg-az-gold/10 px-3 py-1 text-xs font-semibold text-az-gold-light">
            <LayoutDashboard className="h-3.5 w-3.5" />
            لوحة المالك
          </span>
          <h1 className="mt-4 text-2xl font-bold sm:text-3xl">واجهة جديدة قيد النقل</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/65">
            سيتم نقل تجربة منصة الزين الرقمية إلى هذه الواجهة، ثم ربطها ببيانات
            الأكاديمية. هذه صفحة تأكيد أن المشروع الجديد يعمل.
          </p>
        </section>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {["الطلاب", "المقررات", "المحاضرات", "التقارير"].map((label) => (
            <div
              key={label}
              className="rounded-2xl border border-az-line bg-az-surface p-4 shadow-sm"
            >
              <p className="text-xs font-semibold text-az-muted">{label}</p>
              <p className="mt-2 text-2xl font-bold text-az-ink">—</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
