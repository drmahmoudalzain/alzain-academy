"use client";

import {
  BookOpen,
  ClipboardList,
  FileBarChart,
  FileText,
  GraduationCap,
  Printer,
  RefreshCw,
  UserCog,
  Users,
  Video,
  WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Pill } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SkeletonStatCard, SkeletonTable } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { formatCount } from "@/lib/owner/format";
import type { ReportCourse } from "@/lib/owner/report";
import { useOwnerReport } from "@/lib/owner/use-owner-report";

const COLUMNS: TableColumn<ReportCourse>[] = [
  {
    header: "المقرر",
    primary: true,
    cell: (course) => (
      <span className="block">
        <span className="block font-semibold">{course.title || "—"}</span>
        <span
          lang="en"
          dir="ltr"
          className="mt-0.5 block text-[11px] font-medium text-az-muted"
        >
          {course.code || "—"}
        </span>
      </span>
    ),
  },
  {
    header: "الأستاذ",
    cell: (course) => course.teacher_name || "—",
  },
  {
    header: "التسجيلات",
    cell: (course) =>
      course.enrolled_active === null || course.enrolled_total === null ? (
        <span className="text-az-muted">—</span>
      ) : (
        <span>
          {formatCount(course.enrolled_active)}
          <span className="text-[11px] text-az-muted">
            {" "}
            / {formatCount(course.enrolled_total)}
          </span>
        </span>
      ),
  },
  {
    header: "الحالة",
    cell: (course) => (
      <Pill tone={course.archived ? "neutral" : "success"} size="sm" dot>
        {course.archived ? "مؤرشف" : "نشط"}
      </Pill>
    ),
  },
];

export function FullReport() {
  const { status, data, refresh } = useOwnerReport();
  const loading = status === "loading";

  const stats = data?.stats;
  const cards: Array<{
    label: string;
    value: number | null;
    icon: typeof Users;
    tone: "navy" | "gold" | "info" | "success";
  }> = [
    { label: "الطلاب", value: stats?.students ?? null, icon: Users, tone: "navy" },
    {
      label: "الأساتذة",
      value: stats?.teachers ?? null,
      icon: GraduationCap,
      tone: "gold",
    },
    {
      label: "المساعدون",
      value: stats?.assistants ?? null,
      icon: UserCog,
      tone: "info",
    },
    {
      label: "المقررات النشطة",
      value: stats?.courses ?? null,
      icon: BookOpen,
      tone: "success",
    },
    {
      label: "المحاضرات",
      value: stats?.lectures ?? null,
      icon: Video,
      tone: "navy",
    },
    {
      label: "الاختبارات",
      value: stats?.exams ?? null,
      icon: FileText,
      tone: "gold",
    },
    {
      label: "الواجبات",
      value: stats?.assignments ?? null,
      icon: ClipboardList,
      tone: "info",
    },
    {
      label: "التسليمات",
      value: stats?.submissions ?? null,
      icon: FileBarChart,
      tone: "success",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">التقرير الشامل</h2>
          <p className="mt-1 text-xs text-az-muted">
            إحصاءات المنصة وتفصيل التسجيلات حسب المقرر.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Button
            variant="outline"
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
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            طباعة / PDF
          </Button>
        </div>
      </div>

      {status === "error" ? (
        <EmptyState
          icon={WifiOff}
          title="تعذّر تحميل التقرير"
          description="تحقّق من الاتصال وصلاحية الحساب ثم أعد المحاولة."
          action={
            <Button
              size="sm"
              variant="outline"
              onClick={() => void refresh()}
            >
              إعادة المحاولة
            </Button>
          }
        />
      ) : (
        <>
          <section aria-label="إحصاءات المنصة">
            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, index) => (
                  <SkeletonStatCard key={index} />
                ))}
              </div>
            ) : (
              <StatGrid>
                {cards.map((card) => (
                  <StatCard
                    key={card.label}
                    label={card.label}
                    value={formatCount(card.value)}
                    icon={card.icon}
                    tone={card.tone}
                  />
                ))}
              </StatGrid>
            )}
          </section>

          <Card>
            <CardHeader>
              <CardTitle>تفصيل حسب المقرر</CardTitle>
              {data ? (
                <Pill tone="neutral" size="sm">
                  {formatCount(data.courses.length)} مقرر
                </Pill>
              ) : null}
            </CardHeader>

            <CardContent>
              {loading ? (
                <SkeletonTable rows={6} />
              ) : (
                <ResponsiveTable
                  columns={COLUMNS}
                  rows={data?.courses ?? []}
                  getRowKey={(course) => String(course.id)}
                  caption="تفصيل المقررات والتسجيلات"
                  emptyState="لا توجد مقررات مسجلة بعد."
                />
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
