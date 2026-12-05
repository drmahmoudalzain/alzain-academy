"use client";

import {
  CheckCircle2,
  ClipboardList,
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
import { Pill } from "@/components/ui/pill";
import { Skeleton, SkeletonStatCard } from "@/components/ui/skeleton";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { cn } from "@/lib/cn";
import { formatAbsoluteTime, formatCount } from "@/lib/owner/format";
import {
  takeAssignment,
  type StudentAssignmentQuiz,
} from "@/lib/student/assignments";
import type { ExamTakeData } from "@/lib/student/exams";
import { useStudentAssignments } from "@/lib/student/use-student-assignments";
import { ExamRunner } from "../exams/exam-runner";

function statusMeta(quiz: StudentAssignmentQuiz): {
  label: string;
  tone: "success" | "warning" | "info" | "danger";
} {
  if (quiz.submitted_at) return { label: "مكتمل", tone: "success" };
  if (quiz.attempt_status === "in_progress") {
    return { label: "قيد الحل", tone: "warning" };
  }
  return { label: "لم يبدأ", tone: "info" };
}

export function StudentAssignmentsPage() {
  const { status, quizzes, stats, refresh } = useStudentAssignments();
  const [startTarget, setStartTarget] =
    useState<StudentAssignmentQuiz | null>(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [takeData, setTakeData] = useState<ExamTakeData | null>(null);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const loading = status === "loading";
  const earnedPoints = quizzes.reduce(
    (sum, quiz) => sum + (quiz.score ?? 0),
    0,
  );

  const groups = useMemo(() => {
    const map = new Map<
      number,
      {
        course_id: number;
        course_title: string | null;
        course_code: string | null;
        rows: StudentAssignmentQuiz[];
      }
    >();
    for (const quiz of quizzes) {
      const group = map.get(quiz.course_id) ?? {
        course_id: quiz.course_id,
        course_title: quiz.course_title,
        course_code: quiz.course_code,
        rows: [],
      };
      group.rows.push(quiz);
      map.set(quiz.course_id, group);
    }
    return [...map.values()];
  }, [quizzes]);

  async function startAttempt() {
    if (!startTarget || starting) return;
    setStarting(true);
    setStartError(null);
    try {
      const data = await takeAssignment(startTarget.id);
      setTakeData(data);
      setStartTarget(null);
      setNotice({
        kind: "success",
        text: "بدأت الواجب. تُحفظ إجاباتك تلقائيًا.",
      });
    } catch (error) {
      setStartError(
        error instanceof Error ? error.message : "تعذّر بدء الواجب.",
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
          <h2 className="text-lg font-bold text-az-ink">واجباتي</h2>
          <p className="mt-1 text-xs text-az-muted">
            واجبات مسارك: 10 واجبات × 30 نقطة = 300 نقطة للمقرر.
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
                  label="قيد الانتظار"
                  value={formatCount(stats.pending)}
                  icon={ClipboardList}
                  tone="warning"
                />
                <StatCard
                  label="النقاط المكتسبة"
                  value={formatCount(earnedPoints)}
                  icon={Star}
                  tone="gold"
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

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : quizzes.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="لا توجد واجبات متاحة"
              description="ستظهر واجباتك هنا بعد نشرها من قبل الأستاذ."
            />
          ) : (
            <div className="space-y-4">
              {groups.map((group) => {
                const courseCount =
                  group.rows[0]?.course_quiz_count ?? group.rows.length;
                const coursePoints = group.rows.reduce(
                  (sum, row) => sum + row.total_points,
                  0,
                );
                return (
                  <Card key={group.course_id}>
                    <CardHeader>
                      <div>
                        <CardTitle>
                          {group.course_title ?? "مقرر"}
                        </CardTitle>
                        <p
                          lang="en"
                          dir="ltr"
                          className="mt-0.5 text-[11px] text-az-muted"
                        >
                          {group.course_code ?? "—"}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Pill
                          tone={courseCount >= 10 ? "success" : "warning"}
                          size="sm"
                        >
                          {formatCount(courseCount)} / 10 واجب
                        </Pill>
                        <Pill
                          tone={coursePoints >= 300 ? "success" : "warning"}
                          size="sm"
                        >
                          {formatCount(coursePoints)} / 300 نقطة
                        </Pill>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <ul className="divide-y divide-az-line rounded-az-sm border border-az-line">
                        {group.rows.map((quiz) => {
                          const meta = statusMeta(quiz);
                          const completed = Boolean(quiz.submitted_at);
                          return (
                            <li
                              key={quiz.id}
                              className="flex flex-wrap items-center gap-3 px-3 py-3"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-az-ink">
                                  {quiz.title || "واجب"}
                                </p>
                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-az-muted">
                                  <Pill tone={meta.tone} size="sm" dot>
                                    {meta.label}
                                  </Pill>
                                  <span>
                                    {formatCount(quiz.question_count)} سؤال ·{" "}
                                    {formatCount(quiz.total_points)} / 30 نقطة
                                  </span>
                                  {quiz.submitted_at ? (
                                    <span>
                                      سُلّم:{" "}
                                      {formatAbsoluteTime(quiz.submitted_at)}
                                    </span>
                                  ) : null}
                                </div>
                                {quiz.description ? (
                                  <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-az-muted">
                                    {quiz.description}
                                  </p>
                                ) : null}
                                {completed ? (
                                  <p className="mt-1 text-[11px] font-bold text-az-ok">
                                    نتيجتك: {formatCount(quiz.score)} من{" "}
                                    {formatCount(quiz.total_points)}
                                  </p>
                                ) : null}
                              </div>
                              <Button
                                size="sm"
                                variant={completed ? "outline" : "gold"}
                                disabled={completed}
                                onClick={() => {
                                  setStartTarget(quiz);
                                  setStartError(null);
                                }}
                              >
                                {completed ? (
                                  <CheckCircle2
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <PlayCircle
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                )}
                                {completed
                                  ? "مكتمل"
                                  : quiz.attempt_status === "in_progress"
                                    ? "متابعة"
                                    : "ابدأ الواجب"}
                              </Button>
                            </li>
                          );
                        })}
                      </ul>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      <Modal
        open={startTarget !== null}
        onClose={() => {
          if (!starting) setStartTarget(null);
        }}
        title="بدء الواجب"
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
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
              )}
              بدء الواجب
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

            <dl className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-az-sm border border-az-line bg-az-subtle px-2 py-2">
                <dt className="text-[11px] text-az-muted">الأسئلة</dt>
                <dd className="mt-0.5 text-sm font-bold text-az-ink">
                  {formatCount(startTarget.question_count)}
                </dd>
              </div>
              <div className="rounded-az-sm border border-az-line bg-az-subtle px-2 py-2">
                <dt className="text-[11px] text-az-muted">النقاط</dt>
                <dd className="mt-0.5 text-sm font-bold text-az-ink">
                  {formatCount(startTarget.total_points)} / 30
                </dd>
              </div>
            </dl>

            <p className="text-xs leading-6 text-az-muted">
              تُحفظ الإجابات تلقائيًا أثناء الحل. درجة الواجب 30 نقطة، وعليك
              إكمال 10 واجبات لكل مقرر.
            </p>
          </div>
        ) : null}
      </Modal>

      {takeData ? (
        <ExamRunner
          take={takeData}
          mode="assignment"
          onClose={handleRunnerClose}
          onSubmitted={() => {
            setNotice({
              kind: "success",
              text: "تم تسليم الواجب بنجاح.",
            });
          }}
        />
      ) : null}
    </div>
  );
}
