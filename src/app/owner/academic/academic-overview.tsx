"use client";

import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  Calculator,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
  WifiOff,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { Skeleton, SkeletonStatCard } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import type {
  AcademicOverview,
  AcademicSemester,
  AcademicYear,
} from "@/lib/owner/academic";
import { formatCount, formatDate } from "@/lib/owner/format";
import { rebuildCourseResults } from "@/lib/owner/academic";
import { useAcademicOverview } from "@/lib/owner/use-academic-overview";
import { CourseResults } from "./course-results";
import { GraduationArchive } from "./graduation-archive";
import { SemesterEnrollment } from "./semester-enrollment";

const TERM_LABELS: Record<number, string> = { 1: "الأول", 2: "الثاني" };

function termLabel(term: number): string {
  return TERM_LABELS[term] ?? String(term);
}

function yearStatus(status: string): { label: string; tone: PillTone } {
  if (status === "open") return { label: "مفتوح", tone: "success" };
  if (status === "closed") return { label: "مغلق", tone: "neutral" };
  if (status === "archived") return { label: "مؤرشف", tone: "info" };
  return { label: status || "—", tone: "neutral" };
}

function semestersSummary(
  year: AcademicYear,
  semesters: AcademicSemester[],
): string {
  const terms = semesters.filter((semester) => semester.year_id === year.id);
  if (terms.length === 0) return "—";

  return terms
    .map(
      (semester) =>
        `الفصل ${termLabel(semester.term_no)}: ${
          semester.status === "open" ? "مفتوح" : "مغلق"
        }`,
    )
    .join(" · ");
}

function policyText(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return "—";
  return String(value);
}

function buildColumns(
  semesters: AcademicSemester[],
): TableColumn<AcademicYear>[] {
  return [
    {
      header: "العام",
      primary: true,
      cell: (year) => (
        <span className="block">
          <span className="block font-semibold">{year.label || "—"}</span>
          <span
            lang="en"
            dir="ltr"
            className="mt-0.5 block text-[11px] font-medium text-az-muted"
          >
            {year.code || "—"}
          </span>
        </span>
      ),
    },
    {
      header: "الحالة",
      cell: (year) => {
        const meta = yearStatus(year.status);
        return (
          <Pill tone={meta.tone} size="sm" dot>
            {meta.label}
          </Pill>
        );
      },
    },
    {
      header: "الفصول",
      cell: (year) => semestersSummary(year, semesters),
    },
    {
      header: "البداية",
      cell: (year) => (year.starts_at ? formatDate(year.starts_at) : "—"),
    },
    {
      header: "الإغلاق",
      cell: (year) => (year.closed_at ? formatDate(year.closed_at) : "—"),
    },
  ];
}

export function AcademicOverviewPage() {
  const { status, data, refresh, reload } = useAcademicOverview();
  const loading = status === "loading";
  const openYear = data?.years.find((year) => year.status === "open") ?? null;
  const openSemesters =
    data?.semesters.filter((semester) => semester.status === "open").length ??
    0;
  const targetPoints = data?.policies.find(
    (policy) => policy.key === "course_target_points",
  )?.value;
  const passPoints = data?.policies.find(
    (policy) => policy.key === "course_pass_points",
  )?.value;

  const [rebuildOpen, setRebuildOpen] = useState(false);
  const [rebuildBusy, setRebuildBusy] = useState(false);
  const [rebuildNotice, setRebuildNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  async function handleRebuild() {
    if (!data?.openYearId || rebuildBusy) return;
    setRebuildBusy(true);
    setRebuildNotice(null);
    try {
      const result = await rebuildCourseResults(data.openYearId);
      if (!result.ok) {
        setRebuildOpen(false);
        setRebuildNotice({ kind: "error", text: result.error });
        return;
      }
      setRebuildOpen(false);
      setRebuildNotice({
        kind: "success",
        text: "تمت إعادة احتساب نتائج العام المفتوح.",
      });
      await reload();
    } finally {
      setRebuildBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">
            العام الدراسي والفصول
          </h2>
          <p className="mt-1 text-xs text-az-muted">
            عرض الأعوام والفصول وسياسات النقاط، ومعاينة إغلاق العام المفتوح.
          </p>
        </div>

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
      </div>

      {status === "error" ? (
        <EmptyState
          icon={WifiOff}
          title="تعذّر تحميل العام الدراسي"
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
          <section aria-label="ملخص العام الدراسي">
            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <SkeletonStatCard key={index} />
                ))}
              </div>
            ) : (
              <StatGrid>
                <StatCard
                  label="الأعوام الدراسية"
                  value={formatCount(data?.years.length ?? 0)}
                  hint={`الفصول المفتوحة: ${formatCount(openSemesters)}`}
                  icon={CalendarDays}
                  tone="navy"
                />
                <StatCard
                  label="العام المفتوح"
                  value={openYear?.label || "—"}
                  hint={openYear?.code || "لا يوجد عام مفتوح"}
                  icon={BookOpen}
                  tone="gold"
                />
                <StatCard
                  label="التسجيلات النشطة"
                  value={formatCount(data?.preview?.activeEnrollments ?? null)}
                  hint="في العام المفتوح"
                  icon={Users}
                  tone="info"
                />
                <StatCard
                  label="مرشحو التخرج"
                  value={formatCount(data?.preview?.graduationReady ?? null)}
                  hint="من معاينة الإغلاق"
                  icon={GraduationCap}
                  tone="success"
                />
              </StatGrid>
            )}
          </section>

          <Card>
            <CardHeader>
              <CardTitle>الأعوام والفصول</CardTitle>
              <Pill tone="neutral" size="sm">
                {formatCount(data?.years.length ?? 0)} عام
              </Pill>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-2">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : (
                <>
                  <ResponsiveTable
                    columns={buildColumns(data?.semesters ?? [])}
                    rows={data?.years ?? []}
                    getRowKey={(year) => String(year.id)}
                    caption="الأعوام الدراسية وفصولها"
                    emptyState="لا توجد أعوام دراسية مسجلة بعد."
                  />

                  {rebuildNotice ? (
                    <div
                      role={rebuildNotice.kind === "error" ? "alert" : "status"}
                      className={
                        rebuildNotice.kind === "error"
                          ? "mt-3 flex items-start gap-2 rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
                          : "mt-3 flex items-start gap-2 rounded-az-sm border border-az-ok/20 bg-az-ok-bg px-3 py-2 text-xs leading-5 text-az-ok"
                      }
                    >
                      {rebuildNotice.kind === "success" ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{rebuildNotice.text}</span>
                    </div>
                  ) : null}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-az-sm border border-az-line bg-az-subtle px-3 py-2">
                    <p className="text-[11px] leading-5 text-az-muted">
                      العتبات: {policyText(targetPoints)} نقطة مستهدفة ·{" "}
                      {policyText(passPoints)} حد نجاح إداري.
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setRebuildOpen(true)}
                      disabled={!data?.openYearId || loading}
                      title={
                        data?.openYearId
                          ? undefined
                          : "لا يوجد عام دراسي مفتوح"
                      }
                    >
                      <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                      إعادة احتساب النتائج
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>معاينة إغلاق العام</CardTitle>
              <Pill tone="info" size="sm">
                معاينة فقط
              </Pill>
            </CardHeader>

            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  <Skeleton className="h-4 w-64" />
                  <Skeleton className="h-20 w-full" />
                </div>
              ) : !data?.openYearId ? (
                <EmptyState
                  icon={CalendarDays}
                  title="لا يوجد عام مفتوح"
                  description="تُعرض معاينة الإغلاق عند وجود عام دراسي مفتوح."
                />
              ) : data.previewError ? (
                <EmptyState
                  icon={WifiOff}
                  title="تعذّر تحميل المعاينة"
                  description={data.previewError}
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
              ) : data.preview ? (
                <PreviewBody preview={data.preview} />
              ) : null}
            </CardContent>
          </Card>

          <SemesterEnrollment
            semesters={data?.semesters ?? []}
            years={data?.years ?? []}
            onChanged={() => void reload()}
          />

          <CourseResults
            years={data?.years ?? []}
            semesters={data?.semesters ?? []}
            openYearId={data?.openYearId ?? null}
          />

          <GraduationArchive
            openYearId={data?.openYearId ?? null}
            onChanged={() => void reload()}
          />
        </>
      )}

      <Modal
        open={rebuildOpen}
        onClose={() => {
          if (!rebuildBusy) setRebuildOpen(false);
        }}
        title="إعادة احتساب النتائج"
        description="سيُعاد احتساب نتائج المقررات للعام الدراسي المفتوح باستخدام السياسات الحالية."
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setRebuildOpen(false)}
              disabled={rebuildBusy}
            >
              إلغاء
            </Button>
            <Button
              variant="gold"
              onClick={() => void handleRebuild()}
              disabled={rebuildBusy}
              aria-busy={rebuildBusy}
            >
              {rebuildBusy ? (
                <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Calculator className="h-4 w-4" aria-hidden="true" />
              )}
              {rebuildBusy ? "جارٍ الاحتساب…" : "بدء الاحتساب"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-7 text-az-ink">
          العام المفتوح:{" "}
          <strong>{openYear?.label || "—"}</strong>
        </p>
        <p className="mt-2 rounded-az-sm border border-az-gold/25 bg-az-gold/10 px-3 py-2 text-xs leading-6 text-az-muted">
          قد تتغير حالة بعض المقررات من نجاح إلى رسوب أو العكس. راجع النتائج
          بعد العملية، وتُسجَّل التغييرات في سجل التدقيق.
        </p>
      </Modal>
    </div>
  );
}

function PreviewBody({ preview }: { preview: AcademicOverview["preview"] }) {
  if (!preview) return null;

  return (
    <div className="space-y-3">
      <StatGrid>
        <StatCard
          label="التسجيلات النشطة"
          value={formatCount(preview.activeEnrollments)}
          icon={Users}
          tone="navy"
        />
        <StatCard
          label="قرارات معلّقة"
          value={formatCount(preview.pendingDecisions)}
          icon={ClipboardList}
          tone="warning"
        />
        <StatCard
          label="طلاب بلا نتائج"
          value={formatCount(preview.studentsWithoutResults)}
          icon={BookOpen}
          tone="info"
        />
        <StatCard
          label="مرشحون للتخرج"
          value={formatCount(preview.graduationReady)}
          icon={GraduationCap}
          tone="success"
        />
      </StatGrid>

      {preview.safeToClose === true ? (
        <p className="flex items-start gap-2 rounded-az-sm border border-az-ok/20 bg-az-ok-bg px-3 py-2 text-xs leading-5 text-az-ok">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          يمكن إغلاق العام: لا توجد عوائق في المعاينة الحالية.
        </p>
      ) : preview.safeToClose === false ? (
        <div className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger">
          <p className="flex items-center gap-2 font-semibold">
            <ShieldAlert
              className="h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            لا يمكن إغلاق العام قبل معالجة العوائق:
          </p>
          <ul className="mt-1 list-inside list-disc space-y-1 ps-1">
            {preview.blockers.length > 0 ? (
              preview.blockers.map((blocker, index) => (
                <li key={`${blocker}-${index}`}>{blocker}</li>
              ))
            ) : (
              <li>عوائق غير محددة.</li>
            )}
          </ul>
        </div>
      ) : (
        <p className="rounded-az-sm border border-az-line bg-az-subtle px-3 py-2 text-xs leading-5 text-az-muted">
          تعذّر تحديد جاهزية الإغلاق من الاستجابة الحالية.
        </p>
      )}

      <p className="text-[11px] text-az-muted">
        هذه معاينة للقراءة فقط؛ لا يُغلق العام من هذه الصفحة.
      </p>
    </div>
  );
}
