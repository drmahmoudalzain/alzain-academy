"use client";

import {
  CheckCircle2,
  ClipboardList,
  FileText,
  Loader2,
  RefreshCw,
  Send,
  WifiOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton, SkeletonStatCard } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { cn } from "@/lib/cn";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import {
  submitAssignment,
  type StudentAssignment,
} from "@/lib/student/assignments";
import { useStudentAssignments } from "@/lib/student/use-student-assignments";

const STATUS_META: Record<string, { label: string; tone: PillTone }> = {
  pending: { label: "قيد الانتظار", tone: "warning" },
  overdue: { label: "متأخر", tone: "danger" },
  submitted: { label: "مُسلَّم", tone: "info" },
  late: { label: "مُسلَّم متأخرًا", tone: "warning" },
  graded: { label: "مُصحَّح", tone: "success" },
};

function statusMeta(status: string): { label: string; tone: PillTone } {
  return STATUS_META[status] ?? { label: status || "—", tone: "neutral" };
}

type FilterTabProps = {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
};

function FilterTab({ label, count, active, onClick }: FilterTabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
        active
          ? "border-az-gold bg-az-gold/10 text-az-ink"
          : "border-az-line bg-az-surface text-az-muted hover:border-az-line-strong hover:text-az-ink",
      )}
    >
      {label}
      <span className="rounded-full bg-az-subtle px-1.5 text-[10px] font-bold text-az-muted">
        {formatCount(count)}
      </span>
    </button>
  );
}

export function StudentAssignmentsPage() {
  const { status, assignments, courses, stats, refresh } =
    useStudentAssignments();
  const [courseFilter, setCourseFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");

  const [target, setTarget] = useState<StudentAssignment | null>(null);
  const [text, setText] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const loading = status === "loading";

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return assignments.filter((assignment) => {
      if (
        courseFilter !== "all" &&
        String(assignment.course_id) !== courseFilter
      ) {
        return false;
      }
      if (statusFilter !== "all" && assignment.status !== statusFilter) {
        return false;
      }
      if (search) {
        const haystack =
          `${assignment.title} ${assignment.description ?? ""} ${assignment.course_title ?? ""} ${assignment.course_code ?? ""}`.toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    });
  }, [assignments, courseFilter, statusFilter, query]);

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: assignments.length };
    for (const assignment of assignments) {
      result[assignment.status] = (result[assignment.status] ?? 0) + 1;
    }
    return result;
  }, [assignments]);

  function openSubmit(assignment: StudentAssignment) {
    setTarget(assignment);
    setText("");
    setSubmitError(null);
  }

  async function handleSubmit() {
    if (!target || submitting) return;
    const value = text.trim();

    if (value.length < 3) {
      setSubmitError("اكتب ما لا يقل عن 3 أحرف في نص التسليم.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const outcome = await submitAssignment(target.id, value);
      if (!outcome.ok) {
        setSubmitError(outcome.error);
        return;
      }

      setNotice({
        kind: "success",
        text: `تم تسليم «${target.title}» بنجاح.`,
      });
      setTarget(null);
      await refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">الواجبات</h2>
          <p className="mt-1 text-xs text-az-muted">
            تابع واجباتك ومواعيدها وسلّم إجابتك نصيًا.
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
          title="تعذّر تحميل الواجبات"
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
          <section aria-label="ملخص الواجبات">
            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <SkeletonStatCard key={index} />
                ))}
              </div>
            ) : (
              <StatGrid>
                <StatCard
                  label="إجمالي الواجبات"
                  value={formatCount(stats.total)}
                  icon={ClipboardList}
                  tone="navy"
                />
                <StatCard
                  label="قيد الانتظار"
                  value={formatCount(stats.pending)}
                  icon={FileText}
                  tone="warning"
                />
                <StatCard
                  label="مُسلَّم"
                  value={formatCount(stats.submitted)}
                  icon={Send}
                  tone="info"
                />
                <StatCard
                  label="مُصحَّح"
                  value={formatCount(stats.graded)}
                  icon={CheckCircle2}
                  tone="success"
                />
              </StatGrid>
            )}
          </section>

          <Card>
            <CardHeader>
              <CardTitle>واجباتي</CardTitle>
              {status === "ready" ? (
                <Pill tone="neutral" size="sm">
                  {formatCount(filtered.length)} من{" "}
                  {formatCount(assignments.length)}
                </Pill>
              ) : null}
            </CardHeader>

            <CardContent>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="تصفية حسب المقرر"
              >
                <FilterTab
                  label="كل المقررات"
                  count={assignments.length}
                  active={courseFilter === "all"}
                  onClick={() => setCourseFilter("all")}
                />
                {courses.map((course) => (
                  <FilterTab
                    key={course.id}
                    label={
                      [course.code, course.title].filter(Boolean).join(" — ") ||
                      "مقرر"
                    }
                    count={
                      assignments.filter(
                        (assignment) =>
                          assignment.course_id === course.id,
                      ).length
                    }
                    active={courseFilter === String(course.id)}
                    onClick={() => setCourseFilter(String(course.id))}
                  />
                ))}
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <SearchInput
                  label="بحث في الواجبات"
                  placeholder="بحث بالعنوان أو المقرر…"
                  autoComplete="off"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                <Select
                  aria-label="تصفية حسب الحالة"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="all">كل الحالات</option>
                  <option value="pending">قيد الانتظار</option>
                  <option value="overdue">متأخر</option>
                  <option value="submitted">مُسلَّم</option>
                  <option value="late">مُسلَّم متأخرًا</option>
                  <option value="graded">مُصحَّح</option>
                </Select>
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
                {loading ? (
                  <div className="grid gap-3 md:grid-cols-2">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <Card key={index} className="p-4">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="mt-3 h-6 w-2/3" />
                        <Skeleton className="mt-2 h-3 w-full" />
                        <Skeleton className="mt-3 h-9 w-full" />
                      </Card>
                    ))}
                  </div>
                ) : filtered.length === 0 ? (
                  <EmptyState
                    icon={ClipboardList}
                    title={
                      assignments.length === 0
                        ? "لا توجد واجبات مسجلة"
                        : "لا توجد واجبات مطابقة"
                    }
                    description={
                      assignments.length === 0
                        ? "ستظهر واجباتك هنا فور إضافتها من قبل الأستاذ."
                        : "جرّب تغيير المقرر أو الحالة أو كلمة البحث."
                    }
                  />
                ) : (
                  <ul className="grid gap-3 md:grid-cols-2">
                    {filtered.map((assignment) => {
                      const meta = statusMeta(assignment.status);
                      const canSubmit =
                        assignment.status === "pending" ||
                        assignment.status === "overdue";

                      return (
                        <li key={assignment.id}>
                          <Card className="flex h-full flex-col p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <Pill tone="info" size="sm">
                                واجب
                              </Pill>
                              <Pill tone={meta.tone} size="sm" dot>
                                {meta.label}
                              </Pill>
                            </div>

                            <h3 className="mt-2 text-sm font-bold text-az-ink">
                              {assignment.title || "واجب"}
                            </h3>
                            <p className="mt-0.5 text-[11px] text-az-muted">
                              {[assignment.course_code, assignment.course_title]
                                .filter(Boolean)
                                .join(" — ") || "—"}
                            </p>

                            {assignment.description ? (
                              <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-az-muted">
                                {assignment.description}
                              </p>
                            ) : null}

                            <p className="mt-2 text-[11px] leading-5 text-az-muted">
                              الدرجة القصوى:{" "}
                              {formatCount(assignment.max_points)}
                              {assignment.due_at
                                ? ` · آخر موعد: ${formatAbsoluteTime(
                                    assignment.due_at,
                                  )}`
                                : ""}
                            </p>

                            {assignment.submitted_at ? (
                              <p className="mt-1 text-[10px] text-az-muted">
                                سُلِّم في:{" "}
                                {formatAbsoluteTime(assignment.submitted_at)}
                              </p>
                            ) : null}

                            {assignment.points !== null &&
                            assignment.status === "graded" ? (
                              <p className="mt-2 text-xs font-bold text-az-ok">
                                درجتك: {formatCount(assignment.points)} من{" "}
                                {formatCount(assignment.max_points)}
                              </p>
                            ) : null}

                            {assignment.feedback ? (
                              <p className="mt-1 rounded-az-sm bg-az-subtle px-2 py-1.5 text-[11px] leading-5 text-az-muted">
                                ملاحظة الأستاذ: {assignment.feedback}
                              </p>
                            ) : null}

                            {assignment.submission_text ? (
                              <div className="mt-2 rounded-az-sm border border-az-line bg-az-subtle px-2.5 py-2">
                                <p className="text-[10px] font-semibold text-az-muted">
                                  نصك المُسلَّم
                                </p>
                                <p className="mt-1 line-clamp-3 text-[11px] leading-5 text-az-ink">
                                  {assignment.submission_text}
                                </p>
                              </div>
                            ) : null}

                            <div className="mt-auto pt-3">
                              {canSubmit ? (
                                <Button
                                  size="sm"
                                  variant="gold"
                                  className="w-full"
                                  onClick={() => openSubmit(assignment)}
                                >
                                  <Send
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  تسليم الواجب
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="w-full"
                                  disabled
                                >
                                  {meta.label}
                                </Button>
                              )}
                            </div>
                          </Card>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <Modal
        open={target !== null}
        onClose={() => {
          if (!submitting) setTarget(null);
        }}
        title="تسليم الواجب"
        description={
          target
            ? `${target.title}${target.course_title ? ` — ${target.course_title}` : ""}`
            : undefined
        }
        closeOnBackdrop={!submitting}
        closeOnEscape={!submitting}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setTarget(null)}
              disabled={submitting}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void handleSubmit()}
              disabled={submitting}
              aria-busy={submitting}
            >
              {submitting ? (
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
              تسليم الواجب
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {submitError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
            >
              {submitError}
            </p>
          ) : null}

          <p className="text-xs leading-6 text-az-muted">
            التسليم بنص مكتوب فقط. الحد الأدنى 3 أحرف.
          </p>

          <div>
            <label
              htmlFor="assignment-text"
              className="text-xs font-semibold text-az-ink"
            >
              نص التسليم
            </label>
            <Textarea
              id="assignment-text"
              className="mt-1.5"
              rows={7}
              maxLength={5000}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="اكتب إجابتك أو ملخص عملك هنا…"
              disabled={submitting}
              autoFocus
            />
            <p className="mt-1 text-[10px] text-az-muted">
              {formatCount(text.trim().length)} حرف
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
