"use client";

import {
  CheckCircle2,
  ClipboardList,
  FileText,
  Loader2,
  RefreshCw,
  Scale,
  WifiOff,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SkeletonStatCard, SkeletonTable } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { formatCount } from "@/lib/owner/format";
import type { TeacherResult } from "@/lib/teacher/results";
import { recordRecommendation } from "@/lib/teacher/results";
import { useTeacherResults } from "@/lib/teacher/use-teacher-results";

const TERM_LABELS: Record<number, string> = { 1: "الأول", 2: "الثاني" };

function termLabel(term: number | null): string {
  return term ? (TERM_LABELS[term] ?? String(term)) : "—";
}

function statusMeta(status: string | null): { label: string; tone: PillTone } {
  if (status === "pass") return { label: "نجاح", tone: "success" };
  if (status === "fail") return { label: "رسوب", tone: "danger" };
  if (status === "needs_decision") {
    return { label: "بانتظار قرار", tone: "warning" };
  }
  return { label: status || "—", tone: "neutral" };
}

export function TeacherResultsPage() {
  const { status, results, refresh } = useTeacherResults();
  const [term, setTerm] = useState("all");
  const [target, setTarget] = useState<TeacherResult | null>(null);
  const [recommendation, setRecommendation] = useState<"pass" | "fail">(
    "pass",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const loading = status === "loading";

  const filtered = useMemo(
    () =>
      results.filter(
        (result) => term === "all" || String(result.term_no) === term,
      ),
    [results, term],
  );

  const pending = filtered.filter((result) => result.can_recommend).length;
  const passed = filtered.filter((result) => result.status === "pass").length;
  const failed = filtered.filter((result) => result.status === "fail").length;

  function openRecommendation(result: TeacherResult) {
    setTarget(result);
    setRecommendation(
      result.teacher_recommendation === "fail" ? "fail" : "pass",
    );
    setError(null);
  }

  async function submitRecommendation() {
    if (!target || busy) return;
    setBusy(true);
    setError(null);

    try {
      const outcome = await recordRecommendation(target.id, recommendation);

      if (!outcome.ok) {
        setError(outcome.error);
        return;
      }

      setNotice({
        kind: "success",
        text: `تم تسجيل توصية ${
          recommendation === "pass" ? "النجاح" : "الرسوب"
        } لـ${target.student_name ?? "الطالب"}.`,
      });
      setTarget(null);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  const columns: TableColumn<TeacherResult>[] = [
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
      header: "توصيتي",
      cell: (result) => {
        if (!result.teacher_recommendation) return "—";
        const meta = statusMeta(result.teacher_recommendation);
        return (
          <Pill tone={meta.tone} size="sm">
            {meta.label}
          </Pill>
        );
      },
    },
    {
      header: "قرار المالك",
      cell: (result) => {
        if (!result.owner_decision) return "—";
        const meta = statusMeta(result.owner_decision);
        return (
          <Pill tone={meta.tone} size="sm">
            {meta.label}
          </Pill>
        );
      },
    },
    {
      header: "إجراء",
      cell: (result) =>
        result.can_recommend ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => openRecommendation(result)}
            aria-label={`توصية نتيجة ${result.student_name ?? ""}`}
            className="whitespace-nowrap"
          >
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            {result.teacher_recommendation ? "تعديل التوصية" : "توصية"}
          </Button>
        ) : (
          <span className="text-[11px] text-az-muted">لا إجراء</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">
            توصيات نتائج المقررات
          </h2>
          <p className="mt-1 text-xs text-az-muted">
            نتائج مقرراتك في العام المفتوح. التوصية فقط، والقرار النهائي بيد
            المالك.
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

      <p className="rounded-az-sm border border-az-line bg-az-subtle px-3 py-2 text-[11px] leading-5 text-az-muted">
        التوصية للقراءة فقط ولا تُعدّل الدرجات أو النقاط. أقل من حد النجاح
        لا يُعدّ رسوبًا تلقائيًا، والمالك يتجاوز التوصية بقرار موثّق.
      </p>

      {status === "error" ? (
        <EmptyState
          icon={WifiOff}
          title="تعذّر تحميل النتائج"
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
          <section aria-label="ملخص النتائج">
            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <SkeletonStatCard key={index} />
                ))}
              </div>
            ) : (
              <StatGrid>
                <StatCard
                  label="إجمالي النتائج"
                  value={formatCount(filtered.length)}
                  icon={ClipboardList}
                  tone="navy"
                />
                <StatCard
                  label="بانتظار توصيتي"
                  value={formatCount(pending)}
                  icon={FileText}
                  tone="warning"
                />
                <StatCard
                  label="نجاح"
                  value={formatCount(passed)}
                  icon={CheckCircle2}
                  tone="success"
                />
                <StatCard
                  label="رسوب"
                  value={formatCount(failed)}
                  icon={XCircle}
                  tone="danger"
                />
              </StatGrid>
            )}
          </section>

          {notice ? (
            <div
              role={notice.kind === "error" ? "alert" : "status"}
              className={
                notice.kind === "error"
                  ? "rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
                  : "rounded-az-sm border border-az-ok/20 bg-az-ok-bg px-3 py-2 text-xs leading-5 text-az-ok"
              }
            >
              {notice.text}
            </div>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>النتائج</CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  aria-label="تصفية حسب الفصل"
                  value={term}
                  onChange={(event) => setTerm(event.target.value)}
                  className="min-h-9"
                >
                  <option value="all">كل الفصول</option>
                  <option value="1">الفصل الأول</option>
                  <option value="2">الفصل الثاني</option>
                </Select>
                <Pill tone="neutral" size="sm">
                  {formatCount(filtered.length)} نتيجة ·{" "}
                  {formatCount(pending)} بانتظار توصيتك
                </Pill>
              </div>
            </CardHeader>

            <CardContent>
              {loading ? (
                <SkeletonTable rows={6} />
              ) : (
                <ResponsiveTable
                  columns={columns}
                  rows={filtered}
                  getRowKey={(result) => String(result.id)}
                  caption="نتائج مقررات الأستاذ وتوصياته"
                  emptyState="لا توجد نتائج مطابقة للتصفية الحالية."
                />
              )}
            </CardContent>
          </Card>
        </>
      )}

      <Modal
        open={target !== null}
        onClose={() => {
          if (!busy) setTarget(null);
        }}
        title="توصية نتيجة المقرر"
        description={
          target
            ? `${target.student_name ?? "الطالب"} — ${target.course_code ?? "—"}`
            : undefined
        }
        closeOnBackdrop={!busy}
        closeOnEscape={!busy}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setTarget(null)}
              disabled={busy}
            >
              إلغاء
            </Button>
            <Button
              variant={recommendation === "fail" ? "danger" : "success"}
              onClick={() => void submitRecommendation()}
              disabled={busy}
              aria-busy={busy}
            >
              {busy ? (
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              حفظ التوصية
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {error ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
            >
              {error}
            </p>
          ) : null}

          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-az-muted">المقرر</dt>
              <dd className="mt-0.5 font-semibold text-az-ink">
                {target?.course_title || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-az-muted">الفصل</dt>
              <dd className="mt-0.5 font-semibold text-az-ink">
                {termLabel(target?.term_no ?? null)}
              </dd>
            </div>
            <div>
              <dt className="text-az-muted">النقاط</dt>
              <dd className="mt-0.5 font-semibold text-az-ink">
                {formatCount(target?.points ?? null)}
              </dd>
            </div>
            <div>
              <dt className="text-az-muted">الحالة الحالية</dt>
              <dd className="mt-0.5 font-semibold text-az-ink">
                {statusMeta(target?.status ?? null).label}
              </dd>
            </div>
          </dl>

          <div>
            <label
              htmlFor="teacher-recommendation"
              className="text-xs font-semibold text-az-ink"
            >
              التوصية
            </label>
            <Select
              id="teacher-recommendation"
              className="mt-1.5"
              value={recommendation}
              onChange={(event) =>
                setRecommendation(event.target.value as "pass" | "fail")
              }
              disabled={busy}
            >
              <option value="pass">نجاح</option>
              <option value="fail">رسوب</option>
            </Select>
            <p className="mt-1.5 text-[11px] text-az-muted">
              القرار النهائي يبقى للمالك، وقد يتجاوز هذه التوصية بسبب موثّق.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
