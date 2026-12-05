"use client";

import {
  CalendarDays,
  CheckCircle2,
  FileText,
  Loader2,
  PlayCircle,
  RefreshCw,
  Star,
  WifiOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Pill, type PillTone } from "@/components/ui/pill";
import { SearchInput } from "@/components/ui/search-input";
import { Select } from "@/components/ui/input";
import { Skeleton, SkeletonStatCard } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { cn } from "@/lib/cn";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import {
  takeExam,
  type ExamTakeData,
  type StudentExam,
} from "@/lib/student/exams";
import { useStudentExams } from "@/lib/student/use-student-exams";
import { ExamRunner } from "./exam-runner";

const STATUS_META: Record<string, { label: string; tone: PillTone }> = {
  open: { label: "جارٍ الآن", tone: "success" },
  upcoming: { label: "قادم", tone: "warning" },
  completed: { label: "مكتمل", tone: "info" },
  missed: { label: "فائت", tone: "danger" },
};

const KIND_LABELS: Record<string, string> = {
  exam: "اختبار رسمي",
  quiz: "اختبار قصير",
};

const FILTERS = [
  { value: "all", label: "الكل" },
  { value: "open", label: "جارٍ" },
  { value: "upcoming", label: "قادم" },
  { value: "completed", label: "مكتمل" },
  { value: "missed", label: "فائت" },
];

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

export function StudentExamsPage() {
  const { status, exams, courses, stats, refresh } = useStudentExams();
  const [filter, setFilter] = useState("all");
  const [courseFilter, setCourseFilter] = useState("all");
  const [query, setQuery] = useState("");

  const [startTarget, setStartTarget] = useState<StudentExam | null>(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [takeData, setTakeData] = useState<ExamTakeData | null>(null);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const loading = status === "loading";

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return exams.filter((exam) => {
      if (filter !== "all" && exam.status !== filter) return false;
      if (
        courseFilter !== "all" &&
        String(exam.course_id) !== courseFilter
      ) {
        return false;
      }
      if (search) {
        const haystack =
          `${exam.title} ${exam.course_title ?? ""} ${exam.course_code ?? ""} ${exam.description ?? ""}`.toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    });
  }, [exams, filter, courseFilter, query]);

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: exams.length };
    for (const exam of exams) {
      result[exam.status] = (result[exam.status] ?? 0) + 1;
    }
    return result;
  }, [exams]);

  async function startAttempt() {
    if (!startTarget || starting) return;
    setStarting(true);
    setStartError(null);

    try {
      const data = await takeExam(startTarget.id);
      setTakeData(data);
      setStartTarget(null);
      setNotice({
        kind: "success",
        text: "بدأت المحاولة. تُحفظ إجاباتك تلقائيًا.",
      });
    } catch (error) {
      setStartError(
        error instanceof Error ? error.message : "تعذّر بدء الاختبار.",
      );
    } finally {
      setStarting(false);
    }
  }

  function handleRunnerClose() {
    setTakeData(null);
    void refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-az-ink">الاختبارات</h2>
          <p className="mt-1 text-xs text-az-muted">
            اختباراتك المتاحة والقادمة والمكتملة، مع بدء المحاولة.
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
          title="تعذّر تحميل الاختبارات"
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
          <section aria-label="ملخص الاختبارات">
            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <SkeletonStatCard key={index} />
                ))}
              </div>
            ) : (
              <StatGrid>
                <StatCard
                  label="إجمالي الاختبارات"
                  value={formatCount(stats.total)}
                  icon={FileText}
                  tone="navy"
                />
                <StatCard
                  label="مكتملة"
                  value={formatCount(stats.completed)}
                  icon={CheckCircle2}
                  tone="success"
                />
                <StatCard
                  label="قادمة"
                  value={formatCount(stats.upcoming)}
                  icon={CalendarDays}
                  tone="info"
                />
                <StatCard
                  label="متوسط الدرجات"
                  value={`${formatCount(stats.average)}%`}
                  icon={Star}
                  tone="gold"
                />
              </StatGrid>
            )}
          </section>

          <Card>
            <CardHeader>
              <CardTitle>اختباراتي</CardTitle>
              {status === "ready" ? (
                <Pill tone="neutral" size="sm">
                  {formatCount(filtered.length)} من {formatCount(exams.length)}
                </Pill>
              ) : null}
            </CardHeader>

            <CardContent>
              <div className="flex flex-wrap gap-2">
                {FILTERS.map((item) => (
                  <FilterTab
                    key={item.value}
                    label={item.label}
                    count={counts[item.value] ?? 0}
                    active={filter === item.value}
                    onClick={() => setFilter(item.value)}
                  />
                ))}
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <SearchInput
                  label="بحث في الاختبارات"
                  placeholder="بحث بالعنوان أو المقرر…"
                  autoComplete="off"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                <Select
                  aria-label="تصفية حسب المقرر"
                  value={courseFilter}
                  onChange={(event) => setCourseFilter(event.target.value)}
                >
                  <option value="all">كل المقررات</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} — {course.title}
                    </option>
                  ))}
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
                    icon={FileText}
                    title={
                      exams.length === 0
                        ? "لا توجد اختبارات مسجلة"
                        : "لا توجد اختبارات مطابقة"
                    }
                    description={
                      exams.length === 0
                        ? "ستظهر اختباراتك هنا فور نشرها من قبل الأستاذ."
                        : "جرّب تغيير الحالة أو المقرر أو كلمة البحث."
                    }
                  />
                ) : (
                  <ul className="grid gap-3 md:grid-cols-2">
                    {filtered.map((exam) => {
                      const meta = statusMeta(exam.status);
                      const canStart = exam.status === "open";

                      return (
                        <li key={exam.id}>
                          <Card className="flex h-full flex-col p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <Pill tone="info" size="sm">
                                {KIND_LABELS[exam.exam_kind] ??
                                  exam.exam_kind}
                              </Pill>
                              <Pill tone={meta.tone} size="sm" dot>
                                {meta.label}
                              </Pill>
                            </div>

                            <h3 className="mt-2 text-sm font-bold text-az-ink">
                              {exam.title || "اختبار"}
                            </h3>
                            <p className="mt-0.5 text-[11px] text-az-muted">
                              {[exam.course_code, exam.course_title]
                                .filter(Boolean)
                                .join(" — ") || "—"}
                            </p>

                            {exam.description ? (
                              <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-az-muted">
                                {exam.description}
                              </p>
                            ) : null}

                            <p className="mt-2 text-[11px] leading-5 text-az-muted">
                              {formatCount(exam.duration_min)} دقيقة ·{" "}
                              {formatCount(exam.questions_count)} سؤال ·{" "}
                              {formatCount(exam.total_points)} نقطة
                            </p>
                            <p className="mt-1 text-[10px] text-az-muted">
                              المحاولات: {formatCount(exam.attempts_count)} من{" "}
                              {formatCount(exam.max_attempts)}
                              {exam.attempts_left > 0
                                ? ` · متبقٍ ${formatCount(exam.attempts_left)}`
                                : " · مكتملة"}
                            </p>

                            {exam.starts_at ? (
                              <p className="mt-1 text-[10px] text-az-muted">
                                يبدأ: {formatAbsoluteTime(exam.starts_at)}
                              </p>
                            ) : null}
                            {exam.ends_at ? (
                              <p className="text-[10px] text-az-muted">
                                ينتهي: {formatAbsoluteTime(exam.ends_at)}
                              </p>
                            ) : null}

                            {exam.score !== null ? (
                              <p className="mt-2 text-xs font-bold text-az-ok">
                                أفضل نتيجة: {formatCount(exam.score)} من{" "}
                                {formatCount(exam.total_points)}
                              </p>
                            ) : null}

                            <div className="mt-auto pt-3">
                              {canStart ? (
                                <Button
                                  size="sm"
                                  variant="gold"
                                  className="w-full"
                                  onClick={() => {
                                    setStartTarget(exam);
                                    setStartError(null);
                                  }}
                                >
                                  <PlayCircle
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  {exam.attempts_count > 0
                                    ? "محاولة جديدة"
                                    : "ابدأ الاختبار"}
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="w-full"
                                  disabled
                                >
                                  {exam.status === "upcoming"
                                    ? "لم يبدأ بعد"
                                    : exam.status === "missed"
                                      ? "انتهت المهلة"
                                      : exam.status === "completed"
                                        ? "مكتمل"
                                        : "غير متاح"}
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
        open={startTarget !== null}
        onClose={() => {
          if (!starting) setStartTarget(null);
        }}
        title="بدء الاختبار"
        description={
          startTarget
            ? `${startTarget.title}${startTarget.course_title ? ` — ${startTarget.course_title}` : ""}`
            : undefined
        }
        closeOnBackdrop={!starting}
        closeOnEscape={!starting}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setStartTarget(null)}
              disabled={starting}
            >
              إلغاء
            </Button>
            <Button
              variant="gold"
              onClick={() => void startAttempt()}
              disabled={starting}
              aria-busy={starting}
            >
              {starting ? (
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
              )}
              بدء المحاولة
            </Button>
          </>
        }
      >
        {startTarget ? (
          <div className="space-y-3">
            {startError ? (
              <p
                role="alert"
                className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
              >
                {startError}
              </p>
            ) : null}

            <dl className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-az-sm border border-az-line bg-az-subtle px-2 py-2">
                <dt className="text-[11px] text-az-muted">المدة</dt>
                <dd className="mt-0.5 text-sm font-bold text-az-ink">
                  {formatCount(startTarget.duration_min)} د
                </dd>
              </div>
              <div className="rounded-az-sm border border-az-line bg-az-subtle px-2 py-2">
                <dt className="text-[11px] text-az-muted">الأسئلة</dt>
                <dd className="mt-0.5 text-sm font-bold text-az-ink">
                  {formatCount(startTarget.questions_count)}
                </dd>
              </div>
              <div className="rounded-az-sm border border-az-line bg-az-subtle px-2 py-2">
                <dt className="text-[11px] text-az-muted">النقاط</dt>
                <dd className="mt-0.5 text-sm font-bold text-az-ink">
                  {formatCount(startTarget.total_points)}
                </dd>
              </div>
            </dl>

            <p className="text-xs leading-6 text-az-muted">
              تُحفظ الإجابات تلقائيًا أثناء الحل. بعد التأكيد تبدأ المحاولة
              ويُحسب وقتها من الآن.
            </p>
            <p className="text-xs font-semibold text-az-ink">
              المحاولات المتبقية: {formatCount(startTarget.attempts_left)} من{" "}
              {formatCount(startTarget.max_attempts)}
            </p>
          </div>
        ) : null}
      </Modal>

      {takeData ? (
        <ExamRunner
          take={takeData}
          onClose={handleRunnerClose}
          onSubmitted={() => {
            setNotice({
              kind: "success",
              text: "تم تسليم الاختبار بنجاح.",
            });
          }}
        />
      ) : null}
    </div>
  );
}
