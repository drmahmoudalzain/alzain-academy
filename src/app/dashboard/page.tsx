import {
  BookOpen,
  Download,
  FileBarChart,
  LayoutDashboard,
  Plus,
  Users,
  Video,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import type { NavSection } from "@/components/layout/nav";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/ui/pill";
import { StatCard, StatGrid } from "@/components/ui/stat-card";

const nav: NavSection[] = [
  {
    title: "الرئيسية",
    items: [{ label: "لوحة التحكم", icon: "home", href: "/dashboard" }],
  },
  {
    title: "إدارة الأكاديمية",
    items: [
      { label: "الطلاب", icon: "users" },
      { label: "المقررات", icon: "courses" },
      { label: "المحاضرات", icon: "lectures" },
      { label: "التقارير", icon: "reports" },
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

      <StatGrid className="mt-4">
        <StatCard label="الطلاب" value="—" icon={Users} tone="navy" />
        <StatCard label="المقررات" value="—" icon={BookOpen} tone="gold" />
        <StatCard label="المحاضرات" value="—" icon={Video} tone="info" />
        <StatCard label="التقارير" value="—" icon={FileBarChart} tone="success" />
      </StatGrid>

      <section className="mt-4 rounded-az-md border border-az-line bg-az-surface p-4 shadow-az-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-az-ink">معاينة المكوّنات</h2>
          <Pill tone="gold" dot>
            أزرار وPills
          </Pill>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button>
            <Plus className="h-4 w-4" aria-hidden="true" />
            إضافة طالب
          </Button>
          <Button variant="gold">
            <Download className="h-4 w-4" aria-hidden="true" />
            تصدير
          </Button>
          <Button variant="outline">تعديل</Button>
          <Button variant="ghost">إلغاء</Button>
          <Button variant="danger">حذف</Button>
          <Button variant="success">اعتماد</Button>
          <Button disabled>معطّل</Button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Pill>افتراضي</Pill>
          <Pill tone="navy">كحلي</Pill>
          <Pill tone="gold" dot>
            ذهبي
          </Pill>
          <Pill tone="success" dot>
            نشط
          </Pill>
          <Pill tone="warning" dot>
            معلّق
          </Pill>
          <Pill tone="danger" dot>
            موقوف
          </Pill>
          <Pill tone="info">جديد</Pill>
          <Pill tone="gold" size="md">
            بوابة المالك
          </Pill>
        </div>
      </section>
    </AppShell>
  );
}
