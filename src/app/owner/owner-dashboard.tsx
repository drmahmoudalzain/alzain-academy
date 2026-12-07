"use client";

import {
  AlertCircle,
  BookOpen,
  BookPlus,
  ClipboardList,
  FileBarChart,
  FileText,
  RefreshCw,
  Scale,
  Settings,
  UserPlus,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SkeletonStatCard } from "@/components/ui/skeleton";
import { StatCard, StatGrid, type StatTone } from "@/components/ui/stat-card";
import { useAuth } from "@/lib/auth/session";
import { formatCount } from "@/lib/owner/format";
import { useOwnerDashboard } from "@/lib/owner/use-owner-dashboard";
import { OwnerActivity } from "./owner-activity";

const ACTIONS: Array<{
  label: string;
  icon: LucideIcon;
  href: string;
}> = [
  { label: "إضافة مستخدم", icon: UserPlus, href: "/owner/users" },
  { label: "إنشاء مقرر", icon: BookPlus, href: "/owner/courses" },
  { label: "تسجيل الطلاب", icon: Users, href: "/owner/enrollments" },
  { label: "تحرير الاختبارات", icon: FileText, href: "/owner/exams" },
  {
    label: "الواجبات",
    icon: ClipboardList,
    href: "/owner/assignments",
  },
  {
    label: "تقرير التقييمات",
    icon: FileBarChart,
    href: "/owner/assessments",
  },
  { label: "الإعدادات", icon: Settings, href: "/owner/settings" },
];

type StatItem = {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone: StatTone;
};

export function OwnerDashboard() {
  const { profile } = useAuth();
  const { status, data, refresh } = useOwnerDashboard();
  const counts = data?.counts;
  const loading = status === "loading";

  const firstName = profile?.name?.trim().split(/\s+/)[0] || "أستاذي";

  const summaryParts = counts
    ? [
        counts.students !== null
          ? `${formatCount(counts.students)} طالبًا`
          : null,
        counts.courses !== null
          ? `${formatCount(counts.courses)} مقررًا نشطًا`
          : null,
        counts.lectures !== null
          ? `${formatCount(counts.lectures)} محاضرة`
          : null,
        counts.assessments !== null
          ? `${formatCount(counts.assessments)} اختبارًا وواجبًا`
          : null,
      ].filter((part): part is string => Boolean(part))
    : [];

  const intro = loading
    ? "جارٍ تحميل إحصاءات المنصة من قاعدة البيانات…"
    : status === "error" || !counts
      ? "تعذّر تحميل بعض الإحصاءات الآن. أعد المحاولة من زر التحديث."
      : summaryParts.length > 0
        ? `نظرة عامة على البوابات الأربع: ${summaryParts.join(" · ")}.`
        : "لا توجد بيانات كافية لعرض الملخص بعد.";

  const stats: StatItem[] = [
    {
      label: "إجمالي الطلاب",
      value: counts ? formatCount(counts.students) : "—",
      hint:
        counts && counts.activeStudents !== null
          ? `النشطون: ${formatCount(counts.activeStudents)}`
          : undefined,
      icon: Users,
      tone: "navy",
    },
    {
      label: "المقررات النشطة",
      value: counts ? formatCount(counts.courses) : "—",
      hint: "غير المؤرشفة",
      icon: BookOpen,
      tone: "gold",
    },
    {
      label: "المحاضرات",
      value: counts ? formatCount(counts.lectures) : "—",
      hint: "إجمالي المحاضرات",
      icon: Video,
      tone: "info",
    },
    {
      label: "الاختبارات والواجبات",
      value: counts ? formatCount(counts.assessments) : "—",
      hint: "مجموع النوعين",
      icon: FileBarChart,
      tone: "success",
    },
  ];

  return (
    <div className="space-y-4">
      <section
        aria-labelledby="owner-greeting"
        className="relative overflow-hidden rounded-az-xl border border-az-gold/25 bg-[linear-gradient(135deg,var(--az-navy-deep),var(--az-navy-mid))] p-6 text-white shadow-az-lg sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -end-10 -top-10 h-48 w-48 rounded-full bg-az-gold/10 blur-2xl"
        />

        <div className="relative flex items-start justify-between gap-4">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-az-gold/35 bg-az-gold/10 px-3 py-1 text-xs font-semibold text-az-gold-light">
              بوابة المالك · إدارة البوابات الأربع
            </span>
            <h2
              id="owner-greeting"
              className="mt-4 text-2xl font-bold leading-tight sm:text-3xl"
            >
              أهلاً بك، {firstName}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-white/65">
              {intro}
            </p>
          </div>

          <span
            aria-hidden="true"
            className="hidden h-16 w-16 shrink-0 place-items-center rounded-az-lg border border-az-gold/30 bg-az-gold/10 text-az-gold-light sm:grid"
          >
            <Scale className="h-8 w-8" />
          </span>
        </div>
      </section>

      <section
        aria-label="إدارة التقييمات"
        className="grid gap-3 sm:grid-cols-3"
      >
        <Link
          href="/owner/exams"
          className="flex items-center gap-3 rounded-az-lg border border-az-gold/30 bg-az-gold/5 px-4 py-3 transition-colors hover:border-az-gold/60 hover:bg-az-gold/10"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-az-surface text-az-gold-dark shadow-az-sm">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-az-ink">
              تحرير الاختبارات
            </span>
            <span className="mt-0.5 block text-[11px] text-az-muted">
              إنشاء اختبار، إعداداته، وأسئلته
            </span>
          </span>
        </Link>

        <Link
          href="/owner/assignments"
          className="flex items-center gap-3 rounded-az-lg border border-az-gold/30 bg-az-gold/5 px-4 py-3 transition-colors hover:border-az-gold/60 hover:bg-az-gold/10"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-az-surface text-az-gold-dark shadow-az-sm">
            <ClipboardList className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-az-ink">
              الواجبات
            </span>
            <span className="mt-0.5 block text-[11px] text-az-muted">
              تأليف واجبات المسارات الأخرى 10/300
            </span>
          </span>
        </Link>

        <Link
          href="/owner/assessments"
          className="flex items-center gap-3 rounded-az-lg border border-az-line bg-az-subtle px-4 py-3 transition-colors hover:border-az-gold/50 hover:bg-az-gold/10"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-az-surface text-az-muted shadow-az-sm">
            <FileBarChart className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-az-ink">
              تقرير التقييمات
            </span>
            <span className="mt-0.5 block text-[11px] text-az-muted">
              النشر والتسليمات وامتثال 10/300
            </span>
          </span>
        </Link>
      </section>

      <section aria-labelledby="owner-stats-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="owner-stats-title" className="text-sm font-bold text-az-ink">
            إحصاءات المنصة
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void refresh()}
            disabled={loading}
            aria-busy={loading}
          >
            <RefreshCw
              className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"}
              aria-hidden="true"
            />
            تحديث
          </Button>
        </div>

        <div aria-live="polite" aria-busy={loading} className="mt-3">
          {loading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <SkeletonStatCard key={index} />
              ))}
            </div>
          ) : (
            <StatGrid>
              {stats.map((item) => (
                <StatCard
                  key={item.label}
                  label={item.label}
                  value={item.value}
                  hint={item.hint}
                  icon={item.icon}
                  tone={item.tone}
                />
              ))}
            </StatGrid>
          )}
        </div>

        {status === "error" ? (
          <p
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            تعذّر تحميل بعض الإحصاءات. تحقّق من الاتصال وصلاحية الحساب، ثم
            أعد المحاولة.
          </p>
        ) : null}
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>إجراءات سريعة</CardTitle>
              <p className="mt-1 text-[11px] text-az-muted">
                انتقل مباشرة إلى الإدارة والتقييمات.
              </p>
            </div>
          </CardHeader>

          <CardContent>
            <ul className="grid gap-3 sm:grid-cols-2">
              {ACTIONS.map((action) => {
                const Icon = action.icon;

                return (
                  <li key={action.label}>
                    <Link
                      href={action.href}
                      className="flex h-full items-center gap-2.5 rounded-az-md border border-az-line bg-az-surface px-3 py-2.5 text-start shadow-az-sm transition-colors hover:border-az-gold/50 hover:bg-az-gold/5"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-az-gold/10 text-az-gold-dark">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-bold text-az-ink">
                        {action.label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>

        <OwnerActivity
          notifications={data?.notifications ?? null}
          loading={loading}
          onRetry={() => void refresh()}
        />
      </div>
    </div>
  );
}
