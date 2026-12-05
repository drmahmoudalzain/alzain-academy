"use client";

import {
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Loader2,
  RefreshCw,
  Sparkles,
  Star,
  WifiOff,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import {
  ResponsiveTable,
  type TableColumn,
} from "@/components/ui/responsive-table";
import { SkeletonStatCard, SkeletonTable } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { cn } from "@/lib/cn";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import {
  suggestEssayGrade,
  type EssayGradeSuggestion,
} from "@/lib/teacher/ai-grading";
import {
  fetchGradingDetail,
  gradeEssay,
  type GradingDetail,
  type GradingEssay,
  type GradingQueueItem,
} from "@/lib/teacher/grading";
import { useTeacherGrading } from "@/lib/teacher/use-teacher-grading";

function statusMeta(item: GradingQueueItem): {
  label: string;
  tone: "warning" | "success";
} {
  return item.pending_essays > 0
    ? { label: "بانتظار التصحيح", tone: "warning" }
    : { label: "مصحح", tone: "success" };
}

export function TeacherGradingPage() {
  const { status, items, refresh } = useTeacherGrading();
  const [courseFilter, setCourseFilter] = useState("all");
  const [target, setTarget] = useState<GradingQueueItem | null>(null);
  const [detail, setDetail] = useState<GradingDetail | null>(null);
  const [detailStatus, setDetailStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [detailError, setDetailError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const loading = status === "loading";

  const courses = useMemo(() => {
    const map = new Map<
      number,
      { id: number; title: string; code: string }
    >();
    for (const item of items) {
      if (!map.has(item.course_id)) {
        map.set(item.course_id, {
          id: item.course_id,
          title: item.course_title,
          code: item.course_code,
        });
      }
    }
    return [...map.values()];
  }, [items]);

  const filtered = useMemo(
    () =>
      items.filter(
        (item) =>
          courseFilter === "all" || String(item.course_id) === courseFilter,
      ),
    [items, courseFilter],
  );

  const pendingAttempts = filtered.filter(
    (item) => item.pending_essays > 0,
  ).length;
  const pendingEssays = filtered.reduce(
    (sum, item) => sum + item.pending_essays,
    0,
  );
  const gradedAttempts = filtered.filter(
    (item) => item.pending_essays === 0,
  ).length;

  const loadDetail = useCallback(async (attemptId: number) => {
    setDetailStatus("loading");
    setDetailError(null);
    try {
      const data = await fetchGradingDetail(attemptId);
      setDetail(data);
      setDetailStatus("ready");
    } catch (error) {
      setDetail(null);
      setDetailError(
        error instanceof Error ? error.message : "تعذّر تحميل المحاولة.",
      );
      setDetailStatus("error");
    }
  }, []);

  function openTarget(item: GradingQueueItem) {
    setTarget(item);
    setDetail(null);
    setNotice(null);
    void loadDetail(item.attempt_id);
  }

  async function handleEssaySaved(result: {
    score: number;
    pendingEssays: number;
  }) {
    setNotice({
      kind: "success",
      text:
        result.pendingEssays > 0
          ? `تم حفظ التصحيح. درجة المحاولة الحالية ${formatCount(result.score)}، وبقي ${formatCount(result.pendingEssays)} سؤال مقالي.`
          : `اكتمل تصحيح المحاولة. الدرجة النهائية ${formatCount(result.score)}.`,
    });
    if (target) {
      await loadDetail(target.attempt_id);
    }
    await refresh();
  }

  const columns: TableColumn<GradingQueueItem>[] = [
    {
      header: "الطالب",
      primary: true,
      cell: (item) => (
        <span className="block">
          <span className="block font-semibold">
            {item.student_name || "—"}
          </span>
          <span
            lang="en"
            dir="ltr"
            className="mt-0.5 block text-[11px] font-medium text-az-muted"
          >
            {item.platform_id || "—"}
          </span>
        </span>
      ),
    },
    {
      header: "التقييم",
      cell: (item) => (
        <span className="block">
          <span className="block font-semibold">{item.exam_title || "—"}</span>
          <span className="mt-0.5 block text-[11px] text-az-muted">
            {item.audience === "other" ? "واجب" : "اختبار"} · المحاولة{" "}
            {formatCount(item.attempt_number)}
          </span>
        </span>
      ),
    },
    {
      header: "المقرر",
      cell: (item) => (
        <span>
          <span className="block">{item.course_title || "—"}</span>
          <span
            lang="en"
            dir="ltr"
            className="mt-0.5 block text-[11px] text-az-muted"
          >
            {item.course_code || "—"}
          </span>
        </span>
      ),
    },
    {
      header: "التسليم",
      cell: (item) =>
        item.submitted_at ? formatAbsoluteTime(item.submitted_at) : "—",
    },
    {
      header: "الدرجة",
      cell: (item) =>
        `${formatCount(item.score ?? 0)} / ${formatCount(item.total_points)}`,
    },
    {
      header: "المقالي",
      cell: (item) =>
        item.pending_essays > 0 ? (
          <Pill tone="warning" size="sm" dot>
            {formatCount(item.pending_essays)} بانتظار التصحيح
          </Pill>
        ) : (
          <Pill tone="success" size="sm" dot>
            مكتمل
          </Pill>
        ),
    },
    {
      header: "الحالة",
      cell: (item) => {
        const meta = statusMeta(item);
        return (
          <Pill tone={meta.tone} size="sm" dot>
            {meta.label}
          </Pill>
        );
      },
    },
    {
      header: "إجراء",
      cell: (item) => (
        <Button
          size="sm"
          variant={item.pending_essays > 0 ? "gold" : "outline"}
          onClick={() => openTarget(item)}
        >
          <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {item.pending_essays > 0 ? "تصحيح" : "مراجعة"}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">التصحيح</h2>
          <p className="mt-1 text-xs text-az-muted">
            صحّح الأسئلة المقالية، أضف ملاحظاتك، ويُعاد حساب درجة المحاولة
            تلقائيًا.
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
          title="تعذّر تحميل قائمة التصحيح"
          description="تحقّق من الاتصال وصلاحية الحساب ثم أعد المحاولة."
          action={
            <Button size="sm" variant="outline" onClick={() => void refresh()}>
              إعادة المحاولة
            </Button>
          }
        />
      ) : (
        <>
          <section aria-label="ملخص التصحيح">
            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <SkeletonStatCard key={index} />
                ))}
              </div>
            ) : (
              <StatGrid>
                <StatCard
                  label="محاولات بانتظار التصحيح"
                  value={formatCount(pendingAttempts)}
                  icon={ClipboardCheck}
                  tone="warning"
                />
                <StatCard
                  label="أسئلة مقالية معلّقة"
                  value={formatCount(pendingEssays)}
                  icon={FileText}
                  tone="navy"
                />
                <StatCard
                  label="محاولات مصححة"
                  value={formatCount(gradedAttempts)}
                  icon={CheckCircle2}
                  tone="success"
                />
              </StatGrid>
            )}
          </section>

          {notice ? (
            <div
              role={notice.kind === "error" ? "alert" : "status"}
              className={cn(
                "rounded-az-sm border px-3 py-2 text-xs leading-5",
                notice.kind === "error"
                  ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                  : "border-az-ok/20 bg-az-ok-bg text-az-ok",
              )}
            >
              {notice.text}
            </div>
          ) : null}

          <Card>
            <CardHeader>
              <div>
                <CardTitle>المحاولات ذات الأسئلة المقالية</CardTitle>
                <p className="mt-1 text-[11px] text-az-muted">
                  تظهر محاولات مقرراتك فقط، والمعلّقة أولًا.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  aria-label="تصفية حسب المقرر"
                  value={courseFilter}
                  onChange={(event) => setCourseFilter(event.target.value)}
                  className="min-h-9"
                >
                  <option value="all">كل المقررات</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} — {course.title}
                    </option>
                  ))}
                </Select>
                <Pill tone="neutral" size="sm">
                  {formatCount(filtered.length)} محاولة
                </Pill>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <SkeletonTable rows={5} />
              ) : (
                <ResponsiveTable
                  columns={columns}
                  rows={filtered}
                  getRowKey={(item) => String(item.attempt_id)}
                  caption="محاولات بانتظار التصحيح"
                  emptyState="لا توجد محاولات ذات أسئلة مقالية في مقرراتك."
                />
              )}
            </CardContent>
          </Card>
        </>
      )}

      <Modal
        open={target !== null}
        onClose={() => {
          setTarget(null);
          setDetail(null);
        }}
        title="تصحيح المحاولة"
        description={
          target
            ? `${target.student_name} — ${target.exam_title}`
            : undefined
        }
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setTarget(null)}>
            إغلاق
          </Button>
        }
      >
        {detailStatus === "loading" ? (
          <div className="space-y-3">
            <SkeletonStatCard />
            <SkeletonTable rows={2} />
          </div>
        ) : detailStatus === "error" || !detail ? (
          <EmptyState
            icon={WifiOff}
            title="تعذّر تحميل المحاولة"
            description={detailError ?? "أعد المحاولة."}
            action={
              target ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void loadDetail(target.attempt_id)}
                >
                  إعادة المحاولة
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-4">
            <div className="rounded-az-sm border border-az-line bg-az-subtle px-3 py-2 text-xs text-az-muted">
              <span className="font-semibold text-az-ink">
                {detail.student.name}
              </span>
              {detail.student.platform_id ? (
                <span lang="en" dir="ltr" className="ms-2">
                  {detail.student.platform_id}
                </span>
              ) : null}
              <span className="ms-2">
                · {detail.exam.course_code} — {detail.exam.course_title}
              </span>
              <span className="ms-2">
                · الدرجة الحالية: {formatCount(detail.attempt.score ?? 0)} /{" "}
                {formatCount(detail.exam.total_points)}
              </span>
            </div>

            {detail.essays.length === 0 ? (
              <EmptyState
                icon={Star}
                title="لا توجد أسئلة مقالية"
                description="هذه المحاولة لا تحتوي أسئلة تحتاج تصحيحًا يدويًا."
              />
            ) : (
              <ol className="space-y-3">
                {detail.essays.map((essay) => (
                  <li key={essay.question_id}>
                    <EssayGradeCard
                      attemptId={detail.attempt.id}
                      essay={essay}
                      onSaved={handleEssaySaved}
                      onError={(message) =>
                        setNotice({ kind: "error", text: message })
                      }
                    />
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

function EssayGradeCard({
  attemptId,
  essay,
  onSaved,
  onError,
}: {
  attemptId: number;
  essay: GradingEssay;
  onSaved: (result: { score: number; pendingEssays: number }) => void;
  onError: (message: string) => void;
}) {
  const [points, setPoints] = useState(
    essay.points === null ? "" : String(essay.points),
  );
  const [feedback, setFeedback] = useState(essay.feedback ?? "");
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [suggestion, setSuggestion] =
    useState<EssayGradeSuggestion | null>(null);
  const [aiRemaining, setAiRemaining] = useState<number | null>(null);
  const graded = essay.points !== null;

  async function askAi() {
    if (aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const result = await suggestEssayGrade({
        attemptId,
        questionId: essay.question_id,
      });
      if (!result.ok) {
        setAiError(result.error);
        return;
      }
      setSuggestion(result.suggestion);
      setAiRemaining(result.remaining);
    } catch {
      setAiError("تعذّر توليد اقتراح التصحيح.");
    } finally {
      setAiLoading(false);
    }
  }

  function applySuggestion() {
    if (!suggestion) return;
    setPoints(String(suggestion.points));
    setFeedback(suggestion.feedback);
    setSuggestion(null);
  }

  async function save() {
    if (busy) return;
    const value = Number(points);
    setLocalError(null);

    if (points.trim() === "" || !Number.isFinite(value)) {
      setLocalError("أدخل درجة صحيحة.");
      return;
    }
    if (value < 0 || value > essay.max_points) {
      setLocalError(
        `الدرجة يجب أن تكون بين 0 و${formatCount(essay.max_points)}.`,
      );
      return;
    }

    setBusy(true);
    try {
      const outcome = await gradeEssay({
        attemptId,
        questionId: essay.question_id,
        points: value,
        feedback,
      });
      if (!outcome.ok) {
        setLocalError(outcome.error);
        onError(outcome.error);
        return;
      }
      onSaved({
        score: outcome.score,
        pendingEssays: outcome.pendingEssays,
      });
    } catch {
      setLocalError("تعذّر حفظ التصحيح.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-az-md border border-az-line p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-az-ink">
            {essay.position + 1}. {essay.question_text}
          </p>
          <p className="mt-1 text-[10px] text-az-muted">
            الدرجة القصوى: {formatCount(essay.max_points)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone={graded ? "success" : "warning"} size="sm" dot>
            {graded ? "مصحح" : "بانتظار التصحيح"}
          </Pill>
          <Button
            size="sm"
            variant="gold"
            onClick={() => void askAi()}
            disabled={aiLoading || busy}
            aria-busy={aiLoading}
          >
            {aiLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            اقتراح AI
          </Button>
        </div>
      </div>

      <div className="mt-2 rounded-az-sm border border-az-line bg-az-subtle px-3 py-2 text-xs leading-6 text-az-ink">
        {essay.answer_text?.trim()
          ? essay.answer_text
          : "لم يجب الطالب عن هذا السؤال."}
      </div>

      {aiError ? (
        <p
          role="alert"
          className="mt-2 rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
        >
          {aiError}
        </p>
      ) : null}

      {suggestion ? (
        <div className="mt-2 rounded-az-sm border border-az-gold/30 bg-az-gold/10 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-az-ink">
              اقتراح AI: {formatCount(suggestion.points)} /{" "}
              {formatCount(essay.max_points)}
            </p>
            <Pill
              tone={
                suggestion.confidence === "high"
                  ? "success"
                  : suggestion.confidence === "low"
                    ? "warning"
                    : "info"
              }
              size="sm"
            >
              الثقة:{" "}
              {suggestion.confidence === "high"
                ? "عالية"
                : suggestion.confidence === "low"
                  ? "منخفضة"
                  : "متوسطة"}
            </Pill>
          </div>
          {suggestion.feedback ? (
            <p className="mt-1 text-xs leading-6 text-az-ink">
              {suggestion.feedback}
            </p>
          ) : null}
          <div className="mt-2 flex flex-wrap justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSuggestion(null)}
            >
              تجاهل
            </Button>
            <Button size="sm" onClick={applySuggestion}>
              استخدام الاقتراح
            </Button>
          </div>
          <p className="mt-1 text-[10px] text-az-muted">
            اقتراح فقط. لن تُحفظ الدرجة إلا بعد ضغط «حفظ التصحيح».
          </p>
        </div>
      ) : null}

      {aiRemaining !== null ? (
        <p className="mt-1 text-[10px] text-az-muted">
          الحصة المتبقية اليوم: {formatCount(aiRemaining)} اقتراح.
        </p>
      ) : null}

      {localError ? (
        <p
          role="alert"
          className="mt-2 rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
        >
          {localError}
        </p>
      ) : null}

      <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,140px)_minmax(0,1fr)]">
        <Field id={`essay-points-${essay.question_id}`} label="الدرجة">
          <Input
            id={`essay-points-${essay.question_id}`}
            type="number"
            min={0}
            max={essay.max_points}
            step="0.5"
            value={points}
            onChange={(event) => setPoints(event.target.value)}
            disabled={busy}
          />
        </Field>
        <Field id={`essay-feedback-${essay.question_id}`} label="ملاحظة">
          <Textarea
            id={`essay-feedback-${essay.question_id}`}
            rows={2}
            value={feedback}
            onChange={(event) => setFeedback(event.target.value)}
            disabled={busy}
            placeholder="ملاحظة للطالب (اختياري)"
          />
        </Field>
      </div>

      <div className="mt-2 flex justify-end">
        <Button
          size="sm"
          onClick={() => void save()}
          disabled={busy}
          aria-busy={busy}
        >
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {graded ? "تحديث التصحيح" : "حفظ التصحيح"}
        </Button>
      </div>
    </div>
  );
}
