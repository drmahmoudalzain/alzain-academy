"use client";

import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  WifiOff,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/owner/format";
import {
  generateAiQuestions,
  type AiQuestionDifficulty,
  type AiQuestionType,
  type GeneratedQuestion,
} from "@/lib/shared/ai-questions";
import {
  deleteAssessmentQuestion,
  fetchAssessmentDetail,
  reorderAssessmentQuestions,
  saveAssessmentQuestion,
  type AssessmentDetail,
  type AssessmentQuestion,
  type QuestionType,
} from "@/lib/shared/assessments";

const TYPE_LABELS: Record<QuestionType, string> = {
  mcq: "اختيار من متعدد",
  multi: "متعدد الإجابات",
  truefalse: "صح / خطأ",
  essay: "مقالي",
};

type Draft = {
  id: number | null;
  type: QuestionType;
  text: string;
  points: string;
  options: string[];
  correctIndex: number | null;
  correctIndices: number[];
};

function newDraft(type: QuestionType = "mcq"): Draft {
  return {
    id: null,
    type,
    text: "",
    points: "1",
    options:
      type === "truefalse"
        ? ["صح", "خطأ"]
        : type === "essay"
          ? []
          : ["", ""],
    correctIndex: type === "truefalse" ? 0 : null,
    correctIndices: [],
  };
}

function draftFromQuestion(question: AssessmentQuestion): Draft {
  return {
    id: question.id,
    type: question.type,
    text: question.text,
    points: String(question.points || 1),
    options:
      question.type === "truefalse"
        ? ["صح", "خطأ"]
        : question.options.length > 0
          ? question.options
          : ["", ""],
    correctIndex: question.correct_index,
    correctIndices: question.correct_indices,
  };
}

function typeOptions(draft: Draft): string[] {
  if (draft.type === "truefalse") return ["صح", "خطأ"];
  return draft.options;
}

type QuestionEditorProps = {
  examId: number;
  audience?: "bachelor" | "other";
  onChanged?: () => void;
};

export function QuestionEditor({
  examId,
  audience = "bachelor",
  onChanged,
}: QuestionEditorProps) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [detail, setDetail] = useState<AssessmentDetail | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] =
    useState<AssessmentQuestion | null>(null);
  const [reordering, setReordering] = useState(false);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [aiOpen, setAiOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState("");
  const [aiCount, setAiCount] = useState("3");
  const [aiType, setAiType] = useState<AiQuestionType>("mixed");
  const [aiDifficulty, setAiDifficulty] =
    useState<AiQuestionDifficulty>("medium");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiQuestions, setAiQuestions] = useState<GeneratedQuestion[]>([]);
  const [aiRemaining, setAiRemaining] = useState<number | null>(null);
  const [addingAiIndex, setAddingAiIndex] = useState<number | null>(null);

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const data = await fetchAssessmentDetail(examId);
      setDetail(data);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, [examId]);

  useEffect(() => {
    let active = true;

    void fetchAssessmentDetail(examId)
      .then((data) => {
        if (!active) return;
        setDetail(data);
        setStatus("ready");
      })
      .catch(() => {
        if (!active) return;
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [examId]);

  const questions = detail?.questions ?? [];
  const totalPoints = detail?.total_points ?? 0;
  const effectiveAudience = detail?.audience ?? audience;
  const remaining =
    effectiveAudience === "other" ? Math.max(0, 30 - totalPoints) : null;

  function openAdd() {
    setFormError(null);
    setDraft(newDraft("mcq"));
  }

  function openEdit(question: AssessmentQuestion) {
    setFormError(null);
    setDraft(draftFromQuestion(question));
  }

  function changeType(type: QuestionType) {
    setDraft((current) => {
      if (!current || current.type === type) return current;
      return {
        ...current,
        type,
        options:
          type === "truefalse"
            ? ["صح", "خطأ"]
            : type === "essay"
              ? []
              : current.options.length >= 2
                ? current.options
                : ["", ""],
        correctIndex: type === "truefalse" ? 0 : null,
        correctIndices: [],
      };
    });
    setFormError(null);
  }

  function setOption(index: number, value: string) {
    setDraft((current) =>
      current
        ? {
            ...current,
            options: current.options.map((option, optionIndex) =>
              optionIndex === index ? value : option,
            ),
          }
        : current,
    );
  }

  function addOption() {
    setDraft((current) =>
      current && current.options.length < 6
        ? { ...current, options: [...current.options, ""] }
        : current,
    );
  }

  function removeOption(index: number) {
    setDraft((current) => {
      if (!current || current.options.length <= 2) return current;
      const options = current.options.filter(
        (_, optionIndex) => optionIndex !== index,
      );
      const correctIndex =
        current.correctIndex === null
          ? null
          : current.correctIndex === index
            ? null
            : current.correctIndex > index
              ? current.correctIndex - 1
              : current.correctIndex;
      return {
        ...current,
        options,
        correctIndex,
        correctIndices: current.correctIndices
          .filter((item) => item !== index)
          .map((item) => (item > index ? item - 1 : item)),
      };
    });
  }

  function toggleMulti(index: number) {
    setDraft((current) => {
      if (!current) return current;
      const checked = current.correctIndices.includes(index);
      return {
        ...current,
        correctIndices: checked
          ? current.correctIndices.filter((item) => item !== index)
          : [...current.correctIndices, index].sort((a, b) => a - b),
      };
    });
  }

  async function saveQuestion() {
    if (!draft || saving) return;

    const text = draft.text.trim();
    const points = Number(draft.points);

    if (!text) {
      setFormError("نص السؤال مطلوب.");
      return;
    }
    if (!Number.isFinite(points) || points <= 0) {
      setFormError("درجة السؤال يجب أن تكون أكبر من صفر.");
      return;
    }
    if (effectiveAudience === "other") {
      const currentPoints =
        draft.id === null
          ? 0
          : (questions.find((question) => question.id === draft.id)?.points ??
            0);
      if (totalPoints - currentPoints + points > 30) {
        setFormError("مجموع نقاط الواجب سيتجاوز 30.");
        return;
      }
    }

    const options = typeOptions(draft);
    if (draft.type !== "essay") {
      if (options.length < 2 || options.some((option) => !option.trim())) {
        setFormError("أضف خيارين صالحين على الأقل.");
        return;
      }
      if (draft.type === "multi") {
        if (draft.correctIndices.length === 0) {
          setFormError("حدد إجابة صحيحة واحدة على الأقل.");
          return;
        }
      } else if (
        draft.correctIndex === null ||
        draft.correctIndex < 0 ||
        draft.correctIndex >= options.length
      ) {
        setFormError("حدد الإجابة الصحيحة.");
        return;
      }
    }

    setSaving(true);
    setFormError(null);
    try {
      const result = await saveAssessmentQuestion({
        examId,
        questionId: draft.id,
        type: draft.type,
        text,
        options: options.map((option) => option.trim()),
        correctIndex:
          draft.type === "multi" ? null : draft.correctIndex,
        correctIndices:
          draft.type === "multi" ? draft.correctIndices : [],
        points,
        position: null,
      });

      if (!result.ok) {
        setFormError(result.error);
        return;
      }

      setDraft(null);
      setNotice({
        kind: "success",
        text: draft.id ? "تم تحديث السؤال." : "تمت إضافة السؤال.",
      });
      await load();
      onChanged?.();
    } finally {
      setSaving(false);
    }
  }

  async function removeQuestion(question: AssessmentQuestion) {
    if (deletingId !== null) return;
    setDeletingId(question.id);
    setNotice(null);
    try {
      const result = await deleteAssessmentQuestion(question.id);
      if (!result.ok) {
        setNotice({ kind: "error", text: result.error });
        return;
      }
      setPendingDelete(null);
      setNotice({ kind: "success", text: "تم حذف السؤال." });
      await load();
      onChanged?.();
    } finally {
      setDeletingId(null);
    }
  }

  function openAi() {
    setAiOpen(true);
    setAiError(null);
    setAiQuestions([]);
  }

  async function generateQuestions() {
    if (aiLoading) return;
    const topic = aiTopic.trim();
    const count = Number(aiCount);

    setAiError(null);
    if (!topic) {
      setAiError("اكتب موضوع الأسئلة أولًا.");
      return;
    }
    if (!Number.isInteger(count) || count < 1 || count > 10) {
      setAiError("عدد الأسئلة يجب أن يكون بين 1 و10.");
      return;
    }

    setAiLoading(true);
    try {
      const result = await generateAiQuestions({
        examId,
        topic,
        count,
        questionType: aiType,
        difficulty: aiDifficulty,
      });
      if (!result.ok) {
        setAiError(result.error);
        return;
      }
      setAiQuestions(result.questions);
      setAiRemaining(result.remaining);
    } catch {
      setAiError("تعذّر توليد الأسئلة. حاول مرة أخرى.");
    } finally {
      setAiLoading(false);
    }
  }

  async function addGeneratedQuestion(
    question: GeneratedQuestion,
    index: number,
  ) {
    if (addingAiIndex !== null) return;
    setAddingAiIndex(index);
    setAiError(null);
    try {
      const result = await saveAssessmentQuestion({
        examId,
        questionId: null,
        type: question.type,
        text: question.text,
        options: question.options,
        correctIndex: question.type === "multi" ? null : question.correctIndex,
        correctIndices:
          question.type === "multi" ? question.correctIndices : [],
        points: question.points,
        position: null,
      });
      if (!result.ok) {
        setAiError(result.error);
        return;
      }

      setNotice({ kind: "success", text: "تمت إضافة السؤال المولّد." });
      setAiQuestions((current) =>
        current.filter((_, itemIndex) => itemIndex !== index),
      );
      await load();
      onChanged?.();
    } finally {
      setAddingAiIndex(null);
    }
  }

  async function moveQuestion(index: number, direction: -1 | 1) {
    if (reordering) return;
    const target = index + direction;
    if (target < 0 || target >= questions.length) return;

    const next = [...questions];
    [next[index], next[target]] = [next[target], next[index]];
    setReordering(true);
    setNotice(null);
    try {
      const result = await reorderAssessmentQuestions(
        examId,
        next.map((question) => question.id),
      );
      if (!result.ok) {
        setNotice({ kind: "error", text: result.error });
        return;
      }
      setDetail((current) =>
        current
          ? {
              ...current,
              questions: next.map((question, position) => ({
                ...question,
                position,
              })),
            }
          : current,
      );
      onChanged?.();
    } finally {
      setReordering(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>الأسئلة</CardTitle>
        <div className="flex flex-wrap items-center gap-1.5">
          {detail ? (
            <>
              <Pill tone="neutral" size="sm">
                {formatCount(questions.length)} سؤال
              </Pill>
              <Pill
                tone={
                  effectiveAudience === "other" && totalPoints !== 30
                    ? "warning"
                    : "success"
                }
                size="sm"
              >
                {formatCount(totalPoints)}
                {effectiveAudience === "other" ? " / 30" : " نقطة"}
              </Pill>
            </>
          ) : null}
          <Button size="sm" variant="outline" onClick={() => void load()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            تحديث
          </Button>
          <Button
            size="sm"
            variant="gold"
            onClick={openAi}
            disabled={status !== "ready"}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            توليد AI
          </Button>
          <Button size="sm" onClick={openAdd} disabled={status !== "ready"}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            سؤال
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {notice ? (
          <div
            role={notice.kind === "error" ? "alert" : "status"}
            className={cn(
              "rounded-az-sm border px-3 py-2 text-xs",
              notice.kind === "error"
                ? "border-az-danger/20 bg-az-danger-bg text-az-danger"
                : "border-az-ok/20 bg-az-ok-bg text-az-ok",
            )}
          >
            {notice.text}
          </div>
        ) : null}

        {effectiveAudience === "other" ? (
          <p className="text-[11px] leading-5 text-az-muted">
            مجموع نقاط الواجب يجب أن يكون 30 قبل النشر. المتبقي:{" "}
            <b className="text-az-ink">{formatCount(remaining ?? 0)}</b> نقطة.
          </p>
        ) : null}

        {status === "loading" ? (
          <div className="space-y-2">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : status === "error" ? (
          <EmptyState
            icon={WifiOff}
            title="تعذّر تحميل الأسئلة"
            description="أعد المحاولة."
            action={
              <Button size="sm" variant="outline" onClick={() => void load()}>
                إعادة المحاولة
              </Button>
            }
          />
        ) : questions.length === 0 ? (
          <EmptyState
            icon={Plus}
            title="لا توجد أسئلة بعد"
            description="أضف أول سؤال لبدء بناء التقييم."
            action={
              <Button size="sm" onClick={openAdd}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                إضافة سؤال
              </Button>
            }
          />
        ) : (
          <ol className="space-y-2">
            {questions.map((question, index) => {
              const options = question.options;
              return (
                <li
                  key={question.id}
                  className="rounded-az-md border border-az-line bg-az-surface p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-az-ink">
                        {index + 1}. {question.text}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-az-muted">
                        <Pill tone="info" size="sm">
                          {TYPE_LABELS[question.type]}
                        </Pill>
                        <Pill tone="neutral" size="sm">
                          {formatCount(question.points)} نقطة
                        </Pill>
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="تحريك لأعلى"
                        disabled={index === 0 || reordering}
                        onClick={() => void moveQuestion(index, -1)}
                      >
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="تحريك لأسفل"
                        disabled={
                          index === questions.length - 1 || reordering
                        }
                        onClick={() => void moveQuestion(index, 1)}
                      >
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="تعديل السؤال"
                        onClick={() => openEdit(question)}
                      >
                        <Edit3 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="حذف السؤال"
                        disabled={deletingId === question.id}
                        onClick={() => setPendingDelete(question)}
                      >
                        {deletingId === question.id ? (
                          <Loader2
                            className="h-4 w-4 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Trash2
                            className="h-4 w-4 text-az-danger"
                            aria-hidden="true"
                          />
                        )}
                      </Button>
                    </div>
                  </div>

                  {question.type !== "essay" ? (
                    <ul className="mt-2 space-y-1">
                      {options.map((option, optionIndex) => {
                        const correct =
                          question.type === "multi"
                            ? question.correct_indices.includes(optionIndex)
                            : question.correct_index === optionIndex;
                        return (
                          <li
                            key={`${question.id}-${optionIndex}`}
                            className={cn(
                              "flex items-center gap-1.5 rounded-az-sm border px-2.5 py-1.5 text-xs",
                              correct
                                ? "border-az-ok/30 bg-az-ok-bg text-az-ok"
                                : "border-az-line text-az-muted",
                            )}
                          >
                            {correct ? (
                              <Check
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <span aria-hidden="true">•</span>
                            )}
                            {option || "—"}
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>

      <Modal
        open={draft !== null}
        onClose={() => {
          if (!saving) setDraft(null);
        }}
        title={draft?.id ? "تعديل السؤال" : "سؤال جديد"}
        description={detail?.title}
        size="lg"
        closeOnBackdrop={!saving}
        closeOnEscape={!saving}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDraft(null)}
              disabled={saving}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => void saveQuestion()}
              disabled={saving}
              aria-busy={saving}
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="h-4 w-4" aria-hidden="true" />
              )}
              حفظ السؤال
            </Button>
          </>
        }
      >
        {draft ? (
          <div className="space-y-4">
            {formError ? (
              <p
                role="alert"
                className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs text-az-danger"
              >
                {formError}
              </p>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
              <Field id="question-type" label="النوع">
                <Select
                  id="question-type"
                  value={draft.type}
                  onChange={(event) =>
                    changeType(event.target.value as QuestionType)
                  }
                  disabled={saving}
                >
                  {(Object.keys(TYPE_LABELS) as QuestionType[]).map((type) => (
                    <option key={type} value={type}>
                      {TYPE_LABELS[type]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                id="question-points"
                label="النقاط"
                hint={
                  effectiveAudience === "other"
                    ? `المتبقي ${formatCount(remaining ?? 0)}`
                    : undefined
                }
              >
                <Input
                  id="question-points"
                  type="number"
                  min={0.5}
                  step={0.5}
                  value={draft.points}
                  onChange={(event) =>
                    setDraft((current) =>
                      current
                        ? { ...current, points: event.target.value }
                        : current,
                    )
                  }
                  disabled={saving}
                />
              </Field>
            </div>

            <Field id="question-text" label="نص السؤال" required>
              <Textarea
                id="question-text"
                rows={3}
                value={draft.text}
                onChange={(event) =>
                  setDraft((current) =>
                    current
                      ? { ...current, text: event.target.value }
                      : current,
                  )
                }
                disabled={saving}
                placeholder="اكتب نص السؤال…"
              />
            </Field>

            {draft.type === "essay" ? (
              <p className="rounded-az-sm border border-dashed border-az-line bg-az-subtle px-3 py-2 text-[11px] text-az-muted">
                السؤال المقالي لا يحتاج خيارات؛ يُصحح يدويًا أو لاحقًا عبر
                المساعد.
              </p>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-az-ink">
                  الخيارات — حدد الإجابة الصحيحة
                </p>
                {draft.type === "truefalse" ? (
                  <ul className="space-y-1.5">
                    {["صح", "خطأ"].map((label, index) => (
                      <li key={label}>
                        <label className="flex items-center gap-2 rounded-az-sm border border-az-line px-3 py-2 text-xs">
                          <input
                            type="radio"
                            name="question-correct"
                            checked={draft.correctIndex === index}
                            onChange={() =>
                              setDraft((current) =>
                                current
                                  ? { ...current, correctIndex: index }
                                  : current,
                              )
                            }
                            disabled={saving}
                            className="h-4 w-4 accent-az-gold"
                          />
                          {label}
                        </label>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <>
                    {draft.options.map((option, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          type={draft.type === "multi" ? "checkbox" : "radio"}
                          name="question-correct"
                          checked={
                            draft.type === "multi"
                              ? draft.correctIndices.includes(index)
                              : draft.correctIndex === index
                          }
                          onChange={() =>
                            draft.type === "multi"
                              ? toggleMulti(index)
                              : setDraft((current) =>
                                  current
                                    ? { ...current, correctIndex: index }
                                    : current,
                                )
                          }
                          disabled={saving}
                          aria-label={`الإجابة الصحيحة للخيار ${index + 1}`}
                          className="h-4 w-4 shrink-0 accent-az-gold"
                        />
                        <Input
                          value={option}
                          onChange={(event) =>
                            setOption(index, event.target.value)
                          }
                          placeholder={`الخيار ${index + 1}`}
                          disabled={saving}
                        />
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`حذف الخيار ${index + 1}`}
                          disabled={saving || draft.options.length <= 2}
                          onClick={() => removeOption(index)}
                        >
                          <Trash2
                            className="h-4 w-4 text-az-danger"
                            aria-hidden="true"
                          />
                        </Button>
                      </div>
                    ))}
                    {draft.options.length < 6 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={addOption}
                        disabled={saving}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        خيار
                      </Button>
                    ) : null}
                  </>
                )}
              </div>
            )}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={aiOpen}
        onClose={() => {
          if (!aiLoading) setAiOpen(false);
        }}
        title="توليد أسئلة بالذكاء الاصطناعي"
        description="تُعرض الأسئلة كمسودات فقط، ولا تُحفظ حتى تضغط «إضافة»."
        size="lg"
        closeOnBackdrop={!aiLoading}
        closeOnEscape={!aiLoading}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setAiOpen(false)}
              disabled={aiLoading}
            >
              إغلاق
            </Button>
            {aiQuestions.length === 0 ? (
              <Button
                variant="gold"
                onClick={() => void generateQuestions()}
                disabled={aiLoading}
                aria-busy={aiLoading}
              >
                {aiLoading ? (
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                )}
                توليد الأسئلة
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={() => setAiQuestions([])}
                disabled={addingAiIndex !== null}
              >
                طلب دفعة أخرى
              </Button>
            )}
          </>
        }
      >
        <div className="space-y-4">
          {aiError ? (
            <p
              role="alert"
              className="rounded-az-sm border border-az-danger/20 bg-az-danger-bg px-3 py-2 text-xs leading-5 text-az-danger"
            >
              {aiError}
            </p>
          ) : null}

          {aiRemaining !== null ? (
            <p className="rounded-az-sm border border-az-line bg-az-subtle px-3 py-2 text-[11px] text-az-muted">
              الحصة المتبقية اليوم: {formatCount(aiRemaining)} عملية توليد.
            </p>
          ) : null}

          {aiQuestions.length === 0 ? (
            <>
              <Field id="ai-topic" label="موضوع الأسئلة" required>
                <Textarea
                  id="ai-topic"
                  rows={3}
                  value={aiTopic}
                  onChange={(event) => setAiTopic(event.target.value)}
                  disabled={aiLoading}
                  placeholder="مثال: أركان عقد البيع وشروط صحته"
                />
              </Field>

              <div className="grid gap-3 sm:grid-cols-3">
                <Field id="ai-count" label="عدد الأسئلة" required>
                  <Input
                    id="ai-count"
                    type="number"
                    min={1}
                    max={10}
                    value={aiCount}
                    onChange={(event) => setAiCount(event.target.value)}
                    disabled={aiLoading}
                  />
                </Field>
                <Field id="ai-type" label="نوع الأسئلة">
                  <Select
                    id="ai-type"
                    value={aiType}
                    onChange={(event) =>
                      setAiType(event.target.value as AiQuestionType)
                    }
                    disabled={aiLoading}
                  >
                    <option value="mixed">مزيج</option>
                    <option value="mcq">اختيار من متعدد</option>
                    <option value="multi">متعدد الإجابات</option>
                    <option value="truefalse">صح / خطأ</option>
                    <option value="essay">مقالي</option>
                  </Select>
                </Field>
                <Field id="ai-difficulty" label="المستوى">
                  <Select
                    id="ai-difficulty"
                    value={aiDifficulty}
                    onChange={(event) =>
                      setAiDifficulty(
                        event.target.value as AiQuestionDifficulty,
                      )
                    }
                    disabled={aiLoading}
                  >
                    <option value="easy">سهل</option>
                    <option value="medium">متوسط</option>
                    <option value="hard">متقدم</option>
                  </Select>
                </Field>
              </div>

              <p className="text-[11px] leading-5 text-az-muted">
                الحصة اليومية: 10 عمليات لكل أستاذ. الأسئلة الناتجة مسودات
                تحتاج مراجعتك قبل الحفظ.
              </p>
            </>
          ) : (
            <>
              <p className="rounded-az-sm border border-az-warn/25 bg-az-warn-bg px-3 py-2 text-[11px] leading-5 text-az-warn">
                راجع كل سؤال. لن يُحفظ أي سؤال إلا بعد ضغط «إضافة إلى
                الاختبار».
              </p>
              <ol className="space-y-2">
                {aiQuestions.map((question, index) => (
                  <li
                    key={`${question.type}-${index}-${question.text.slice(0, 20)}`}
                    className="rounded-az-md border border-az-line bg-az-surface p-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-az-ink">
                          {index + 1}. {question.text}
                        </p>
                        <p className="mt-1 text-[10px] text-az-muted">
                          {TYPE_LABELS[question.type]} ·{" "}
                          {formatCount(question.points)} نقطة
                        </p>
                        {question.options.length > 0 ? (
                          <ul className="mt-2 space-y-1">
                            {question.options.map((option, optionIndex) => {
                              const correct =
                                question.type === "multi"
                                  ? question.correctIndices.includes(optionIndex)
                                  : question.correctIndex === optionIndex;
                              return (
                                <li
                                  key={`${optionIndex}-${option}`}
                                  className={cn(
                                    "flex items-start gap-2 rounded-az-sm border px-2 py-1 text-xs",
                                    correct
                                      ? "border-az-ok/30 bg-az-ok-bg text-az-ok"
                                      : "border-az-line text-az-muted",
                                  )}
                                >
                                  <span className="mt-0.5 shrink-0 font-bold">
                                    {correct ? "✓" : "•"}
                                  </span>
                                  <span>{option}</span>
                                </li>
                              );
                            })}
                          </ul>
                        ) : null}
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          void addGeneratedQuestion(question, index)
                        }
                        disabled={addingAiIndex !== null}
                      >
                        {addingAiIndex === index ? (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Plus
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        )}
                        إضافة إلى الاختبار
                      </Button>
                    </div>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      </Modal>

      <Modal
        open={pendingDelete !== null}
        onClose={() => {
          if (deletingId === null) setPendingDelete(null);
        }}
        title="حذف السؤال"
        description={pendingDelete?.text}
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setPendingDelete(null)}
              disabled={deletingId !== null}
            >
              إلغاء
            </Button>
            <Button
              variant="danger"
              onClick={() =>
                pendingDelete ? void removeQuestion(pendingDelete) : undefined
              }
              disabled={deletingId !== null}
            >
              {deletingId !== null ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              )}
              حذف
            </Button>
          </>
        }
      >
        <p className="text-xs leading-6 text-az-muted">
          سيُحذف السؤال وخياراته نهائيًا. لا يمكن التراجع.
        </p>
      </Modal>
    </Card>
  );
}
