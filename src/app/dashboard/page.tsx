import {
  BookOpen,
  FileBarChart,
  LayoutDashboard,
  Users,
  Video,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import type { NavSection } from "@/components/layout/nav";

const nav: NavSection[] = [
  {
    title: "الرئيسية",
    items: [
      { label: "لوحة التحكم", icon: LayoutDashboard, href: "/dashboard" },
    ],
  },
  {
    title: "إدارة الأكاديمية",
    items: [
      { label: "الطلاب", icon: Users },
      { label: "المقررات", icon: BookOpen },
      { label: "المحاضرات", icon: Video },
      { label: "التقارير", icon: FileBarChart },
    ],
  },
];

export default function DashboardPlaceholder() {
  return (
    <AppShell
      title="لوحة التحكم"
      subtitle="معاينة هيكل المنصة"
      portalLabel="بوابة المالك"
      nav={nav}
      backHref="/"
    >
      <section className="rounded-az-xl bg-[linear-gradient(135deg,var(--az-navy-deep),var(--az-navy-mid))] p-6 text-white shadow-lg sm:p-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-az-gold/35 bg-az-gold/10 px-3 py-1 text-xs font-semibold text-az-gold-light">
          <LayoutDashboard className="h-3.5 w-3.5" />
          لوحة المالك
        </span>
        <h2 className="mt-4 text-2xl font-bold sm:text-3xl">واجهة جديدة قيد النقل</h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-white/65">
          سيتم نقل تجربة منصة الزين الرقمية إلى هذه الواجهة، ثم ربطها ببيانات
          الأكاديمية. هذه صفحة تأكيد أن المشروع الجديد يعمل.
        </p>
      </section>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {["الطلاب", "المقررات", "المحاضرات", "التقارير"].map((label) => (
          <div
            key={label}
            className="rounded-az-md border border-az-line bg-az-surface p-4 shadow-az-sm"
          >
            <p className="text-xs font-semibold text-az-muted">{label}</p>
            <p className="mt-2 text-2xl font-bold text-az-ink">—</p>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
