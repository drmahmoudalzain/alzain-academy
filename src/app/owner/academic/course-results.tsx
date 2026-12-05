"use client";

import { Loader2, RefreshCw, Scale, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SkeletonTable } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import {
  decideCourseResult,
  fetchCourseResults,
  type AcademicSemester,
  type AcademicYear,
  type CourseResult,
} from "@/lib/owner/academic";
import { formatCount } from "@/lib/owner/format";

const TERM_LABELS: Record<number, string> = { 1: "الأول", 2: "الثاني" };

function termLabel(term: number | null): string {
  return term ? (TERM_LABELS[term] ?? String(term)) : "—";
}

function statusMeta(status: string): { label: string; tone: PillTone } {
  if (status === "pass") return { label: "نجاح", tone: "success" };
  if (status === "fail") return { label: "رسوب", tone: "danger" };
  if (status === "needs_decision") {
    return { label: "بانتظار قرار", tone: "warning" };
  }
  return { label: status || "—", tone: "neutral" };
}

function recommendationMeta(recommendation: string | null): {
  label: string;
  tone: PillTone;
} {
  if (!recommendation) return { label: "—", tone: "neutral" };
  return statusMeta(recommendation);
}

type CourseResultsProps = {
  years: AcademicYear[];
  semesters: AcademicSemester[];
  openYearId: number | null;
};

type Notice = { kind: "success" | "error"; text: string };

export function CourseResults({
  years,
  semesters,
  openYearId,
}: CourseResultsProps) {
  const [yearOverride, setYearOverride] = useState("");
  const [semesterId, setSemesterId] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [refreshKey, setRefreshKey] = useState(0);
  const [results, setResults] = useState<CourseResult[] | null>(null);
  const [resultsError, setResultsError] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const [decisionTarget, setDecisionTarget] = useState<CourseResult | null>(
    null,
  );
  const [decision, setDecision] = useState<"pass" | "fail">("pass");
  const [reason, setReason] = useState("");
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [decisionBusy, setDecisionBusy] = useState(false);

  const effectiveYear =
    yearOverride || String(openYearId ?? years[0]?.id ?? "");
  const yearSemesters = semesters.filter(
    (semester) => String(semester.year_id) === effectiveYear,
  );

  useEffect(() => {
    if (!effectiveYear) return;

    let active = true;

    void fetchCourseResults({
      yearId: Number(effectiveYear),
      semesterId: semesterId === "all" ? undefined : Number(semesterId),
      status: statusFilter === "all" ? undefined : statusFilter,
    })
      .then((data) => {
        if (!active) return;
        setResults(data);
        setResultsError(false);
      })
      .catch(() => {
        if (!active) return;
        setResults([]);
        setResultsError(true);
      });

    return () => {
      active = false;
    };
  }, [effectiveYear, semesterId, statusFilter, refreshKey]);

  function resetResults() {
    setResults(null);
    setResultsError(false);
    setNotice(null);
  }

  async function refreshResults() {
    resetResults();
    setRefreshKey((key) => key + 1);
  }

  function openDecision(result: CourseResult) {
    setDecisionTarget(result);
    setDecision(result.status === "fail" ? "fail" : "pass");
    setReason(result.reason ?? "");
    setDecisionError(null);
  }

  async function submitDecision() {
    if (!decisionTarget || decisionBusy) return;

    if (!reason.trim()) {
      setDecisionError("سبب القرار مطلوب.");
      return;
    }

    setDecisionBusy(true);
    setDecisionError(null);

    try {
      const outcome = await decideCourseResult(
        decisionTarget.id,
        decision,
        reason.trim(),
      );

      if (!outcome.ok) {
        setDecisionError(outcome.error);
        return;
      }

      const student = decisionTarget.student_name || "الطالب";
      setNotice({
        kind: "success",
        text: `تم تسجيل قرار ${
          decision === "pass" ? "النجاح" : "الرسوب"
        } لـ${student}.`,
      });
      setDecisionTarget(null);
      setResults(null);
      setRefreshKey((key) => key + 1);
    } finally {
      setDecisionBusy(false);
    }
  }

  const columns: TableColumn<CourseResult>[] = [
    {
      header: "الطالب",
      primary: true,
      cell: (result) => (
        <span className="block">
          <span className="block font-semibold">
            {result.student_name || "—"}
          </span>
          <span
            lang="en"
            dir="ltr"
            className="mt-0.5 block text-[11px] font-medium text-az-muted"
          >
            {result.platform_id || "—"}
          </span>
        </span>
      ),
    },
    {
      header: "المقرر",
      cell: (result) => (
        <span>
          <span className="block">{result.course_title || "—"}</span>
          <span
            lang="en"
            dir="ltr"
            className="mt-0.5 block text-[11px] text-az-muted"
          >
            {result.course_code || "—"}
          </span>
        </span>
      ),
    },
    {
      header: "الفصل",
      cell: (result) => termLabel(result.term_no),
    },
    {
      header: "النقاط",
      cell: (result) => formatCount(result.points),
    },
    {
      header: "الحالة",
      cell: (result) => {
        const meta = statusMeta(result.status);
        return (
          <Pill tone={meta.tone} size="sm" dot>
            {meta.label}
          </Pill>
        );
      },
    },
    {
      header: "توصية الأستاذ",
      cell: (result) => {
        const meta = recommendationMeta(result.teacher_recommendation);
        return result.teacher_recommendation ? (
          <Pill tone={meta.tone} size="sm">
            {meta.label}
          </Pill>
        ) : (
          "—"
        );
      },
    },
    {
      header: "إجراء",
      cell: (result) => {
        const canDecide =
          openYearId !== null && result.year_id === openYearId;

        return (
          <Button
            size="sm"
            variant="ghost"
            disabled={!canDecide}
            onClick={() => openDecision(result)}
            title={
              canDecide
                ? undefined
                : "قرار النتيجة متاح للعام المفتوح فقط."
            }
            aria-label={`قرار نتيجة ${result.student_name ?? ""} في ${
              result.course_title ?? ""
            }`}
            className="whitespace-nowrap"
          >
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            قرار
          </Button>
        );
      },
    },
  ];

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>نتائج المقررات</CardTitle>
          <p className="mt-1 text-[11px] text-az-muted">
            تصفية النتائج وتسجيل قرار المالك بسبب موثّق.
          </p>
        </div>
        {results ? (
          <Pill tone="neutral" size="sm">
            {formatCount(results.length)}
          </Pill>
        ) : null}
      </CardHeader>

      <CardContent>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            aria-label="العام"
            value={effectiveYear}
            onChange={(event) => {
              setYearOverride(event.target.value);
              setSemesterId("all");
              resetResults();
            }}
            disabled={years.length === 0}
          >
            {years.length === 0 ? (
              <option value="">لا توجد أعوام</option>
            ) : null}
            {years.map((year) => (
              <option key={year.id} value={year.id}>
                {year.label}
              </option>
            ))}
          </Select>

          <Select
            aria-label="الفصل"
            value={semesterId}
            onChange={(event) => {
              setSemesterId(event.target.value);
              resetResults();
            }}
            disabled={!effectiveYear}
          >
            <option value="all">كل الفصول</option>
            {yearSemesters.map((semester) => (
              <option key={semester.id} value={semester.id}>
                الفصل {termLabel(semester.term_no)}
              </option>
            ))}
          </Select>

          <Select
            aria-label="حالة النتيجة"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              resetResults();
            }}
          >
            <option value="all">كل الحالات</option>
            <option value="needs_decision">بانتظار قرار</option>
            <option value="pass">نجاح</option>
            <option value="fail">رسوب</option>
          </Select>

          <Button
            variant="outline"
            onClick={() => void refreshResults()}
            disabled={!effectiveYear}
            className="w-full"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            تحديث
          </Button>
        </div>

        {notice ? (
          <div
            role={notice.kind === "error" ? "alert" : "status"}
            className={cn(
              "mt-3 rounded-az-sm border px-3 py-2 text-xs leading-5",
              notice.kind === "error"
                ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                : "border-az-ok/20 bg-az-ok-bg text-az-ok",
            )}
          >
            {notice.text}
          </div>
        ) : null}

        <div className="mt-4">
          {!effectiveYear ? (
            <EmptyState
              icon={Scale}
              title="لا توجد أعوام دراسية"
              description="أضف عامًا دراسيًا لعرض نتائج المقررات."
            />
          ) : results === null ? (
            <SkeletonTable rows={5} />
          ) : resultsError ? (
            <EmptyState
              icon={WifiOff}
              title="تعذّر تحميل النتائج"
              description="تحقّق من الاتصال وصلاحية الحساب ثم أعد المحاولة."
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void refreshResults()}
                >
                  إعادة المحاولة
                </Button>
              }
            />
          ) : (
            <ResponsiveTable
              columns={columns}
              rows={results}
              getRowKey={(result) => String(result.id)}
              caption="نتائج المقررات وقرارات المالك"
              emptyState="لا توجد نتائج مطابقة للفلاتر."
            />
          )}
        </div>
      </CardContent>

      <Modal
        open={decisionTarget !== null}
        onClose={() => {
          if (!decisionBusy) setDecisionTarget(null);
        }}
        title="قرار نتيجة المقرر"
        description={
          decisionTarget
            ? `${decisionTarget.student_name ?? "طالب"} — ${
                decisionTarget.course_title ?? "مقرر"
              }`
            : undefined
        }
        closeOnBackdrop={!decisionBusy}
        closeOnEscape={!decisionBusy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDecisionTarget(null)}
              disabled={decisionBusy}
            >
              إلغاء
            </Button>
            <Button
              variant={decision === "fail" ? "danger" : "success"}
              onClick={() => void submitDecision()}
              disabled={decisionBusy}
              aria-busy={decisionBusy}
            >
              {decisionBusy ? (
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              حفظ القرار
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {decisionError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
            >
              {decisionError}
            </p>
          ) : null}

          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-az-muted">الحالة الحالية</dt>
              <dd className="mt-0.5 font-semibold text-az-ink">
                {decisionTarget ? statusMeta(decisionTarget.status).label : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-az-muted">النقاط</dt>
              <dd className="mt-0.5 font-semibold text-az-ink">
                {formatCount(decisionTarget?.points ?? null)}
              </dd>
            </div>
            <div>
              <dt className="text-az-muted">توصية الأستاذ</dt>
              <dd className="mt-0.5 font-semibold text-az-ink">
                {recommendationMeta(
                  decisionTarget?.teacher_recommendation ?? null,
                ).label}
              </dd>
            </div>
            <div>
              <dt className="text-az-muted">الفصل</dt>
              <dd className="mt-0.5 font-semibold text-az-ink">
                {termLabel(decisionTarget?.term_no ?? null)}
              </dd>
            </div>
          </dl>

          <div>
            <label
              htmlFor="result-decision"
              className="text-xs font-semibold text-az-ink"
            >
              القرار
            </label>
            <Select
              id="result-decision"
              className="mt-1.5"
              value={decision}
              onChange={(event) =>
                setDecision(event.target.value as "pass" | "fail")
              }
              disabled={decisionBusy}
            >
              <option value="pass">نجاح</option>
              <option value="fail">رسوب</option>
            </Select>
          </div>

          <div>
            <label
              htmlFor="result-reason"
              className="text-xs font-semibold text-az-ink"
            >
              سبب القرار
            </label>
            <Textarea
              id="result-reason"
              className="mt-1.5"
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="اكتب سبب القرار قبل الحفظ"
              disabled={decisionBusy}
              required
            />
          </div>
        </div>
      </Modal>
    </Card>
  );
}
