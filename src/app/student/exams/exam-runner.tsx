"use client";

import { CheckCircle2, Clock, Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import { cn } from "@/lib/cn";
import {
  saveAssignmentAnswer,
  submitAssignment as submitAssignmentQuiz,
} from "@/lib/student/assignments";
import {
  saveExamAnswer,
  submitExam,
  type ExamAnswer,
  type ExamQuestion,
  type ExamTakeData,
} from "@/lib/student/exams";
import { formatCount } from "@/lib/owner/format";

const TYPE_LABELS: Record<string, string> = {
  mcq: "اختيار من متعدد",
  multi: "متعدد الإجابات",
  truefalse: "صح / خطأ",
  essay: "مقالي",
};

function isAnswered(question: ExamQuestion, answer: ExamAnswer): boolean {
  if (question.type === "essay") return answer.text.trim().length > 0;
  if (question.type === "multi") return answer.choice_indices.length > 0;
  return answer.choice_index !== null;
}

function remainingSeconds(
  startedAt: string | null,
  durationMin: number | null,
): number | null {
  if (!startedAt || !durationMin) return null;
  const deadline = new Date(startedAt).getTime() + durationMin * 60_000;
  if (Number.isNaN(deadline)) return null;
  return Math.max(0, Math.floor((deadline - Date.now()) / 1000));
}

function formatRemaining(totalSeconds: number): string {
  const seconds = Math.max(0, totalSeconds);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(rest)}`
    : `${pad(minutes)}:${pad(rest)}`;
}

type ExamRunnerProps = {
  take: ExamTakeData;
  onClose: () => void;
  onSubmitted: () => void;
  mode?: "exam" | "assignment";
};

export function ExamRunner({
  take,
  onClose,
  onSubmitted,
  mode = "exam",
}: ExamRunnerProps) {
  const isAssignment = mode === "assignment";
  const saveAnswer = isAssignment ? saveAssignmentAnswer : saveExamAnswer;
  const submitAttempt = isAssignment ? submitAssignmentQuiz : submitExam;
  const [answers, setAnswers] = useState<Record<number, ExamAnswer>>(() => {
    const initial: Record<number, ExamAnswer> = {};
    for (const question of take.questions) {
      initial[question.id] = question.my_answer;
    }
    return initial;
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(() =>
    isAssignment
      ? null
      : remainingSeconds(take.attemptStartedAt, take.exam.durationMin),
  );
  const autoSubmitted = useRef(false);
  const submitRef = useRef<() => void>(() => {});

  const answeredCount = take.questions.filter((question) =>
    isAnswered(question, answers[question.id]),
  ).length;
  const timeUp = remaining !== null && remaining <= 0;
  const locked = submitted || timeUp;

  async function persist(question: ExamQuestion, answer: ExamAnswer) {
    setSaving(true);
    setSaveError(null);
    try {
      const outcome = await saveAnswer(take.attemptId, question.id, answer);
      if (!outcome.ok) setSaveError(outcome.error);
    } finally {
      setSaving(false);
    }
  }

  function updateAnswer(
    question: ExamQuestion,
    next: ExamAnswer,
    persistNow = true,
  ) {
    if (locked) return;
    setAnswers((current) => ({ ...current, [question.id]: next }));
    if (persistNow) {
      void persist(question, next);
    }
  }

  const handleSubmit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const outcome = await submitAttempt(take.attemptId);
      if (!outcome.ok) {
        setSubmitError(outcome.error);
        return;
      }

      setScore(outcome.score);
      setSubmitted(true);
      setConfirming(false);
      onSubmitted();
    } finally {
      setSubmitting(false);
    }
  }, [onSubmitted, submitAttempt, submitting, take.attemptId]);

  useEffect(() => {
    submitRef.current = handleSubmit;
  }, [handleSubmit]);

  useEffect(() => {
    if (!take.attemptStartedAt || !take.exam.durationMin) return;

    const tick = () => {
      const next = remainingSeconds(
        take.attemptStartedAt,
        take.exam.durationMin,
      );
      setRemaining(next);
      if (next !== null && next <= 0 && !autoSubmitted.current) {
        autoSubmitted.current = true;
        submitRef.current();
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [take.attemptStartedAt, take.exam.durationMin, submitted]);

  return (
    <Modal
      open
      onClose={() => {
        if (!submitting) onClose();
      }}
      title={take.exam.title || (isAssignment ? "الواجب" : "الاختبار")}
      description={
        [take.exam.courseCode, take.exam.courseTitle]
          .filter(Boolean)
          .join(" — ") || undefined
      }
      size="lg"
      closeOnBackdrop={false}
      footer={
        submitted ? (
          <Button onClick={onClose}>إغلاق</Button>
        ) : confirming ? (
          <>
            <Button
              variant="outline"
              onClick={() => setConfirming(false)}
              disabled={submitting}
            >
              متابعة الحل
            </Button>
            <Button
              variant="success"
              onClick={() => void handleSubmit()}
              disabled={submitting}
              aria-busy={submitting}
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              )}
              تأكيد التسليم
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" onClick={onClose}>
              إغلاق مؤقت
            </Button>
            <Button variant="success" onClick={() => setConfirming(true)}>
              {isAssignment ? "تسليم الواجب" : "تسليم الاختبار"}
            </Button>
          </>
        )
      }
    >
      <div className="space-y-4">
        {submitted ? (
          <div className="rounded-az-md border border-az-ok/20 bg-az-ok-bg p-4 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-az-ok" aria-hidden="true" />
            <p className="mt-2 text-sm font-bold text-az-ok">
              {isAssignment ? "تم تسليم الواجب" : "تم تسليم الاختبار"}
            </p>
            {take.exam.showScore ? (
              <p className="mt-1 text-xs text-az-ok">
                نتيجتك: {formatCount(score)} من{" "}
                {formatCount(take.exam.totalPoints)}
              </p>
            ) : (
              <p className="mt-1 text-xs text-az-ok">
                تم استلام إجاباتك. ستظهر النتيجة حسب إعدادات الاختبار.
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 rounded-az-sm border border-az-line bg-az-subtle px-3 py-2 text-[11px] text-az-muted">
              <span>
                {!isAssignment && take.exam.durationMin
                  ? `${formatCount(take.exam.durationMin)} دقيقة · `
                  : ""}
                {formatCount(take.exam.questionsCount)} سؤال ·{" "}
                {formatCount(take.exam.totalPoints)} نقطة
              </span>
              <Pill
                tone={saving ? "warning" : "success"}
                size="sm"
                dot
              >
                {saving ? "جارٍ الحفظ…" : "حفظ تلقائي"}
              </Pill>
              {!isAssignment && take.exam.maxAttempts > 1 ? (
                <Pill tone="neutral" size="sm">
                  المحاولة {formatCount(take.exam.attemptNumber)} من{" "}
                  {formatCount(take.exam.maxAttempts)}
                </Pill>
              ) : null}
              {remaining !== null ? (
                <Pill
                  tone={
                    remaining <= 60
                      ? "danger"
                      : remaining <= 300
                        ? "warning"
                        : "info"
                  }
                  size="sm"
                  dot
                >
                  <Clock className="me-1 inline h-3 w-3" aria-hidden="true" />
                  {remaining <= 0
                    ? "انتهى الوقت"
                    : `الوقت ${formatRemaining(remaining)}`}
                </Pill>
              ) : null}
              <span className="ms-auto">
                أُجبت عن {formatCount(answeredCount)} من{" "}
                {formatCount(take.exam.questionsCount)}
              </span>
            </div>

            {timeUp && !submitted ? (
              <p
                role="alert"
                className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
              >
                انتهى وقت الاختبار. يُسلّم النظام محاولتك تلقائيًا بالإجابات
                المحفوظة.
              </p>
            ) : null}

            {saveError ? (
              <p
                role="alert"
                className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
              >
                {saveError}
              </p>
            ) : null}

            {submitError ? (
              <p
                role="alert"
                className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
              >
                {submitError}
              </p>
            ) : null}

            {confirming ? (
              <p
                role="status"
                className="rounded-az-sm border border-az-warn/25 bg-az-warn-bg px-3 py-2 text-xs leading-5 text-az-warn"
              >
                {isAssignment
                  ? "هل أنت متأكد من تسليم الواجب؟ لن تتمكن من تعديل الإجابات بعد التسليم."
                  : "هل أنت متأكد من تسليم الاختبار؟ لن تتمكن من تعديل الإجابات بعد التسليم."}
              </p>
            ) : null}

            <ol className="space-y-4">
              {take.questions.map((question, index) => {
                const answer = answers[question.id];
                const options = question.options;

                return (
                  <li
                    key={question.id}
                    className="rounded-az-md border border-az-line p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-az-ink">
                        {index + 1}. {question.text}
                      </p>
                      <Pill tone="neutral" size="sm">
                        {formatCount(question.points)} نقطة
                      </Pill>
                    </div>
                    <p className="mt-1 text-[10px] text-az-muted">
                      {TYPE_LABELS[question.type] ?? question.type}
                    </p>

                    {question.type === "essay" ? (
                      <div className="mt-2">
                        <Textarea
                          rows={4}
                          maxLength={5000}
                          value={answer.text}
                          disabled={locked}
                          onChange={(event) =>
                            updateAnswer(
                              question,
                              { ...answer, text: event.target.value },
                              false,
                            )
                          }
                          onBlur={() => void persist(question, answer)}
                          placeholder="اكتب إجابتك هنا…"
                        />
                        <p className="mt-1 text-[10px] text-az-muted">
                          {formatCount(answer.text.length)} / 5000
                        </p>
                      </div>
                    ) : options.length > 0 ? (
                      <ul className="mt-2 space-y-1.5">
                        {options.map((option, optionIndex) => {
                          const multi = question.type === "multi";
                          const checked = multi
                            ? answer.choice_indices.includes(optionIndex)
                            : answer.choice_index === optionIndex;

                          return (
                            <li key={`${question.id}-${optionIndex}`}>
                              <label
                                className={cn(
                                  "flex cursor-pointer items-start gap-2 rounded-az-sm border px-3 py-2 text-xs transition-colors",
                                  checked
                                    ? "border-az-gold bg-az-gold/10 text-az-ink"
                                    : "border-az-line text-az-muted hover:bg-az-subtle",
                                )}
                              >
                                <input
                                  type={multi ? "checkbox" : "radio"}
                                  name={`question-${question.id}`}
                                  checked={checked}
                                  disabled={locked}
                                  onChange={() => {
                                    if (multi) {
                                      const next = checked
                                        ? answer.choice_indices.filter(
                                            (item) => item !== optionIndex,
                                          )
                                        : [
                                            ...answer.choice_indices,
                                            optionIndex,
                                          ].sort((a, b) => a - b);
                                      updateAnswer(question, {
                                        ...answer,
                                        choice_indices: next,
                                      });
                                    } else {
                                      updateAnswer(question, {
                                        ...answer,
                                        choice_index: optionIndex,
                                      });
                                    }
                                  }}
                                  className="mt-0.5 h-4 w-4 accent-az-gold"
                                />
                                <span>{option}</span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-az-muted">
                        لا توجد خيارات لهذا السؤال.
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </div>
    </Modal>
  );
}
